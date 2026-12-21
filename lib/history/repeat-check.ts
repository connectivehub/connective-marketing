// T19: is a draft or take a repeat of a past post?
//
// Pure and local: normalised word overlap against the history archive, with the
// cut-off in one constant. No model call, no embeddings service, no network.
// Wording decides; the topic only breaks ties. Callers (judge-week,
// produce-drafts) decide what a failed check means; this function only compares.

import type { HistoryPost } from "../schemas/types.ts";
import { textSimilarity, topicsOverlap } from "./normalise.ts";

/**
 * How much of a candidate's wording must match a past post's text or summary,
 * 0 to 1, for the candidate to count as a repeat. A light rewording of the same
 * post scores well above this; a different post scores far below.
 */
export const REPEAT_TEXT_SIMILARITY_THRESHOLD = 0.6;

export interface RepeatCandidate {
  text: string;
  topic: string;
  /** HistoryPost id this candidate deliberately re-runs. That post's whole re-run family is not a repeat. */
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
  topicMatch: boolean;
}

function similarityTo(candidateText: string, post: HistoryPost): number {
  return Math.max(
    textSimilarity(candidateText, post.text),
    textSimilarity(candidateText, post.summary),
  );
}

function isBetter(candidate: ScoredPost, current: ScoredPost): boolean {
  if (candidate.similarity !== current.similarity) return candidate.similarity > current.similarity;
  if (candidate.topicMatch !== current.topicMatch) return candidate.topicMatch;
  const candidateAt = Date.parse(candidate.post.posted_at);
  const currentAt = Date.parse(current.post.posted_at);
  if (candidateAt !== currentAt) return candidateAt < currentAt;
  return candidate.post.id < current.post.id;
}

/** The post a history record descends from, following rerun_of links that stay inside the archive. */
function rootIdOf(post: HistoryPost, byId: Map<string, HistoryPost>): string {
  let current = post;
  const seen = new Set([current.id]);
  while (current.rerun_of !== undefined) {
    const parent = byId.get(current.rerun_of);
    if (parent === undefined || seen.has(parent.id)) break;
    seen.add(parent.id);
    current = parent;
  }
  return current.id;
}

/**
 * The posts a deliberate re-run covers: the named post, the post it re-ran and
 * every other re-run of that same original, so marking either the original or an
 * earlier re-run excuses the family rather than only one member.
 */
function rerunFamilyOf(rerunOf: string, history: readonly HistoryPost[]): Set<string> {
  const family = new Set([rerunOf]);
  const byId = new Map(history.map((post) => [post.id, post]));
  const named = byId.get(rerunOf);
  if (named === undefined) return family;

  const root = rootIdOf(named, byId);
  family.add(root);
  for (const post of history) {
    if (rootIdOf(post, byId) === root) family.add(post.id);
  }
  return family;
}

export function checkForRepeat(
  candidate: RepeatCandidate,
  history: readonly HistoryPost[],
): RepeatVerdict {
  const excused =
    candidate.rerun_of === undefined ? new Set<string>() : rerunFamilyOf(candidate.rerun_of, history);
  let best: ScoredPost | undefined;

  for (const post of history) {
    if (excused.has(post.id)) continue;

    const similarity = similarityTo(candidate.text, post);
    if (similarity < REPEAT_TEXT_SIMILARITY_THRESHOLD) continue;

    const scored: ScoredPost = {
      post,
      similarity,
      topicMatch: topicsOverlap(candidate.topic, post.topic),
    };
    if (best === undefined || isBetter(scored, best)) best = scored;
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
