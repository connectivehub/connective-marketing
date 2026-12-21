import type { ApprovalAdapter, ApprovalEvent, ApprovalKind, ApprovalPrompt } from "../../approval";
import { FAKE_PROVIDER, FakeBase, invalidInput, isOneOf } from "./common";

const KINDS: readonly ApprovalKind[] = ["take_keep_kill", "news_interview", "batch"];
const ACTIONS: readonly ApprovalEvent["action"][] = [
  "keep",
  "kill",
  "edit",
  "approve_all",
  "reject",
  "choose",
  "voice_answer",
];

export class FakeApprovalAdapter extends FakeBase implements ApprovalAdapter {
  readonly name = FAKE_PROVIDER;
  private readonly authorizedActorIds: readonly string[];
  private sent = 0;

  constructor(authorizedActorIds: string[] = ["fake-actor"]) {
    super();
    this.authorizedActorIds = [...authorizedActorIds];
  }

  async send(p: ApprovalPrompt): Promise<{ messageId: string }> {
    this.enter("send", p);
    if (p.text.trim() === "") throw invalidInput("prompt text is empty");
    this.sent += 1;
    return { messageId: `fake-message-${this.sent}` };
  }

  // Returns an event only for a payload that has every required field in the right shape.
  async parseInbound(payload: unknown): Promise<ApprovalEvent | null> {
    this.enter("parseInbound", payload);
    if (typeof payload !== "object" || payload === null) return null;
    const p = payload as Record<string, unknown>;
    if (
      !isOneOf(KINDS, p.kind) ||
      typeof p.refId !== "string" ||
      !isOneOf(ACTIONS, p.action) ||
      typeof p.actorId !== "string" ||
      typeof p.at !== "string" ||
      (p.value !== undefined && typeof p.value !== "string")
    ) {
      return null;
    }
    return {
      kind: p.kind,
      refId: p.refId,
      action: p.action,
      actorId: p.actorId,
      at: p.at,
      value: typeof p.value === "string" ? p.value : undefined,
    };
  }

  isAuthorized(actorId: string): boolean {
    this.enter("isAuthorized", actorId);
    return this.authorizedActorIds.includes(actorId);
  }
}
