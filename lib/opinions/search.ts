// Finding the position behind a question. Filters come first, because "what did
// he say about Notion" should never be answered about something else; then the
// candidates are ranked on meaning together with shared words, so an exact tool
// name still counts even when the model ranks something else a shade higher.

import { textSimilarity } from "../history/normalise.ts";
import type { OpinionPosition, OpinionStore } from "./types.ts";

/** How much of the rank is meaning, and how much is the words themselves. */
export const MEANING_WEIGHT = 0.8;
export const SHARED_WORDS_WEIGHT = 0.2;

export interface SearchFilter {
  pillar?: string;
  topic?: string;
  tool?: string;
  status?: string;
  /** ISO dates, inclusive: the position was said inside them. */
  from?: string;
  to?: string;
}

export interface TakeBehindPosition {
  id: string;
  words: string;
  date: string;
  source_ref: string;
}

export interface RankablePosition {
  position: OpinionPosition;
  /** The position's own vector, normally the middle of the takes behind it. */
  vector: number[];
  takes: TakeBehindPosition[];
}

export interface SearchHit {
  position: OpinionPosition;
  score: number;
  /** How much of the score came from meaning, kept so a result can be explained. */
  meaning: number;
  takes: TakeBehindPosition[];
}

function cosine(left: number[], right: number[]): number {
  let dot = 0;
  let leftNorm = 0;
  let rightNorm = 0;
  for (let i = 0; i < left.length; i += 1) {
    dot += left[i] * right[i];
    leftNorm += left[i] * left[i];
    rightNorm += right[i] * right[i];
  }
  if (leftNorm === 0 || rightNorm === 0) return 0;
  return dot / Math.sqrt(leftNorm * rightNorm);
}

export function matchesFilter(position: OpinionPosition, filter: SearchFilter): boolean {
  if (filter.pillar !== undefined && position.pillar !== filter.pillar) return false;
  if (filter.topic !== undefined && position.topic.trim().toLowerCase() !== filter.topic.trim().toLowerCase()) {
    return false;
  }
  if (filter.tool !== undefined && (position.tool ?? "").trim().toLowerCase() !== filter.tool.trim().toLowerCase()) {
    return false;
  }
  if (filter.status !== undefined && position.status !== filter.status) return false;
  if (filter.from !== undefined && position.last_said < filter.from) return false;
  if (filter.to !== undefined && position.first_held > filter.to) return false;
  return true;
}

/** The words a position is made of: its view, its tool, and the takes behind it. */
function sharedWordsScore(query: string, candidate: RankablePosition): number {
  const texts = [candidate.position.view, candidate.position.tool ?? "", candidate.position.owner_version ?? ""];
  for (const take of candidate.takes) texts.push(take.words);
  let best = 0;
  for (const text of texts) {
    if (text.trim() === "") continue;
    best = Math.max(best, textSimilarity(query, text));
  }
  return best;
}

export function rankPositions(
  query: string,
  queryVector: number[],
  candidates: RankablePosition[],
  options: { filter?: SearchFilter; limit?: number } = {},
): SearchHit[] {
  const filter = options.filter ?? {};
  const limit = options.limit ?? 5;
  const hits: SearchHit[] = [];
  for (const candidate of candidates) {
    if (!matchesFilter(candidate.position, filter)) continue;
    const meaning = cosine(queryVector, candidate.vector);
    const words = sharedWordsScore(query, candidate);
    hits.push({
      position: candidate.position,
      score: MEANING_WEIGHT * meaning + SHARED_WORDS_WEIGHT * words,
      meaning,
      takes: [...candidate.takes].sort((left, right) => (left.date < right.date ? -1 : left.date > right.date ? 1 : 0)),
    });
  }
  return hits
    .sort((left, right) => {
      if (right.score !== left.score) return right.score - left.score;
      return left.position.id.localeCompare(right.position.id);
    })
    .slice(0, limit);
}

/** A position's vector: the middle of the vectors of the takes behind it. */
export function centreOf(vectors: number[][], size: number): number[] {
  if (vectors.length === 0) return new Array<number>(size).fill(0);
  const sum = new Array<number>(size).fill(0);
  for (const vector of vectors) for (let i = 0; i < size; i += 1) sum[i] += vector[i] / vectors.length;
  const norm = Math.hypot(...sum) || 1;
  return sum.map((value) => value / norm);
}

/**
 * Everything a search needs from the store, with each position's vector taken
 * from the takes behind it. Fails for a position with no take vectors: it needs
 * vectors made first, which scripts/opinions/embed-fixtures.ts does for the
 * sample set and the app does for real takes.
 */
export async function loadSearchCandidates(
  store: OpinionStore,
  model: string,
): Promise<{ candidates: RankablePosition[]; size: number }> {
  const positions = await store.allPositions();
  const takes = await store.allTakes();
  const takeById = new Map(takes.map((take) => [take.id, take]));
  let size = 0;
  const candidates: RankablePosition[] = [];
  for (const position of positions) {
    const links = await store.takesForPosition(position.id);
    const takesBehind: TakeBehindPosition[] = [];
    const vectors: number[][] = [];
    for (const link of links) {
      const take = takeById.get(link.take_id);
      if (!take) continue;
      takesBehind.push({ id: take.id, words: take.words, date: take.date, source_ref: take.source_ref });
      const stored = await store.getVector("take", take.id, model);
      if (stored) {
        vectors.push(stored.vector);
        size = stored.size;
      }
    }
    candidates.push({ position, vector: centreOf(vectors, size), takes: takesBehind });
  }
  return { candidates, size };
}
