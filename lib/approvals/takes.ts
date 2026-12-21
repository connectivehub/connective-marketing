import type { TakeBankEntry, TakeStatus } from "../schemas/types.ts";
import type { RecordStore } from "../store";

export interface TakeDecisionInput {
  id: string;
  action: "keep" | "kill";
  /** Why it was killed. Optional, and may arrive after the kill itself. */
  reason?: string;
}

export type TakeDecisionResult =
  | { kind: "updated"; take: TakeBankEntry; previous: TakeStatus }
  | { kind: "unknown_take" }
  | { kind: "closed"; status: TakeStatus };

/** Leon's keep or kill on one take. A take already used or retired stays as it is. */
export function decideTake(store: RecordStore, input: TakeDecisionInput): TakeDecisionResult {
  const take = store.takes.find((candidate) => candidate.id === input.id);
  if (take === undefined) return { kind: "unknown_take" };

  const previous = take.status;
  if (previous === "used" || previous === "retired") return { kind: "closed", status: previous };

  if (input.action === "keep") {
    take.status = "kept";
    delete take.kill_reason;
  } else {
    take.status = "killed";
    const reason = input.reason?.trim();
    if (reason) take.kill_reason = reason;
  }
  return { kind: "updated", take, previous };
}
