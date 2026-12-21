import type { Draft, DraftStatus } from "../schemas/types.ts";
import type { RecordStore } from "../store";

export type ApprovalAction = "approve" | "reject";

export interface DecisionInput {
  id: string;
  action: ApprovalAction;
  /** Required, and not blank, when approving: Leon's name goes on the draft. */
  approvedBy?: string;
  now: string;
}

export type DecisionResult =
  | { kind: "updated"; draft: Draft }
  | { kind: "unknown_draft" }
  | { kind: "missing_approver" }
  | { kind: "not_draft"; status: DraftStatus };

/**
 * Leon's decision on one draft. Approving records who approved and when; only a
 * draft still in status "draft" can change, and a refused decision leaves the
 * record exactly as it was.
 */
export function decideDraft(store: RecordStore, input: DecisionInput): DecisionResult {
  const draft = store.drafts.find((candidate) => candidate.id === input.id);
  if (draft === undefined) return { kind: "unknown_draft" };

  const approver = input.approvedBy?.trim() ?? "";
  if (input.action === "approve" && approver === "") return { kind: "missing_approver" };

  if (draft.status !== "draft") return { kind: "not_draft", status: draft.status };

  if (input.action === "approve") {
    draft.status = "approved";
    draft.approved_by = approver;
    draft.approved_at = input.now;
    return { kind: "updated", draft };
  }

  draft.status = "rejected";
  return { kind: "updated", draft };
}
