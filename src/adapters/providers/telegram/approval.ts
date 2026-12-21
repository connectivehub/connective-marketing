import { createHash, timingSafeEqual } from "node:crypto";
import type { ApprovalAdapter, ApprovalEvent, ApprovalKind, ApprovalPrompt } from "../../approval";
import type { MediaRef } from "../../types";
import { callVendor, readJson, vendorError, type Fetch } from "../shared/http";

const PROVIDER = "telegram";
const API = "https://api.telegram.org";
const SECRET_HEADER = "x-telegram-bot-api-secret-token";
// Telegram's limits for an inline keyboard.
const MAX_CALLBACK_BYTES = 64;
const MAX_BUTTONS = 100;

// Button data is "<kind>:<action>:<refId>", plus ":<value>" for a news option.
const BUTTONS: Record<string, { kind: ApprovalKind; action: ApprovalEvent["action"] }> = {
  "t:k": { kind: "take_keep_kill", action: "keep" },
  "t:x": { kind: "take_keep_kill", action: "kill" },
  "t:e": { kind: "take_keep_kill", action: "edit" },
  "n:c": { kind: "news_interview", action: "choose" },
  "b:a": { kind: "batch", action: "approve_all" },
  "b:r": { kind: "batch", action: "reject" },
};
const TAKE_BUTTONS = [
  { id: "keep", label: "Keep" },
  { id: "kill", label: "Kill" },
  { id: "edit", label: "Edit" },
];
const TAKE_CODES: Record<string, string> = { keep: "t:k", kill: "t:x", edit: "t:e" };

// A typed reply carries no button data, so a prompt that asks for one ends with this line.
const REPLY_REF = /\nref: (t:x|n:a):([^:\s]+)$/;

export interface TelegramOptions {
  botToken?: string;
  webhookSecret?: string;
  leonChatId?: string;
  /** Comma separated. Unset or blank means only leonChatId is allowed. */
  allowedUserIds?: string;
  /** Turns a voice note's file id into audio the transcriber can read. */
  resolveVoice?: (fileId: string, mime: string) => Promise<MediaRef>;
  fetch?: Fetch;
  timeoutMs?: number;
  /** Telegram does not say when a button was tapped, so the event takes this clock. */
  now?: () => Date;
}

interface InlineButton {
  text: string;
  callback_data: string;
}

export class TelegramApprovalAdapter implements ApprovalAdapter {
  readonly name = PROVIDER;
  private readonly allowlist: readonly string[];

  constructor(private readonly options: TelegramOptions = {}) {
    const listed = options.allowedUserIds?.trim() ? options.allowedUserIds : (options.leonChatId ?? "");
    this.allowlist = listed
      .split(",")
      .map((id) => id.trim())
      .filter((id) => id !== "");
  }

  isAuthorized(actorId: string): boolean {
    return this.allowlist.includes(actorId);
  }

  // Buttons by kind: a take gets Keep, Kill, Edit; news gets one per option; a batch gets
  // Approve all and a Reject per draft, its options being the drafts. A take or news prompt
  // with no buttons to show (options: [] for a take) asks for a typed reply instead.
  // Media on the prompt is not sent: these are text messages.
  async send(p: ApprovalPrompt): Promise<{ messageId: string }> {
    if (p.text.trim() === "") throw invalid("prompt text is empty");
    const ref = segment(p.refId, "prompt refId");
    const chatId = this.options.leonChatId?.trim() || this.allowlist[0];
    if (!chatId) throw invalid("no chat to send to: set TELEGRAM_LEON_CHAT_ID");

    const rows = keyboard(p, ref);
    const typed = p.kind === "news_interview" ? "n:a" : "t:x";
    const result = await this.call("sendMessage", {
      chat_id: chatId,
      text: rows ? p.text : `${p.text}\nref: ${typed}:${ref}`,
      reply_markup: rows ? { inline_keyboard: rows } : { force_reply: true },
    });
    const messageId = field(result, "message_id");
    if (typeof messageId !== "number") {
      throw vendorError(PROVIDER, "unknown", "telegram sendMessage returned no message_id");
    }
    return { messageId: String(messageId) };
  }

