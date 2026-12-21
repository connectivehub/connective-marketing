import { describe, expect, it, vi } from "vitest";
import type { ApprovalPrompt } from "../../src/adapters/approval";
import type { Fetch } from "../../src/adapters/providers/shared/http";
import {
  TelegramApprovalAdapter,
  type TelegramOptions,
} from "../../src/adapters/providers/telegram/approval";
import { getAdapters } from "../../src/adapters/registry";
import type { MediaRef } from "../../src/adapters/types";
import { runApprovalContract, type ApprovalWire } from "./approval.contract";
import { adapterErrorFrom, expectFailure, expectInvalidInput, stallingFetch, useNoNetwork } from "./support";

// Intent: docs/handoff/WAVE-2-BRIEF.md, W2-B; wire shapes from core.telegram.org/bots/api.

const TOKEN = "123456:test-bot-token";
const SECRET = "hook-secret";
const LEON = "111";
const STRANGER = "999";
const NOW = "2026-01-15T10:00:00.000Z";
const HEADERS = { "x-telegram-bot-api-secret-token": SECRET };

const tap = (data: string, from = 111, markup?: unknown) => ({
  update_id: 1,
  callback_query: {
    id: "query-1",
    from: { id: from, is_bot: false },
    data,
    message: { message_id: 5, chat: { id: from }, date: 1768471200, reply_markup: markup },
  },
});

const message = (body: object, from = 111) => ({
  update_id: 2,
  message: {
    message_id: 42,
    from: { id: from, is_bot: false },
    chat: { id: from },
    date: 1768471200,
    ...body,
  },
});

const sentOk = () => Response.json({ ok: true, result: { message_id: 7 } });

function make(options: TelegramOptions = {}, respond: (url: string) => Response = sentOk) {
  const fetch = vi.fn<Fetch>(async (url) => respond(String(url)));
  const adapter = new TelegramApprovalAdapter({
    botToken: TOKEN,
    webhookSecret: SECRET,
    leonChatId: LEON,
    now: () => new Date(NOW),
    fetch,
    ...options,
  });
  const sentBody = (index = 0) => JSON.parse(String(fetch.mock.calls[index][1]?.body));
  return { adapter, fetch, sentBody };
}

const WIRE: ApprovalWire = {
  actor: LEON,
  other: STRANGER,
  headers: HEADERS,
  keep: tap("t:k:take-1"),
  chooseOption2: tap("n:c:prompt-1:option-2"),
  unreadable: [null, "not json", {}, tap("t:explode:take-1"), tap("z:k:take-1"), tap("t:k:")],
};

runApprovalContract(
  (ids) => make({ leonChatId: undefined, allowedUserIds: ids?.join(",") }).adapter,
  WIRE,
);

