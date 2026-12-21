import type { ApprovalDraftView } from "../../lib/approvals/view";
import type { Identity, Platform } from "../../lib/schemas/types.ts";

export type ApprovalAction = "approve" | "reject";

export const KEY_PROMPT =
  "Paste the approvals key to list the drafts waiting for a decision. The key stays in this tab and is never saved.";
export const KEY_REFUSED_MESSAGE =
  "That key was refused. Check the approvals key and try again.";
export const NO_DRAFTS_MESSAGE = "No drafts are waiting for approval.";
export const LIST_FAILED_MESSAGE =
  "The drafts could not be loaded. Check the connection and try again.";
export const FAILED_ACTION_MESSAGE = "The action did not go through. Nothing changed.";
export const STALE_ACTION_MESSAGE =
  "This draft already has a decision. Reload the list to see it.";
export const NEEDS_NAME_MESSAGE = "Enter your name before approving a draft.";

export function identityName(identity: Identity): string {
  switch (identity) {
    case "leon":
      return "Leon";
    case "connective_labs":
      return "Connective Labs";
    case "tk_ong":
      return "TK Ong";
  }
}

const PLATFORM_NAMES: Record<Platform, string> = {
  linkedin: "LinkedIn",
  x: "X",
  instagram: "Instagram",
  threads: "Threads",
  facebook: "Facebook",
  youtube_shorts: "YouTube Shorts",
  substack: "Substack",
  substack_notes: "Substack Notes",
};

export function platformName(platform: Platform): string {
  return PLATFORM_NAMES[platform];
}

export function draftsMessage(count: number): string | null {
  return count === 0 ? NO_DRAFTS_MESSAGE : null;
}

export interface DecisionRequest {
  id: string;
  action: ApprovalAction;
  approver: string;
}

export type DecisionGate =
  | { kind: "send"; body: { id: string; action: ApprovalAction; approved_by: string } }
  | { kind: "notice"; message: string; focus: "approver" };

/** What pressing Approve or Reject does: refuse a nameless approval, otherwise send it. */
export function gateDecision(request: DecisionRequest): DecisionGate {
  if (request.action === "approve" && request.approver.trim() === "") {
    return { kind: "notice", message: NEEDS_NAME_MESSAGE, focus: "approver" };
  }
  return {
    kind: "send",
    body: { id: request.id, action: request.action, approved_by: request.approver },
  };
}

export function actionSucceededMessage(
  action: ApprovalAction,
  draft: Pick<ApprovalDraftView, "identity" | "platform">,
): string {
  const verb = action === "approve" ? "Approved" : "Rejected";
  return `${verb} the ${platformName(draft.platform)} draft for ${identityName(draft.identity)}.`;
}

export function actionFailureMessage(status: number, body: unknown): string {
  if (status === 401) return KEY_REFUSED_MESSAGE;
  if (status === 409) return STALE_ACTION_MESSAGE;
  const error =
    typeof body === "object" &&
    body !== null &&
    typeof (body as { error?: unknown }).error === "string"
      ? (body as { error: string }).error
      : undefined;
  if ((status === 400 || status === 404) && error !== undefined) return error;
  return FAILED_ACTION_MESSAGE;
}
