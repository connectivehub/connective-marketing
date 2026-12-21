import type { MediaRef } from "./types";

// Telegram primary, Notion view as backup.
export type ApprovalKind = "take_keep_kill" | "news_interview" | "batch";

export interface ApprovalPrompt {
  kind: ApprovalKind;
  refId: string;
  text: string;
  options?: { id: string; label: string }[];
  media?: MediaRef[];
}

export interface ApprovalEvent {
  kind: ApprovalKind;
  refId: string;
  action: "keep" | "kill" | "edit" | "approve_all" | "reject" | "choose" | "voice_answer";
  value?: string;
  voice?: MediaRef;
  actorId: string;
  at: string;
}

export interface ApprovalAdapter {
  readonly name: string;
  send(p: ApprovalPrompt): Promise<{ messageId: string }>;
  parseInbound(payload: unknown, headers: Record<string, string>): Promise<ApprovalEvent | null>;
  isAuthorized(actorId: string): boolean;
}
