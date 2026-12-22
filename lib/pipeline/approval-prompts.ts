// Batch approval (ARCHITECTURE section 19), with Approve all and a Reject per draft. Approve all
// covers every draft on its message, so each one is shown whole there, not summarised.

import { createHash } from "node:crypto";
import { identityName, platformName } from "../../app/approvals/view.ts";
import type { ApprovalPrompt } from "../../src/adapters/approval.ts";
import type { Draft } from "../schemas/types.ts";

// Telegram's limit on one message, and the most drafts its adapter takes on one batch.
const MAX_CHARS = 4096;
const MAX_DRAFTS = 99;

const HEADER = "Drafts waiting for your approval.";

export interface Graded {
  draft: Draft;
  score: number;
}

export interface BatchPrompts {
  prompts: ApprovalPrompt[];
  /** Ids of drafts too long to show whole in one message. */
  tooLong: string[];
}

export function batchPrompts(drafts: readonly Graded[]): BatchPrompts {
  const batches: { id: string; label: string; block: string }[][] = [];
  const tooLong: string[] = [];
  let length = 0;
  drafts.forEach(({ draft, score }, index) => {
    const label = `${index + 1} (${identityName(draft.identity)}, ${platformName(draft.platform)})`;
    const block = `\n\n${label}, score ${score}\n${draft.body}`;
    if (HEADER.length + block.length > MAX_CHARS) {
      tooLong.push(draft.id);
      return;
    }
    const current = batches.at(-1);
    if (current && current.length < MAX_DRAFTS && length + block.length <= MAX_CHARS) {
      current.push({ id: draft.id, label, block });
      length += block.length;
    } else {
      batches.push([{ id: draft.id, label, block }]);
      length = HEADER.length + block.length;
    }
  });

  const prompts = batches.map((batch): ApprovalPrompt => {
    const ids = batch.map(({ id }) => id).join(",");
    return {
      kind: "batch",
      refId: `batch-${createHash("sha256").update(ids).digest("hex").slice(0, 12)}`,
      text: HEADER + batch.map(({ block }) => block).join(""),
      options: batch.map(({ id, label }) => ({ id, label })),
    };
  });
  return { prompts, tooLong };
}