  // Rejects with "auth" when the webhook secret is missing or wrong, and only then looks at
  // the payload. Anything that is not an approval is null.
  async parseInbound(
    payload: unknown,
    headers: Record<string, string>,
  ): Promise<ApprovalEvent | null> {
    this.checkSecret(headers);
    const query = field(payload, "callback_query");
    if (query !== undefined) return this.fromButton(query);
    const message = field(payload, "message");
    if (message !== undefined) return this.fromMessage(message);
    return null;
  }

  private checkSecret(headers: Record<string, string>): void {
    const presented = Object.entries(headers).find(([key]) => key.toLowerCase() === SECRET_HEADER)?.[1];
    const expected = this.options.webhookSecret;
    // Hashing first gives timingSafeEqual equal lengths without leaking the secret's length.
    const digest = (value: string) => createHash("sha256").update(value).digest();
    if (!expected || !presented || !timingSafeEqual(digest(presented), digest(expected))) {
      throw vendorError(PROVIDER, "auth", "webhook secret is missing or wrong");
    }
  }

  private fromButton(query: unknown): ApprovalEvent | null {
    const actorId = userId(query);
    const data = field(query, "data");
    if (actorId === null || typeof data !== "string") return null;
    const [kindCode, actionCode, refId, value, ...extra] = data.split(":");
    const button = BUTTONS[`${kindCode}:${actionCode}`];
    if (!button || !refId || extra.length > 0) return null;
    const at = (this.options.now?.() ?? new Date()).toISOString();
    const event: ApprovalEvent = { ...button, refId, actorId, at };
    if (button.action === "choose") {
      if (!value) return null;
      event.value = value;
    }
    // Approve all means the drafts listed on the tapped message, never drafts made since.
    // Telegram sends that message's buttons back, so nothing has to be remembered here.
    if (button.action === "approve_all") {
      event.value = listedDrafts(field(query, "message")).join(",");
    }
    return event;
  }

  private async fromMessage(message: unknown): Promise<ApprovalEvent | null> {
    const actorId = userId(message);
    const messageId = field(message, "message_id");
    const chatId = field(field(message, "chat"), "id");
    const date = field(message, "date");
    if (actorId === null || typeof messageId !== "number" || typeof chatId !== "number") return null;
    if (typeof date !== "number") return null;
    const at = new Date(date * 1000).toISOString();
    const replyTo = field(message, "reply_to_message");
    const asked = field(field(replyTo, "from"), "is_bot") === true ? replyTo : undefined;
    const askedText = field(asked, "text");
    const marker = typeof askedText === "string" ? REPLY_REF.exec(askedText) : null;

    const voice = field(message, "voice");
    const fileId = field(voice, "file_id");
    if (typeof fileId === "string") {
      const mimeType = field(voice, "mime_type");
      const mime = typeof mimeType === "string" ? mimeType : "audio/ogg";
      // Nothing is fetched for a stranger.
      const media: MediaRef = this.isAuthorized(actorId)
        ? await (this.options.resolveVoice ?? this.downloadVoice)(fileId, mime)
        : { url: `telegram-file:${fileId}`, mime, kind: "audio" };
      const answers = marker?.[1] === "n:a" ? marker[2] : newsPromptOf(asked);
      return {
        kind: "news_interview",
        action: "voice_answer",
        // The note's own id, so a redelivered update cannot save it twice.
        refId: `voice-${chatId}-${messageId}`,
        ...(answers ? { value: answers } : {}),
        voice: media,
        actorId,
        at,
      };
    }

    const text = field(message, "text");
    if (!marker || typeof text !== "string" || text.trim() === "") return null;
    const [, code, refId] = marker;
    return code === "t:x"
      ? { kind: "take_keep_kill", action: "kill", refId, value: text.trim(), actorId, at }
      : { kind: "news_interview", action: "edit", refId, value: text.trim(), actorId, at };
  }