describe("Telegram approval adapter: sending (Wave 2 brief, W2-B)", () => {
  useNoNetwork();

  it("posts a take to Leon's chat with Keep, Kill and Edit buttons", async () => {
    const { adapter, fetch, sentBody } = make();
    await expect(
      adapter.send({ kind: "take_keep_kill", refId: "take-1", text: "Keep this take?" }),
    ).resolves.toEqual({ messageId: "7" });

    expect(fetch.mock.calls[0][0]).toBe("https://api.telegram.org/bot123456:test-bot-token/sendMessage");
    expect(sentBody()).toEqual({
      chat_id: "111",
      text: "Keep this take?",
      reply_markup: {
        inline_keyboard: [
          [
            { text: "Keep", callback_data: "t:k:take-1" },
            { text: "Kill", callback_data: "t:x:take-1" },
            { text: "Edit", callback_data: "t:e:take-1" },
          ],
        ],
      },
    });
  });

  it("posts a batch with Approve all and a Reject for each draft", async () => {
    const { adapter, sentBody } = make();
    await adapter.send({
      kind: "batch",
      refId: "week-3",
      text: "This week's drafts",
      options: [
        { id: "draft-1", label: "LinkedIn" },
        { id: "draft-2", label: "Threads" },
      ],
    });
    expect(sentBody().reply_markup.inline_keyboard).toEqual([
      [{ text: "Approve all", callback_data: "b:a:week-3" }],
      [{ text: "Reject LinkedIn", callback_data: "b:r:draft-1" }],
      [{ text: "Reject Threads", callback_data: "b:r:draft-2" }],
    ]);
  });

  it("posts one button for each news option", async () => {
    const { adapter, sentBody } = make();
    await adapter.send({
      kind: "news_interview",
      refId: "news-1",
      text: "Which take?",
      options: [
        { id: "a", label: "Retainers are dead" },
        { id: "b", label: "Retainers are fine" },
      ],
    });
    expect(sentBody().reply_markup.inline_keyboard).toEqual([
      [{ text: "Retainers are dead", callback_data: "n:c:news-1:a" }],
      [{ text: "Retainers are fine", callback_data: "n:c:news-1:b" }],
    ]);
  });

  it("asks for a typed reply, naming what it is about, when a take has no buttons", async () => {
    const { adapter, sentBody } = make();
    await adapter.send({ kind: "take_keep_kill", refId: "take-1", text: "Why?", options: [] });
    expect(sentBody()).toEqual({
      chat_id: "111",
      text: "Why?\nref: t:x:take-1",
      reply_markup: { force_reply: true },
    });
  });

  it.each<[string, ApprovalPrompt]>([
    ["a ref with a colon", { kind: "take_keep_kill", refId: "a:b", text: "x" }],
    ["button data over 64 bytes", { kind: "take_keep_kill", refId: "r".repeat(61), text: "x" }],
    ["an action a take lacks", { kind: "take_keep_kill", refId: "t", text: "x", options: [{ id: "publish", label: "Publish" }] }],
    ["a batch with no drafts", { kind: "batch", refId: "week-3", text: "x" }],
  ])("refuses %s and sends nothing", async (_name, prompt) => {
    const { adapter, fetch } = make();
    await expectInvalidInput(adapter, () => adapter.send(prompt));
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([
    [401, "auth"],
    [429, "rate_limit"],
    [502, "transient"],
  ] as const)("maps HTTP %i to %s without repeating the bot token", async (status, code) => {
    const { adapter } = make({}, (url) => new Response(`failed for ${url}`, { status }));
    const error = await expectFailure(
      () => adapter.send({ kind: "take_keep_kill", refId: "take-1", text: "x" }),
      code,
      "telegram",
    );
    expect(error.message).not.toContain(TOKEN);
  });

  it("reports a reply that carries no message id as unknown", async () => {
    const { adapter } = make({}, () => Response.json({ ok: false, description: "chat not found" }));
    await expectFailure(
      () => adapter.send({ kind: "take_keep_kill", refId: "take-1", text: "x" }),
      "unknown",
      "telegram",
    );
  });

  it("ends a send that outlives its timeout as a retryable transient error (T01b: a vendor that stops responding is transient)", async () => {
    const { adapter } = make({ fetch: stallingFetch(), timeoutMs: 5 });
    const error = await expectFailure(
      () => adapter.send({ kind: "take_keep_kill", refId: "take-1", text: "x" }),
      "transient",
      "telegram",
    );
    expect(error.retryable).toBe(true);
  });

  it.each([
    ["an empty body", ""],
    ["a body that is not JSON", "<html>maintenance</html>"],
    ["a null body", "null"],
    ["a bare string", '"sent"'],
    ["an array", "[]"],
  ])(
    "reports a sendMessage reply that is %s as unknown (T01b: a malformed vendor reply yields AdapterError, never a raw error)",
    async (_name, reply) => {
      const { adapter } = make({}, () => new Response(reply));
      await expectFailure(
        () => adapter.send({ kind: "take_keep_kill", refId: "take-1", text: "x" }),
        "unknown",
        "telegram",
      );
    },
  );

  it("fails with auth, sending nothing, when the bot token is unset", async () => {
    const { adapter, fetch } = make({ botToken: "" });
    await expectFailure(
      () => adapter.send({ kind: "take_keep_kill", refId: "take-1", text: "x" }),
      "auth",
      "telegram",
    );
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("Telegram approval adapter: inbound (Wave 2 brief, W2-B)", () => {
  useNoNetwork();

  it.each([
    ["no header", {}, SECRET],
    ["a wrong header", { "x-telegram-bot-api-secret-token": "hook-secreT" }, SECRET],
    ["no configured secret", HEADERS, undefined],
    ["an empty secret on both sides", { "x-telegram-bot-api-secret-token": "" }, ""],
  ])("rejects with auth given %s", async (_name, headers, webhookSecret) => {
    const { adapter } = make({ webhookSecret });
    await expectFailure(() => adapter.parseInbound(tap("t:k:take-1"), headers), "auth", "telegram");
  });

  it("accepts the secret header in any letter case", async () => {
    const { adapter } = make();
    await expect(
      adapter.parseInbound(tap("t:k:take-1"), { "X-Telegram-Bot-Api-Secret-Token": SECRET }),
    ).resolves.toMatchObject({ action: "keep" });
  });

  it("reads Approve all as the drafts listed on the tapped message", async () => {
    const markup = {
      inline_keyboard: [
        [{ text: "Approve all", callback_data: "b:a:week-3" }],
        [{ text: "Reject LinkedIn", callback_data: "b:r:draft-1" }],
        [{ text: "Reject Threads", callback_data: "b:r:draft-2" }],
      ],
    };
    const event = await make().adapter.parseInbound(tap("b:a:week-3", 111, markup), HEADERS);
    expect(event).toEqual({
      kind: "batch",
      action: "approve_all",
      refId: "week-3",
      value: "draft-1,draft-2",
      actorId: "111",
      at: NOW,
    });
  });

  it("reads a reply to the bot's question as the kill reason", async () => {
    const reply = message({
      text: " Says nothing new. ",
      reply_to_message: { from: { id: 1, is_bot: true }, text: "Why?\nref: t:x:take-1" },
    });
    await expect(make().adapter.parseInbound(reply, HEADERS)).resolves.toEqual({
      kind: "take_keep_kill",
      action: "kill",
      refId: "take-1",
      value: "Says nothing new.",
      actorId: "111",
      at: "2026-01-15T10:00:00.000Z",
    });
  });

  it.each([
    ["a plain message", { text: "hello" }],
    [
      "a reply to a person's message that imitates the marker",
      { text: "no", reply_to_message: { from: { id: 111, is_bot: false }, text: "x\nref: t:x:take-1" } },
    ],
  ])("ignores %s", async (_name, body) => {
    await expect(make().adapter.parseInbound(message(body), HEADERS)).resolves.toBeNull();
  });

  it("hands an allowed user's voice note to the voice hook", async () => {
    const audio: MediaRef = { url: "memory://audio/answer.ogg", mime: "audio/ogg", kind: "audio" };
    const resolveVoice = vi.fn(async () => audio);
    const { adapter } = make({ resolveVoice });
    const event = await adapter.parseInbound(
      message({ voice: { file_id: "file-9", mime_type: "audio/ogg" } }),
      HEADERS,
    );
    expect(resolveVoice).toHaveBeenCalledExactlyOnceWith("file-9", "audio/ogg");
    expect(event).toEqual({
      kind: "news_interview",
      action: "voice_answer",
      refId: "voice-111-42",
      voice: audio,
      actorId: "111",
      at: "2026-01-15T10:00:00.000Z",
    });
  });

  it("fetches nothing for a stranger's voice note", async () => {
    const { adapter, fetch } = make();
    const event = await adapter.parseInbound(message({ voice: { file_id: "file-9" } }, 999), HEADERS);
    expect(event?.actorId).toBe("999");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("fetches a voice note with getFile and passes on a data URL that holds no token", async () => {
    const { adapter, fetch, sentBody } = make({}, (url) =>
      url.endsWith("/getFile")
        ? Response.json({ ok: true, result: { file_path: "voice/file_9.oga" } })
        : new Response(new Uint8Array([0x4f, 0x67, 0x67, 0x53])),
    );
    const event = await adapter.parseInbound(message({ voice: { file_id: "file-9" } }), HEADERS);
    expect(sentBody()).toEqual({ file_id: "file-9" });
    expect(fetch.mock.calls[1][0]).toBe(
      "https://api.telegram.org/file/bot123456:test-bot-token/voice/file_9.oga",
    );
    expect(event?.voice).toEqual({
      url: "data:audio/ogg;base64,T2dnUw==",
      mime: "audio/ogg",
      kind: "audio",
      bytes: 4,
    });
  });

  it("reports a failed download without repeating the bot token", async () => {
    const { adapter } = make({}, () => new Response("", { status: 500 }));
    const error = await adapterErrorFrom(() =>
      adapter.parseInbound(message({ voice: { file_id: "file-9" } }), HEADERS),
    );
    expect(error.code).toBe("transient");
    expect(error.message).not.toContain(TOKEN);
  });

  it("reports a getFile reply that carries no file_path as unknown (T01b: a malformed vendor reply yields AdapterError)", async () => {
    const { adapter } = make({}, () => Response.json({ ok: true, result: {} }));
    await expectFailure(
      () => adapter.parseInbound(message({ voice: { file_id: "file-9" } }), HEADERS),
      "unknown",
      "telegram",
    );
  });
});

describe("Telegram allowlist (Wave 2 brief, W2-B)", () => {
  it.each([
    ["only Leon's chat when no list is set", {}, [LEON], [STRANGER, "222", ""]],
    ["only the listed users when a list is set", { allowedUserIds: " 222, 333 " }, ["222", "333"], [LEON, STRANGER]],
    ["Leon's chat when the list is blank", { allowedUserIds: "  " }, [LEON], ["222"]],
    ["nobody when nothing is set", { leonChatId: undefined }, [], [LEON, "", "undefined"]],
    ["nobody when the list holds only commas", { allowedUserIds: " , " }, [], [LEON, ""]],
  ])("allows %s", (_name, options, allowed, refused) => {
    const { adapter } = make(options);
    expect(allowed.filter((id) => !adapter.isAuthorized(id))).toEqual([]);
    expect(refused.filter((id) => adapter.isAuthorized(id))).toEqual([]);
  });

  it("is what APPROVAL_PROVIDER=telegram resolves to, configured from the env", async () => {
    const { approval } = getAdapters({
      APPROVAL_PROVIDER: "telegram",
      TELEGRAM_WEBHOOK_SECRET: SECRET,
      TELEGRAM_LEON_CHAT_ID: LEON,
      TELEGRAM_ALLOWED_USER_IDS: "222",
    });
    expect(approval).toBeInstanceOf(TelegramApprovalAdapter);
    expect(approval.isAuthorized("222")).toBe(true);
    expect(approval.isAuthorized(LEON)).toBe(false);
    await expect(approval.parseInbound(tap("t:k:take-1"), HEADERS)).resolves.toMatchObject({
      refId: "take-1",
    });
  });
});
