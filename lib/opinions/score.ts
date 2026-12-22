// One number, from one command. The pipeline is the library's own: group the
// takes, search the questions against the positions that came out, and read the
// review list. Nothing here knows the answer key except to compare against it,
// and the baseline runs the same three parts on plain word overlap so the two
// numbers are comparable.

import { textSimilarity } from "../history/normalise.ts";
import type { TakeBankEntry } from "../schemas/types.ts";
import { groupTakes, MAX_REVIEW_PAIRS, reviewPairs, type GroupTake } from "./group.ts";
import { centreOf, rankPositions, type RankablePosition } from "./search.ts";

export const SEARCH_WEIGHT = 50;
export const GROUPING_WEIGHT = 35;
export const CHANGED_MINDS_WEIGHT = 15;
export const FINISH_SCORE = 80;
export const FINISH_MARGIN = 15;
export const HOLDOUT_GAP = 8;
/** Word overlap needs this much in common before it puts two takes together. */
export const BASELINE_GROUPING_CUTOFF = 0.3;

export interface SamplePosition {
  id: string;
  pillar: "market" | "organisation" | "upkeep" | "shop" | "";
  topic: string;
  view: string;
  takes: string[];
}

export interface SampleQuestion {
  id: string;
  position: string;
  words: string;
}

export interface SampleSet {
  takes: TakeBankEntry[];
  key: { positions: SamplePosition[]; contradictingPairs: Array<{ earlier: string; later: string }> };
  questions: SampleQuestion[];
  split: { holdoutPositions: string[] };
  vectors: { size: number; takes: Record<string, number[]>; questions: Record<string, number[]> };
}

export interface ScoreParts {
  search: number;
  grouping: number;
  changedMinds: number;
}

