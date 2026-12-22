// Grouping: each new take goes under the closest position, or starts a proposed
// one when nothing is close enough. Everything here is fixed order and fixed
// tie-breaks, so the same takes always land in the same groups, and the review
// list only ever asks: it never changes a position.
//
// Two takes in the take bank carry a topic, so a take is compared with the
// positions on its own topic first: the same words about "pricing" and about
// "hiring" are not one position however close the numbers look. A take with no
// topic, or a topic no position has yet, is compared with everything.

import { textSimilarity } from "../history/normalise.ts";
import type { OpinionPosition, PositionStatus } from "./types.ts";

/** A take joins a position at or above this, and proposes a new one below it. */
export const GROUP_CLOSENESS_CUTOFF = 0.75;

/** No review list may hold more than this, however many pairs look wrong. */
export const MAX_REVIEW_PAIRS = 30;

/** And no more than this from any one position. */
export const MAX_PAIRS_PER_POSITION = 2;

export interface GroupTake {
  id: string;
  words: string;
  topic: string;
  date: string;
  vector: number[];
}

export interface GroupPosition {
  id: string;
  topic: string;
  status: PositionStatus;
  vector: number[];
}

export interface GroupAssignment {
  take_id: string;
  /** The position it went to, or the id of the proposed position it started. */
  position_id: string;
  /** True when this take started a new position rather than joining one. */
  proposed: boolean;
  closeness: number;
}

export interface ReviewPair {
  position_id: string;
  /** The later take's id. */
  newest: string;
  oldest: string;
  reason: string;
}

export interface GroupResult {
  assignments: GroupAssignment[];
  reviewList: ReviewPair[];
}

/** Words that flip a sentence's direction, in English and in Chinese. */
const OPPOSITION = [
  "not",
  "no",
  "never",
  "nothing",
  "nobody",
  "none",
  "cannot",
  "cant",
  "dont",
  "doesnt",
  "isnt",
  "arent",
  "without",
  "stop",
  "instead",
  "ignore",
  "kill",
  "cut",
  "drop",
  "waste",
  "wrong",
  "ban",
  "nowhere",
  "stale",
  "out",
  "不",
  "没",
  "别",
  "取消",
];

/** Sentiment and order words that only make sense against an opposite. */
const OPPOSITES: Array<[string, string]> = [
  ["keep", "cut"],
  ["add", "remove"],
  ["yes", "no"],
  ["always", "never"],
  ["before", "after"],
  ["start", "stop"],
  ["accept", "refuse"],
  ["more", "less"],
  ["buy", "sell"],
  ["take", "refuse"],
  ["talk", "write"],
  ["one", "two"],
  ["every", "none"],
  ["pay", "waste"],
  ["handshake", "paper"],
  ["hour", "result"],
  ["small", "why"],
  ["ours", "customer"],
  ["own", "they"],
  ["talk", "write it down"],
];

const CJK = /[\u4e00-\u9fff]/;

function words(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s\u4e00-\u9fff]/g, " ")
      .split(/\s+/)
      .filter((word) => word.length > 0),
  );
}

function oppositionCount(text: string): number {
  const tokens = words(text);
  let count = 0;
  for (const marker of OPPOSITION) {
    if (CJK.test(marker) ? text.includes(marker) : tokens.has(marker)) count += 1;
  }
  return count;
}

