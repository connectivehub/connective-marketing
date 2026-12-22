import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "../app/api/telegram/webhook/route";
import { handleTelegramUpdate } from "../lib/approvals/telegram-webhook";
import type { Draft, TakeBankEntry } from "../lib/schemas/types";
import { createStore, resetStore, setStore, type RecordStore } from "../lib/store";
import { FakeTranscriptionAdapter } from "../src/adapters/providers/fake/transcription";
import type { Fetch } from "../src/adapters/providers/shared/http";
import { TelegramApprovalAdapter } from "../src/adapters/providers/telegram/approval";

// Intent: the T22 acceptance test ("A Keep tap sets the take to kept; a message from any
// other chat ID changes nothing; a voice note is saved as text in the Take Bank") and the
// route rules in docs/handoff/WAVE-2-BRIEF.md, W2-B.

const SECRET = "hook-secret";
const NOW = "2026-01-15T10:00:00.000Z";

const take = (id: string, status: TakeBankEntry["status"] = "fresh"): TakeBankEntry => ({
  id,
  words: "A portfolio tells me more than an interview.",
  speaker: "Leon",
  date: "2026-01-12",
  source_ref: "meeting-placeholder",
  source_type: "call",
  topic: "hiring",
  stance: "Portfolio beats CV.",
  heat: 6,
  status,
  identities: ["leon"],
  categories: [],
});

const draft = (id: string): Draft => ({
  id,
  take_id: "take-1",
  identity: "leon",
  platform: "linkedin",
  format: "text",
  body: "Read the work.",
  ai_label_required: false,
  status: "draft",
});

let store: RecordStore;
let telegram: ReturnType<typeof vi.fn<Fetch>>;

beforeEach(() => {
  store = setStore(
    createStore({
      takes: [take("take-1"), take("take-used", "used")],
      drafts: [draft("draft-1"), draft("draft-2"), draft("draft-3")],
    }),
  );
  telegram = vi.fn<Fetch>(async (url) => {
    const address = String(url);
    if (address.endsWith("/getFile")) {
      return Response.json({ ok: true, result: { file_path: "voice/answer.oga" } });
    }
    if (address.includes("/file/bot")) return new Response(new Uint8Array([1, 2, 3]));
    return Response.json({ ok: true, result: { message_id: 7 } });
  });
  vi.stubGlobal("fetch", telegram);
  vi.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  resetStore();
});

const tap = (data: string, from = 111, markup?: unknown) => ({
  callback_query: {
    id: "query-1",
    from: { id: from },
    data,
    message: { message_id: 5, chat: { id: from }, date: 1768471200, reply_markup: markup },
  },
});

const message = (body: object, from = 111) => ({
  message: { message_id: 42, from: { id: from }, chat: { id: from }, date: 1768471200, ...body },
});

const request = (update: unknown, secret: string | null = SECRET) =>
  new Request("https://example.test/api/telegram/webhook", {
    method: "POST",
    headers: secret === null ? {} : { "x-telegram-bot-api-secret-token": secret },
    body: typeof update === "string" ? update : JSON.stringify(update),
  });

function send(update: unknown, options: { secret?: string | null; allowedUserIds?: string; transcript?: string } = {}) {
  return handleTelegramUpdate(request(update, options.secret === undefined ? SECRET : options.secret), {
    approval: new TelegramApprovalAdapter({
      botToken: "123456:test-bot-token",
      webhookSecret: SECRET,
      leonChatId: "111",
      allowedUserIds: options.allowedUserIds,
    }),
    stt: new FakeTranscriptionAdapter(options.transcript ?? "Hire for the work, not the talk."),
    store,
    leonChatId: "111",
    now: () => new Date(NOW),
  });
}

const takeById = (id: string) => store.takes.find((candidate) => candidate.id === id);
const statuses = () => store.drafts.map((candidate) => candidate.status);
const snapshot = () => JSON.stringify(store);

describe("Telegram webhook: who is let in", () => {
  it.each([
    ["a wrong secret", "nope"],
    ["no secret", null],
  ])("answers 401 to %s and changes nothing", async (_name, secret) => {
    const before = snapshot();
    const response = await send(tap("t:k:take-1"), { secret });
    expect(response.status).toBe(401);
    expect(snapshot()).toBe(before);
  });

  it("answers 401 at the real route unless APPROVAL_PROVIDER is telegram", async () => {
    // The fake adapter's own payload shape, which carries no secret.
    const forged = { kind: "take_keep_kill", refId: "take-1", action: "keep", actorId: "fake-actor", at: NOW };
    vi.stubEnv("APPROVAL_PROVIDER", "");
    const response = await POST(request(forged, null));
    expect(response.status).toBe(401);
    expect(takeById("take-1")?.status).toBe("fresh");
  });

  it("keeps a take through the real route with the env configured", async () => {
    vi.stubEnv("APPROVAL_PROVIDER", "telegram");
    vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", SECRET);
    vi.stubEnv("TELEGRAM_LEON_CHAT_ID", "111");
    const response = await POST(request(tap("t:k:take-1")));
    expect(response.status).toBe(200);
    expect(takeById("take-1")?.status).toBe("kept");
  });

  it.each([
    ["a tap", tap("t:k:take-1", 999)],
    ["a draft approval", tap("t:k:draft-1", 999)],
    ["a voice note", message({ voice: { file_id: "f" } }, 999)],
  ])("answers 200 to %s from any other chat, changing and sending nothing", async (_name, update) => {
    const before = snapshot();
    const response = await send(update);
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });
    expect(snapshot()).toBe(before);
    expect(telegram).not.toHaveBeenCalled();
  });

  it.each([
    ["not JSON", "{oops"],
    ["an update that is no approval", { update_id: 3, edited_message: {} }],
  ])("answers 200 to %s and changes nothing", async (_name, update) => {
    const before = snapshot();
    expect((await send(update)).status).toBe(200);
    expect(snapshot()).toBe(before);
  });
});

