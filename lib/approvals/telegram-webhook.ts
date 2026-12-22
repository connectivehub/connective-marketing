import type { ApprovalAdapter, ApprovalEvent } from "../../src/adapters/approval";
import type { TranscriptionAdapter } from "../../src/adapters/transcription";
import { AdapterException } from "../../src/adapters/types";
import type { RecordStore } from "../store";
import { decideDraft } from "./decide.ts";
import { decideTake } from "./takes.ts";

export interface TelegramWebhookDeps {
  approval: ApprovalAdapter;
  stt: TranscriptionAdapter;
  store: RecordStore;
  /** Only this user can approve a draft or put words in the Take Bank. */
  leonChatId: string | undefined;
  now?: () => Date;
}

// Changes take and draft status only. Nothing here publishes.
export async function handleTelegramUpdate(
  request: Request,
  deps: TelegramWebhookDeps,
): Promise<Response> {
  // Any other approval provider checks no webhook secret, so this route would be open.
  if (deps.approval.name !== "telegram") return unauthorized();

  const headers = Object.fromEntries(request.headers);
  try {
    // With no payload this is the secret check alone, so nothing is read or fetched for
    // a caller who fails it.
    await deps.approval.parseInbound(null, headers);
  } catch {
    return unauthorized();
  }

  const update: unknown = await request.json().catch(() => null);
  try {
    const event = await deps.approval.parseInbound(update, headers);
    if (event === null || !deps.approval.isAuthorized(event.actorId)) return ignored();
    const answer = await apply(event, deps);
    console.log(`telegram ${event.action} ${event.refId}: ${answer}`);
    return reply(update, answer);
  } catch (error) {
    if (!(error instanceof AdapterException)) throw error;
    console.log(`telegram update failed: ${error.error.provider} ${error.error.code}`);
    // Telegram redelivers an update that is not answered with a 2xx.
    if (error.error.retryable) return Response.json({ ok: false }, { status: 503 });
    return reply(update, "That did not work. Nothing was changed.");
  }
}

async function apply(event: ApprovalEvent, deps: TelegramWebhookDeps): Promise<string> {
  const isLeon = event.actorId === deps.leonChatId?.trim();
  const now = (deps.now?.() ?? new Date()).toISOString();
  const approve = (id: string) =>
    decideDraft(deps.store, { id, action: "approve", approvedBy: "Leon", now });
  const reject = (id: string) => decideDraft(deps.store, { id, action: "reject", now });

  if (event.action === "voice_answer") return saveVoiceNote(event, deps, isLeon);
  if (event.action === "edit") return "Editing by Telegram is not available yet.";
  if (event.kind === "news_interview") return "News answers are not saved yet.";

  if (event.action === "approve_all") {
    if (!isLeon) return "Only Leon can approve a post.";
    const listed = (event.value ?? "").split(",").filter((id) => id !== "");
    const approved = listed.filter((id) => approve(id).kind === "updated").length;
    return `Approved ${approved} of ${listed.length} drafts.`;
  }

  if (event.kind === "take_keep_kill" && (event.action === "keep" || event.action === "kill")) {
    const taken = decideTake(deps.store, {
      id: event.refId,
      action: event.action,
      reason: event.value,
    });
    if (taken.kind === "closed") return `That take is already ${taken.status}.`;
    if (taken.kind === "updated") {
      const firstKill = taken.take.status === "killed" && taken.previous !== "killed";
      if (firstKill && !taken.take.kill_reason) await askWhy(deps.approval, event.refId);
      if (event.action === "keep") return "Kept.";
      return event.value ? "Killed, reason saved." : "Killed.";
    }
  }

  // Not a take: the id names a draft, kept through the approvals page's own rules.
  if (event.action === "keep" && !isLeon) return "Only Leon can approve a post.";
  const result = event.action === "keep" ? approve(event.refId) : reject(event.refId);
  if (result.kind === "updated") return result.draft.status === "approved" ? "Approved." : "Rejected.";
  if (result.kind === "not_draft") return `That draft is already ${result.status}.`;
  return "Nothing by that id.";
}

// The kill already happened, so a failed follow-up question changes nothing.
async function askWhy(approval: ApprovalAdapter, takeId: string): Promise<void> {
  try {
    await approval.send({
      kind: "take_keep_kill",
      refId: takeId,
      text: `Killed ${takeId}. Reply with why, if you want it on record.`,
      options: [],
    });
  } catch (error) {
    if (!(error instanceof AdapterException)) throw error;
    console.log(`telegram reason prompt failed: ${error.error.code}`);
  }
}

async function saveVoiceNote(
  event: ApprovalEvent,
  deps: TelegramWebhookDeps,
  isLeon: boolean,
): Promise<string> {
  if (!isLeon) return "Only Leon's voice notes go to the Take Bank.";
  if (!event.voice) return "That voice note had no audio.";
  const id = `take-${event.refId}`;
  if (deps.store.takes.some((take) => take.id === id)) return "Already saved.";
  const { text } = await deps.stt.transcribe(event.voice);
  if (text.trim() === "") return "No words were heard in that voice note.";
  // Checked again: a redelivery may have saved it while this one was transcribing.
  if (deps.store.takes.some((take) => take.id === id)) return "Already saved.";
  deps.store.takes.push({
    id,
    words: text,
    speaker: "Leon",
    date: event.at.slice(0, 10),
    source_ref: event.value ?? event.refId,
    source_type: "news_answer",
    topic: "voice note",
    stance: "",
    heat: 0,
    status: "fresh",
    identities: ["leon"],
    categories: [],
  });
  return "Saved to the Take Bank.";
}

function unauthorized(): Response {
  return Response.json({ error: "unauthorized" }, { status: 401 });
}

function ignored(): Response {
  return Response.json({ ok: true });
}

// Telegram runs the Bot API method named in a webhook's reply body, so the tap or message
// is answered without a second request.
function reply(update: unknown, text: string): Response {
  const body = update as { callback_query?: { id?: string }; message?: { chat?: { id?: number } } };
  if (body?.callback_query?.id) {
    return Response.json({ method: "answerCallbackQuery", callback_query_id: body.callback_query.id, text });
  }
  if (body?.message?.chat?.id !== undefined) {
    return Response.json({ method: "sendMessage", chat_id: body.message.chat.id, text });
  }
  return ignored();
}