function hasOppositePair(left: string, right: string): boolean {
  const a = words(left);
  const b = words(right);
  return OPPOSITES.some(([first, second]) => (a.has(first) && b.has(second)) || (a.has(second) && b.has(first)));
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

function centroid(vectors: number[][], size: number): number[] {
  const sum = new Array<number>(size).fill(0);
  for (const vector of vectors) for (let i = 0; i < size; i += 1) sum[i] += vector[i] / vectors.length;
  const norm = Math.hypot(...sum) || 1;
  return sum.map((value) => value / norm);
}

function topicKey(topic: string): string {
  return topic.trim().toLowerCase();
}

interface Cluster {
  id: string;
  topic: string;
  status: PositionStatus;
  members: GroupTake[];
  centre: number[];
}

function byDateThenId(left: GroupTake, right: GroupTake): number {
  if (left.date !== right.date) return left.date < right.date ? -1 : 1;
  return left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
}

export function groupTakes(
  takes: GroupTake[],
  positions: GroupPosition[],
  options: { cutoff?: number; maxReviewPairs?: number } = {},
): GroupResult {
  const cutoff = options.cutoff ?? GROUP_CLOSENESS_CUTOFF;
  const maxReviewPairs = options.maxReviewPairs ?? MAX_REVIEW_PAIRS;
  const size = takes[0]?.vector.length ?? positions[0]?.vector.length ?? 0;

  const clusters: Cluster[] = positions.map((position) => ({
    id: position.id,
    topic: topicKey(position.topic),
    status: position.status,
    members: [],
    centre: position.vector,
  }));

  const assignments: GroupAssignment[] = [];
  for (const take of [...takes].sort(byDateThenId)) {
    const key = topicKey(take.topic);
    // A take with a topic only meets positions on that topic, or ones that never had one:
    // a subject nobody has a position on starts a new position rather than bending into the nearest.
    const candidates = key === "" ? clusters : clusters.filter((cluster) => cluster.topic === "" || cluster.topic === key);
    let chosen: Cluster | null = null;
    let closeness = -1;
    for (const cluster of [...candidates].sort((left, right) => (left.id < right.id ? -1 : 1))) {
      const score = cosine(take.vector, cluster.centre);
      if (score > closeness) {
        closeness = score;
        chosen = cluster;
      }
    }
    if (chosen !== null && closeness >= cutoff) {
      chosen.members.push(take);
      const withTake = [...chosen.members];
      chosen.centre = centroid(withTake.map((member) => member.vector), size);
      assignments.push({ take_id: take.id, position_id: chosen.id, proposed: false, closeness });
    } else {
      const id = `proposed-${take.id}`;
      clusters.push({
        id,
        topic: key,
        status: "proposed",
        members: [take],
        centre: take.vector,
      });
      assignments.push({ take_id: take.id, position_id: id, proposed: true, closeness: Math.max(closeness, 0) });
    }
  }

  return { assignments, reviewList: reviewPairs(takes, clusters, maxReviewPairs) };
}

/** Pairs inside one position that may disagree, newest first, with a plain reason. */
export function reviewPairs(
  takes: GroupTake[],
  clusters: Array<{ id: string; members: GroupTake[] }>,
  maxPairs = MAX_REVIEW_PAIRS,
): ReviewPair[] {
  const byId = new Map(takes.map((take) => [take.id, take]));
  const scored: Array<{ pair: ReviewPair; score: number }> = [];

  for (const cluster of clusters) {
    const members = cluster.members.filter((member) => byId.has(member.id));
    for (let i = 0; i < members.length; i += 1)
      for (let j = i + 1; j < members.length; j += 1) {
        const [older, newer] = [members[i], members[j]].sort(byDateThenId);
        const olderMarkers = oppositionCount(older.words);
        const newerMarkers = oppositionCount(newer.words);
        const markerDifference = Math.min(Math.abs(olderMarkers - newerMarkers), 2);
        const oneSided = (olderMarkers === 0) !== (newerMarkers === 0);
        const opposite = hasOppositePair(older.words, newer.words);
        if (!oneSided && !opposite) continue;
        const days = Math.abs(Date.parse(newer.date) - Date.parse(older.date)) / 86400000;
        const semanticDistance = 1 - cosine(older.vector, newer.vector);
        const lexicalDistance = 1 - textSimilarity(older.words, newer.words);
        const score =
          (opposite ? 1 : 0) + 0.5 * markerDifference + 0.5 * semanticDistance + 0.5 * lexicalDistance;
        const reasons: string[] = [];
        if (oneSided) reasons.push("one take says no where the other says yes");
        if (opposite) reasons.push("they use opposite words for the same thing");
        if (days >= 30) reasons.push(`${Math.round(days)} days apart`);
        scored.push({
          score,
          pair: {
            position_id: cluster.id,
            newest: newer.id,
            oldest: older.id,
            reason: `${reasons.join(", ")}; wording overlap ${textSimilarity(older.words, newer.words).toFixed(2)}`,
          },
        });
      }
  }

  // One position's best pair first, then everyone's second, and so on, so one busy
  // subject cannot fill the list. No position gives more than MAX_PAIRS_PER_POSITION.
  const byPosition = new Map<string, Array<{ pair: ReviewPair; score: number }>>();
  for (const entry of scored
    .slice()
    .sort((left, right) =>
      right.score === left.score ? left.pair.position_id.localeCompare(right.pair.position_id) : right.score - left.score,
    )) {
    byPosition.set(entry.pair.position_id, [...(byPosition.get(entry.pair.position_id) ?? []), entry]);
  }
  const spread: Array<{ pair: ReviewPair; score: number }> = [];
  for (let round = 0; round < MAX_PAIRS_PER_POSITION; round += 1) {
    for (const positionId of [...byPosition.keys()].sort()) {
      const pair = byPosition.get(positionId)![round];
      if (pair) spread.push(pair);
    }
  }

  return spread
    .sort((left, right) => {
      if (right.score !== left.score) return right.score - left.score;
      const leftNewest = byId.get(left.pair.newest)?.date ?? "";
      const rightNewest = byId.get(right.pair.newest)?.date ?? "";
      if (leftNewest !== rightNewest) return rightNewest < leftNewest ? -1 : 1;
      return left.pair.newest.localeCompare(right.pair.newest);
    })
    .slice(0, maxPairs)
    .map((entry) => entry.pair)
    .sort((left, right) => {
      const leftNewest = byId.get(left.newest)?.date ?? "";
      const rightNewest = byId.get(right.newest)?.date ?? "";
      if (leftNewest !== rightNewest) return rightNewest < leftNewest ? -1 : 1;
      return left.newest.localeCompare(right.newest);
    });
}

/** The position a proposal turns into, ready for the store: always proposed. */
export function proposedPosition(
  id: string,
  take: GroupTake,
  pillar: OpinionPosition["pillar"] = "",
): OpinionPosition {
  return {
    id,
    pillar,
    topic: take.topic,
    view: take.words,
    status: "proposed",
    first_held: take.date,
    last_said: take.date,
  };
}
