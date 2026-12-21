// T19: is a draft or take a repeat of a past post?
//
// Pure and local: normalised word overlap against the history archive, with the
// cut-off in one constant. No model call, no embeddings service, no network.
// Callers (judge-week, produce-drafts) decide what a failed check means; this
// function only compares.

import type { HistoryPost } from "../schemas/types.ts";
import { textSimilarity, topicsOverlap } from "./normalise.ts";

/**
 * How much of a candidate's wording must match a past post, 0 to 1, for the
 * candidate to count as a repeat. A light rewording of the same post scores well
 * above this; a different post on the same topic scores far below.
 */
export const REPEAT_TEXT_SIMILARITY_THRESHOLD = 0.6;

export interface RepeatCandidate {
  text: string;
  topic: string;
  /** HistoryPost id this candidate deliberately re-runs. That post is not a repeat. */
  rerun_of?: string;
}

export type RepeatVerdict =
  | { pass: true }
  | {
      pass: false;
      reason: string;
      post_id: string;
      post_url: string;
      similarity: number;
    };

interface ScoredPost {
  post: HistoryPost;
  similarity: number;
}

function isBetter(candidate: ScoredPost, current: ScoredPost): boolean {
  if (candidate.similarity !== current.similarity) return candidate.similarity > current.similarity;
  const candidateAt = Date.parse(candidate.post.posted_at);
  const currentAt = Date.parse(current.post.posted_at);
  if (candidateAt !== currentAt) return candidateAt < currentAt;
  return candidate.post.id < current.post.id;
}

export function checkForRepeat(
  candidate: RepeatCandidate,
  history: readonly HistoryPost[],
): RepeatVerdict {
  let best: ScoredPost | undefined;

  for (const post of history) {
    if (candidate.rerun_of !== undefined && candidate.rerun_of === post.id) continue;
    if (!topicsOverlap(candidate.topic, post.topic)) continue;

    const similarity = textSimilarity(candidate.text, post.text);
    if (similarity < REPEAT_TEXT_SIMILARITY_THRESHOLD) continue;

    if (best === undefined || isBetter({ post, similarity }, best)) best = { post, similarity };
  }

  if (best === undefined) return { pass: true };

  return {
    pass: false,
    reason: `Repeats a past post: ${best.post.url}`,
    post_id: best.post.id,
    post_url: best.post.url,
    similarity: best.similarity,
  };
}