  // Telegram's download address contains the bot token, so the audio is fetched here and
  // handed on as a data: URL. The token never reaches the transcriber or a log.
  private readonly downloadVoice = async (fileId: string, mime: string): Promise<MediaRef> => {
    const path = field(await this.call("getFile", { file_id: fileId }), "file_path");
    if (typeof path !== "string") {
      throw vendorError(PROVIDER, "unknown", "telegram getFile returned no file_path");
    }
    const file = await this.request(`${API}/file/bot${this.token()}/${path}`);
    return {
      url: `data:${mime};base64,${Buffer.from(file.body).toString("base64")}`,
      mime,
      kind: "audio",
      bytes: file.body.byteLength,
    };
  };

  private token(): string {
    const token = this.options.botToken?.trim();
    if (!token) throw vendorError(PROVIDER, "auth", "TELEGRAM_BOT_TOKEN is not set");
    return token;
  }

  private request(url: string, init?: RequestInit) {
    const { fetch, timeoutMs } = this.options;
    return callVendor({ provider: PROVIDER, url, init, fetch, timeoutMs });
  }

  private async call(method: string, body: object): Promise<unknown> {
    const reply = await this.request(`${API}/bot${this.token()}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    return field(readJson(PROVIDER, reply), "result");
  }
}

function invalid(message: string) {
  return vendorError(PROVIDER, "invalid_input", message);
}

function field(value: unknown, key: string): unknown {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)[key]
    : undefined;
}

function userId(update: unknown): string | null {
  const id = field(field(update, "from"), "id");
  return typeof id === "number" ? String(id) : null;
}

// ":" splits button data and a space would break the reply marker.
function segment(value: string, what: string): string {
  if (!/^[^:\s]+$/.test(value)) throw invalid(`${what} is empty or has a colon or space`);
  return value;
}

function button(text: string, data: string): InlineButton {
  if (Buffer.byteLength(data) > MAX_CALLBACK_BYTES) {
    throw invalid(`button data for "${text}" is over ${MAX_CALLBACK_BYTES} bytes`);
  }
  return { text, callback_data: data };
}

function keyboard(p: ApprovalPrompt, ref: string): InlineButton[][] | null {
  const options = p.options;
  if (p.kind === "take_keep_kill") {
    if (options?.length === 0) return null;
    return [
      (options ?? TAKE_BUTTONS).map((option) => {
        const code = TAKE_CODES[option.id];
        if (!code) throw invalid(`a take has no "${option.id}" action`);
        return button(option.label, `${code}:${ref}`);
      }),
    ];
  }
  if (p.kind === "news_interview") {
    if (!options?.length) return null;
    return options.map((option) => [
      button(option.label, `n:c:${ref}:${segment(option.id, "option id")}`),
    ]);
  }
  if (!options?.length) throw invalid("a batch prompt needs its drafts as options");
  if (options.length >= MAX_BUTTONS) {
    throw invalid(`a batch prompt holds at most ${MAX_BUTTONS - 1} drafts`);
  }
  return [
    [button("Approve all", `b:a:${ref}`)],
    ...options.map((option) => [
      button(`Reject ${option.label}`, `b:r:${segment(option.id, "draft id")}`),
    ]),
  ];
}

function buttonData(message: unknown): string[] {
  const rows = field(field(message, "reply_markup"), "inline_keyboard");
  if (!Array.isArray(rows)) return [];
  return rows
    .flat()
    .map((entry) => field(entry, "callback_data"))
    .filter((data): data is string => typeof data === "string");
}

function listedDrafts(message: unknown): string[] {
  return buttonData(message)
    .filter((data) => data.startsWith("b:r:"))
    .map((data) => data.slice("b:r:".length));
}

function newsPromptOf(message: unknown): string | undefined {
  return buttonData(message)
    .find((data) => data.startsWith("n:c:"))
    ?.split(":")[2];
}