export interface ScoreReport {
  score: number;
  parts: ScoreParts;
  baseline: number;
  baselineParts: ScoreParts;
  margin: number;
  questionsScored: number;
  reviewPairs: number;
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function toGroupTakes(takes: TakeBankEntry[], vectors: Record<string, number[]>): GroupTake[] {
  return takes.map((take) => ({
    id: take.id,
    words: take.words,
    topic: take.topic,
    date: take.date,
    vector: vectors[take.id],
  }));
}

interface Pipeline {
  clusters: Map<string, string[]>;
  reviewList: Array<{ newest: string; oldest: string }>;
}

function runPipeline(sample: SampleSet, only: (id: string) => boolean): Pipeline {
  const takes = sample.takes.filter((take) => only(take.id));
  const result = groupTakes(toGroupTakes(takes, sample.vectors.takes), []);
  const clusters = new Map<string, string[]>();
  for (const assignment of result.assignments) {
    clusters.set(assignment.position_id, [...(clusters.get(assignment.position_id) ?? []), assignment.take_id]);
  }
  return { clusters, reviewList: result.reviewList.map((pair) => ({ newest: pair.newest, oldest: pair.oldest })) };
}

/** The baseline: clusters by word overlap only, no meaning, no topic block. */
function runBaseline(sample: SampleSet, only: (id: string) => boolean): Pipeline {
  const takes = sample.takes.filter((take) => only(take.id)).sort((left, right) =>
    left.date === right.date ? left.id.localeCompare(right.id) : left.date < right.date ? -1 : 1,
  );
  const clusters: Array<{ id: string; words: string[] }> = [];
  const memberOf = new Map<string, string>();
  for (const take of takes) {
    let best: { id: string; score: number } | null = null;
    for (const cluster of clusters) {
      const score = Math.max(...cluster.words.map((words) => textSimilarity(take.words, words)));
      if (best === null || score > best.score) best = { id: cluster.id, score };
    }
    if (best !== null && best.score >= BASELINE_GROUPING_CUTOFF) {
      clusters.find((cluster) => cluster.id === best!.id)!.words.push(take.words);
      memberOf.set(take.id, best.id);
    } else {
      const id = `overlap-${take.id}`;
      clusters.push({ id, words: [take.words] });
      memberOf.set(take.id, id);
    }
  }
  const grouped = new Map<string, string[]>();
  for (const [takeId, clusterId] of memberOf) grouped.set(clusterId, [...(grouped.get(clusterId) ?? []), takeId]);
  // The review list on the baseline's own clusters, read with the library's rules.
  const groupTakes_ = toGroupTakes(takes, sample.vectors.takes);
  const byId = new Map(groupTakes_.map((take) => [take.id, take]));
  const review = reviewPairs(
    groupTakes_,
    [...grouped.entries()].map(([id, members]) => ({ id, members: members.map((member) => byId.get(member)!) })),
  );
  return { clusters: grouped, reviewList: review.map((pair) => ({ newest: pair.newest, oldest: pair.oldest })) };
}

function pairwiseF1(sample: SampleSet, clusters: Map<string, string[]>, only: (id: string) => boolean): number {
  const keyOf = new Map<string, string>();
  for (const position of sample.key.positions) for (const id of position.takes) keyOf.set(id, position.id);
  const clusterOf = new Map<string, string>();
  for (const [clusterId, members] of clusters) for (const id of members) clusterOf.set(id, clusterId);
  const ids = sample.takes.filter((take) => only(take.id)).map((take) => take.id);

  let together = 0;
  let wrong = 0;
  let apart = 0;
  for (let i = 0; i < ids.length; i += 1)
    for (let j = i + 1; j < ids.length; j += 1) {
      const sameCluster = clusterOf.get(ids[i]) !== undefined && clusterOf.get(ids[i]) === clusterOf.get(ids[j]);
      const samePosition = keyOf.get(ids[i]) !== undefined && keyOf.get(ids[i]) === keyOf.get(ids[j]);
      if (sameCluster && samePosition) together += 1;
      else if (sameCluster) wrong += 1;
      else if (samePosition) apart += 1;
    }
  const precision = together / (together + wrong || 1);
  const recall = together / (together + apart || 1);
  return precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
}

function searchShare(
  sample: SampleSet,
  clusters: Map<string, string[]>,
  which: "all" | "main" | "holdout",
  mode: "meaning" | "words",
): { share: number; asked: number } {
  const keyOf = new Map<string, string>();
  for (const position of sample.key.positions) for (const id of position.takes) keyOf.set(id, position.id);
  const takeById = new Map(sample.takes.map((take) => [take.id, take]));
  const candidates: RankablePosition[] = [...clusters.entries()]
    .filter(([, members]) => members.length > 0)
    .map(([id, members]) => ({
      position: {
        id,
        pillar: "",
        topic: takeById.get(members[0])?.topic ?? "",
        view: takeById.get(members[0])?.words ?? "",
        status: "proposed" as const,
        first_held: "",
        last_said: "",
      },
      vector: centreOf(members.map((member) => sample.vectors.takes[member]), sample.vectors.size),
      takes: members.map((member) => {
        const take = takeById.get(member)!;
        return { id: take.id, words: take.words, date: take.date, source_ref: take.source_ref };
      }),
    }));

  const holdout = new Set(sample.split.holdoutPositions);
  const asked = sample.questions.filter(
    (question) => which === "all" || holdout.has(question.position) === (which === "holdout"),
  );
  let hits = 0;
  for (const question of asked) {
    const ranked =
      mode === "meaning"
        ? rankPositions(question.words, sample.vectors.questions[question.id], candidates, { limit: 3 })
        : [...candidates]
            .map((candidate) => ({
              position: candidate.position,
              score: Math.max(...candidate.takes.map((take) => textSimilarity(question.words, take.words))),
              meaning: 0,
              takes: candidate.takes,
            }))
            .sort((left, right) => right.score - left.score)
            .slice(0, 3);
    const anyRight = ranked.some((hit) => hit.takes.some((take) => keyOf.get(take.id) === question.position));
    if (anyRight) hits += 1;
  }
  return { share: asked.length === 0 ? 0 : hits / asked.length, asked: asked.length };
}

function changedMindsShare(sample: SampleSet, reviewList: Array<{ newest: string; oldest: string }>): number {
  if (reviewList.length > MAX_REVIEW_PAIRS) return 0;
  const listed = new Set(reviewList.map((pair) => [pair.newest, pair.oldest].sort().join("|")));
  const found = sample.key.contradictingPairs.filter((pair) => listed.has([pair.earlier, pair.later].sort().join("|")));
  return sample.key.contradictingPairs.length === 0 ? 0 : found.length / sample.key.contradictingPairs.length;
}

function partsOf(search: number, grouping: number, changed: number): ScoreParts {
  return {
    search: round(search * SEARCH_WEIGHT),
    grouping: round(grouping * GROUPING_WEIGHT),
    changedMinds: round(changed * CHANGED_MINDS_WEIGHT),
  };
}

function total(parts: ScoreParts): number {
  return round(parts.search + parts.grouping + parts.changedMinds);
}

/** Scores the whole sample, the main split, or the holdout, the same way. */
export function scoreOpinions(sample: SampleSet, which: "all" | "main" | "holdout" = "all"): ScoreReport {
  const holdout = new Set(sample.split.holdoutPositions);
  const positionOf = new Map<string, string>();
  for (const position of sample.key.positions) for (const id of position.takes) positionOf.set(id, position.id);
  const only =
    which === "all"
      ? () => true
      : which === "main"
        ? (id: string) => !holdout.has(positionOf.get(id) ?? "")
        : (id: string) => holdout.has(positionOf.get(id) ?? "");

  const pipeline = runPipeline(sample, only);
  const search = searchShare(sample, pipeline.clusters, which, "meaning");
  const grouping = pairwiseF1(sample, pipeline.clusters, only);
  const changed = changedMindsShare(sample, pipeline.reviewList);
  const parts = partsOf(search.share, grouping, changed);

  const baseline = runBaseline(sample, only);
  const baselineSearch = searchShare(sample, baseline.clusters, which, "words");
  const baselineGrouping = pairwiseF1(sample, baseline.clusters, only);
  const baselineChanged = changedMindsShare(sample, baseline.reviewList);
  const baselineParts = partsOf(baselineSearch.share, baselineGrouping, baselineChanged);

  const score = total(parts);
  const baselineTotal = total(baselineParts);
  return {
    score,
    parts,
    baseline: baselineTotal,
    baselineParts,
    margin: round(score - baselineTotal),
    questionsScored: search.asked,
    reviewPairs: pipeline.reviewList.length,
  };
}

export interface FinishLine {
  passed: boolean;
  lines: Array<{ check: string; passed: boolean; detail: string }>;
}

/** The finish line in docs/handoff/CAPY-OPINION-MAP.md, checked in one place. */
export function checkFinishLine(all: ScoreReport, main: ScoreReport, holdout: ScoreReport): FinishLine {
  const lines = [
    {
      check: `score ${FINISH_SCORE} or more`,
      passed: all.score >= FINISH_SCORE,
      detail: `${all.score}`,
    },
    {
      check: `${FINISH_MARGIN} points above the word-overlap baseline`,
      passed: all.margin >= FINISH_MARGIN,
      detail: `${all.margin} (${all.score} against ${all.baseline})`,
    },
    {
      check: `holdout no more than ${HOLDOUT_GAP} below main`,
      passed: main.score - holdout.score <= HOLDOUT_GAP,
      detail: `main ${main.score}, holdout ${holdout.score}`,
    },
    {
      check: `review list no wider than ${MAX_REVIEW_PAIRS}`,
      passed: all.reviewPairs <= MAX_REVIEW_PAIRS,
      detail: `${all.reviewPairs} pairs`,
    },
  ];
  return { passed: lines.every((line) => line.passed), lines };
}