describe("Telegram webhook: takes", () => {
  it("sets the take to kept on a Keep tap and answers the tap", async () => {
    const response = await send(tap("t:k:take-1"));
    expect(takeById("take-1")?.status).toBe("kept");
    await expect(response.json()).resolves.toEqual({
      method: "answerCallbackQuery",
      callback_query_id: "query-1",
      text: "Kept.",
    });
  });

  it("kills on a Kill tap, asks why, and records the reason from the reply", async () => {
    await send(tap("t:x:take-1"));
    expect(takeById("take-1")?.status).toBe("killed");
    expect(takeById("take-1")?.kill_reason).toBeUndefined();
    const asked = JSON.parse(String(telegram.mock.calls[0][1]?.body));
    expect(asked.reply_markup).toEqual({ force_reply: true });

    await send(
      message({
        text: "Says nothing new.",
        reply_to_message: { from: { id: 1, is_bot: true }, text: asked.text },
      }),
    );
    expect(takeById("take-1")).toMatchObject({ status: "killed", kill_reason: "Says nothing new." });
  });

  it("asks why only once when Kill is tapped twice", async () => {
    await send(tap("t:x:take-1"));
    await send(tap("t:x:take-1"));
    expect(telegram).toHaveBeenCalledTimes(1);
  });

  it("still kills the take when the follow-up question cannot be sent", async () => {
    telegram.mockImplementation(async () => new Response("", { status: 500 }));
    const response = await send(tap("t:x:take-1"));
    expect(response.status).toBe(200);
    expect(takeById("take-1")?.status).toBe("killed");
  });

  it("leaves a take that is already used as it is", async () => {
    await send(tap("t:x:take-used"));
    expect(takeById("take-used")?.status).toBe("used");
  });
});

describe("Telegram webhook: drafts", () => {
  it("writes the approvals page's fields on a Keep tap on a draft", async () => {
    await send(tap("t:k:draft-1"));
    expect(store.drafts[0]).toMatchObject({ status: "approved", approved_by: "Leon", approved_at: NOW });
  });

  it("rejects a draft from the batch's Reject button", async () => {
    await send(tap("b:r:draft-2"));
    expect(statuses()).toEqual(["draft", "rejected", "draft"]);
  });

  it("approves only the drafts listed on the message, skipping one already rejected", async () => {
    await send(tap("b:r:draft-2"));
    const markup = {
      inline_keyboard: [
        [{ callback_data: "b:a:week-3" }],
        [{ callback_data: "b:r:draft-1" }],
        [{ callback_data: "b:r:draft-2" }],
      ],
    };
    const response = await send(tap("b:a:week-3", 111, markup));
    expect(statuses()).toEqual(["approved", "rejected", "draft"]);
    await expect(response.json()).resolves.toMatchObject({ text: "Approved 1 of 2 drafts." });
  });

  // Intent: "Leon approves every post", docs/handoff/WAVE-2-BRIEF.md, rules that never bend.
  it.each([
    ["Keep", tap("t:k:draft-1", 222)],
    ["Approve all", tap("b:a:week-3", 222, { inline_keyboard: [[{ callback_data: "b:r:draft-1" }]] })],
  ])("does not approve a draft on %s from an allowed user who is not Leon", async (_name, update) => {
    await send(update, { allowedUserIds: "111,222" });
    expect(statuses()).toEqual(["draft", "draft", "draft"]);
  });
});

describe("Telegram webhook: voice notes", () => {
  const voiceNote = message({ voice: { file_id: "file-9", mime_type: "audio/ogg" } });

  it("saves the transcript as a fresh take in Leon's words", async () => {
    await send(voiceNote, { transcript: "Hire for the work, not the talk." });
    expect(takeById("take-voice-111-42")).toMatchObject({
      words: "Hire for the work, not the talk.",
      speaker: "Leon",
      source_type: "news_answer",
      status: "fresh",
      date: "2026-01-15",
    });
  });

  it("saves a redelivered voice note once", async () => {
    await send(voiceNote);
    await send(voiceNote);
    expect(store.takes.filter((candidate) => candidate.id === "take-voice-111-42")).toHaveLength(1);
  });

  it("does not put an allowed user's words in Leon's Take Bank", async () => {
    await send(message({ voice: { file_id: "file-9" } }, 222), { allowedUserIds: "111,222" });
    expect(store.takes).toHaveLength(2);
  });

  it("asks Telegram to redeliver when the download fails for now", async () => {
    telegram.mockImplementation(async () => new Response("", { status: 503 }));
    const response = await send(voiceNote);
    expect(response.status).toBe(503);
    expect(store.takes).toHaveLength(2);
  });
});
