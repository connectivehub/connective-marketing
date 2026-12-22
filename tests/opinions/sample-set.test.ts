import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { textSimilarity } from "../../lib/history/normalise.ts";
import {
  IDENTITIES,
  TAKE_CATEGORIES,
  TAKE_SOURCE_TYPES,
  TAKE_STATUSES,
} from "../../lib/schemas/types.ts";
import type { TakeBankEntry } from "../../lib/schemas/types.ts";

// Invented takes only, frozen once this file merges: every later piece reads
// these fixtures and none may edit them. The answer key is checked here so a
// mistake shows up as a failing test rather than as a quiet shift in the score.

interface KeyPosition {
  id: string;
  pillar: "market" | "organisation" | "upkeep" | "shop" | "";
  topic: string;
  view: string;
  takes: string[];
}

interface OpinionKey {
  version: number;
  positions: KeyPosition[];
  unassigned: string[];
  contradictingPairs: Array<{ position: string; earlier: string; later: string }>;
}

interface OpinionQuestion {
  id: string;
  position: string;
  words: string;
}

interface SplitFixture {
  rule: string;
  holdoutPositions: string[];
  holdoutTakes: string[];
  holdoutQuestions: string[];
}

function fixture<T>(name: string): T {
  return JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8")) as T;
}

const takes = fixture<TakeBankEntry[]>("takes.json");
const key = fixture<OpinionKey>("key.json");
const questions = fixture<OpinionQuestion[]>("questions.json");
const split = fixture<SplitFixture>("split.json");

const takesById = new Map(takes.map((take) => [take.id, take]));
const POSITION_COUNT = 24;
const TAKE_COUNT = 120;
const UNASSIGNED_COUNT = 10;
const CONTRADICTION_COUNT = 10;
const QUESTION_COUNT = 48;
const HAN = /[\p{Script=Han}]/u;

function positionFor(takeId: string): KeyPosition | undefined {
  return key.positions.find((position) => position.takes.includes(takeId));
}

describe("sample takes", () => {
  it("holds 120 takes with unique ids", () => {
    expect(takes).toHaveLength(TAKE_COUNT);
    expect(new Set(takes.map((take) => take.id)).size).toBe(TAKE_COUNT);
  });

  it("uses the TakeBankEntry shape from lib/schemas/types.ts", () => {
    for (const take of takes) {
      expect(take.id).toMatch(/^take-s\d{3}$/);
      expect(typeof take.words).toBe("string");
      expect(take.words.trim().length).toBeGreaterThan(0);
      expect(take.speaker).toBe("Leon");
      expect(take.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(take.source_ref).toMatch(/^sample-/);
      expect(take.source_ref).not.toMatch(/[A-Z]/);
      expect(TAKE_SOURCE_TYPES).toContain(take.source_type);
      expect(take.topic.trim().length).toBeGreaterThan(0);
      expect(take.stance.trim().length).toBeGreaterThan(0);
      expect(Number.isInteger(take.heat)).toBe(true);
      expect(take.heat).toBeGreaterThanOrEqual(0);
      expect(take.heat).toBeLessThanOrEqual(10);
      expect(TAKE_STATUSES).toContain(take.status);
      expect(take.identities.length).toBeGreaterThan(0);
      for (const identity of take.identities) expect(IDENTITIES).toContain(identity);
      for (const category of take.categories) expect(TAKE_CATEGORIES).toContain(category);
    }
  });

  it("keeps at least 12 takes in Chinese or mixed Chinese and English", () => {
    expect(takes.filter((take) => HAN.test(take.words)).length).toBeGreaterThanOrEqual(12);
  });
});

describe("answer key", () => {
  it("groups every take into one of 24 positions of 3 to 7 takes, or into none", () => {
    expect(key.positions).toHaveLength(POSITION_COUNT);
    const seen = new Set<string>();
    for (const position of key.positions) {
      expect(position.takes.length).toBeGreaterThanOrEqual(3);
      expect(position.takes.length).toBeLessThanOrEqual(7);
      for (const takeId of position.takes) {
        expect(takesById.has(takeId)).toBe(true);
        expect(seen.has(takeId)).toBe(false);
        seen.add(takeId);
      }
    }
    expect(key.unassigned).toHaveLength(UNASSIGNED_COUNT);
    for (const takeId of key.unassigned) {
      expect(takesById.has(takeId)).toBe(true);
      expect(seen.has(takeId)).toBe(false);
      seen.add(takeId);
    }
    expect(seen.size).toBe(TAKE_COUNT);
  });

  it("names the 10 pairs where a later take contradicts an earlier one", () => {
    expect(key.contradictingPairs).toHaveLength(CONTRADICTION_COUNT);
    for (const pair of key.contradictingPairs) {
      const earlier = takesById.get(pair.earlier);
      const later = takesById.get(pair.later);
      expect(earlier).toBeDefined();
      expect(later).toBeDefined();
      expect(positionFor(pair.earlier)?.id).toBe(pair.position);
      expect(positionFor(pair.later)?.id).toBe(pair.position);
      expect(later!.date > earlier!.date).toBe(true);
    }
  });

  it("asks two questions per position, worded as a shop owner would ask", () => {
    expect(questions).toHaveLength(QUESTION_COUNT);
    expect(new Set(questions.map((question) => question.id)).size).toBe(QUESTION_COUNT);
    for (const position of key.positions) {
      const own = questions.filter((question) => question.position === position.id);
      expect(own).toHaveLength(2);
      for (const question of own) expect(question.words.trim().length).toBeGreaterThan(0);
    }
    expect(new Set(questions.map((question) => question.position)).size).toBe(POSITION_COUNT);
  });

  it("keeps 30% of positions back as holdout by a fixed rule", () => {
    expect(split.holdoutPositions).toHaveLength(7);
    const expected = key.positions
      .map((position) => position.id)
      .filter((id) => [0, 3, 6].includes(Number(id.slice(4)) % 10));
    expect(split.holdoutPositions).toEqual(expected);
    const positionTakes = key.positions
      .filter((position) => split.holdoutPositions.includes(position.id))
      .flatMap((position) => position.takes);
    expect(split.holdoutTakes.sort()).toEqual(positionTakes.sort());
    const positionQuestions = questions
      .filter((question) => split.holdoutPositions.includes(question.position))
      .map((question) => question.id);
    expect(split.holdoutQuestions.sort()).toEqual(positionQuestions.sort());
    expect(split.rule.length).toBeGreaterThan(0);
  });
});

describe("word overlap proves nothing", () => {
  it("keeps takes in one position well below the 0.6 the solver has to beat", () => {
    const tooClose: string[] = [];
    for (const position of key.positions) {
      for (let i = 0; i < position.takes.length; i += 1) {
        for (let j = i + 1; j < position.takes.length; j += 1) {
          const left = takesById.get(position.takes[i])!;
          const right = takesById.get(position.takes[j])!;
          const score = textSimilarity(left.words, right.words);
          if (score >= 0.6) {
            tooClose.push(`${position.id}: ${left.id} / ${right.id} = ${score.toFixed(2)}`);
          }
        }
      }
    }
    expect(tooClose).toEqual([]);
  });
});
