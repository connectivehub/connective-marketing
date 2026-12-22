import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { groupTakes, MAX_REVIEW_PAIRS, proposedPosition, type GroupPosition, type GroupTake } from "../../lib/opinions/group.ts";
import type { TakeBankEntry } from "../../lib/schemas/types.ts";

// Small hand-made vectors, so each test says one thing and no model or fixture
// download is involved. Direction carries the meaning: 0.99 against 0.99 is the
// same subject said another way, 0.99 against -0.99 is not.

function vector(...parts: number[]): number[] {
  const out = new Array<number>(8).fill(0);
  parts.forEach((value, index) => {
    out[index] = value;
  });
  return out;
}

function take(id: string, topic: string, date: string, words: string, vec: number[]): GroupTake {
  return { id, words, topic, date, vector: vec };
}

function position(id: string, topic: string, vec: number[], status: GroupPosition["status"] = "proposed"): GroupPosition {
  return { id, topic, status, vector: vec };
}

describe("putting a take under a position", () => {
  it("joins the position that says the same thing in other words", () => {
    const result = groupTakes(
      [
        take("take-a", "software cost", "2026-10-01", "Show me the hours back first.", vector(1, 0)),
        take("take-b", "software cost", "2026-11-01", "Show me the hours first, then the fee.", vector(0.99, 0.1)),
      ],
      [],
      { cutoff: 0.9 },
    );
    expect(result.assignments).toHaveLength(2);
    expect(result.assignments[0].proposed).toBe(true);
    expect(result.assignments[1].position_id).toBe(result.assignments[0].position_id);
    expect(result.assignments[1].proposed).toBe(false);
  });

  it("proposes a new position when nothing is close enough", () => {
    const result = groupTakes(
      [take("take-a", "pricing", "2026-10-01", "Charge for the result.", vector(1, 0))],
      [position("pos-01", "pricing", vector(0, 1))],
      { cutoff: 0.6 },
    );
    expect(result.assignments[0].proposed).toBe(true);
    expect(result.assignments[0].position_id).toBe("proposed-take-a");
  });

  it("never puts a subject nobody has a position on under an unrelated one", () => {
    const result = groupTakes(
      [take("take-a", "hiring", "2026-10-01", "Hire for attitude.", vector(1, 0))],
      [position("pos-01", "pricing", vector(1, 0.001))],
      { cutoff: 0.5 },
    );
    expect(result.assignments[0].proposed).toBe(true);
    expect(result.assignments[0].position_id).not.toBe("pos-01");
  });

  it("gives the same groups for the same takes, whatever order they arrive in", () => {
    const takes = [
      take("take-a", "pricing", "2026-10-01", "The invoice follows the result.", vector(1, 0)),
      take("take-b", "pricing", "2026-10-02", "Hours are our problem.", vector(0.98, 0.2)),
      take("take-c", "hiring", "2026-10-03", "Attitude first.", vector(0, 1)),
    ];
    const forwards = groupTakes(takes, []);
    const backwards = groupTakes([...takes].reverse(), []);
    const groups = (result: typeof forwards) =>
      result.assignments
        .map((assignment) => `${assignment.take_id}:${assignment.position_id}`)
        .sort();
    expect(groups(backwards)).toEqual(groups(forwards));
  });

  it("keeps two positions Leon has marked current apart", () => {
    const result = groupTakes(
      [
        take("take-a", "pricing", "2026-10-01", "Charge by the hour.", vector(1, 0)),
        take("take-b", "pricing", "2026-10-02", "Bill the outcome.", vector(0.97, 0.24)),
      ],
      [position("pos-01", "pricing", vector(1, 0), "current"), position("pos-02", "pricing", vector(0.97, 0.1), "current")],
      { cutoff: 0.5 },
    );
    const groups = new Set(result.assignments.map((assignment) => assignment.position_id));
    expect(groups.size).toBe(2);
    expect(result.assignments.every((assignment) => !assignment.proposed)).toBe(true);
  });
});

describe("the review list", () => {
  it("flags a pair that pulls in opposite directions, newest first", () => {
    const result = groupTakes(
      [
        take("take-a", "pricing", "2026-01-05", "Charge by the hour. Everyone understands an hourly rate.", vector(1, 0)),
        take("take-b", "pricing", "2026-11-05", "The invoice should follow the result, not the clock.", vector(0.98, 0.05)),
      ],
      [],
      { cutoff: 0.5 },
    );
    expect(result.reviewList).toHaveLength(1);
    expect(result.reviewList[0].newest).toBe("take-b");
    expect(result.reviewList[0].oldest).toBe("take-a");
    expect(result.reviewList[0].reason).toMatch(/says no where the other says yes|opposite words/);
  });

  it("says nothing about two takes that agree", () => {
    const result = groupTakes(
      [
        take("take-a", "pricing", "2026-01-05", "Charge for the result, not the clock.", vector(1, 0)),
        take("take-b", "pricing", "2026-11-05", "The outcome is what we bill for, never the hours.", vector(0.98, 0.05)),
      ],
      [],
      { cutoff: 0.5 },
    );
    expect(result.reviewList).toEqual([]);
  });

  it("holds no more pairs than the cap, however many look wrong", () => {
    const takes = [
      take("take-1", "pricing", "2026-01-01", "Keep the hourly rate; everyone understands it.", vector(1, 0)),
      take("take-2", "pricing", "2026-02-01", "Never charge by the hour; bill the result.", vector(1, 0.02)),
      take("take-3", "pricing", "2026-03-01", "Always bill the outcome, never the clock.", vector(1, 0.03)),
      take("take-4", "pricing", "2026-04-01", "We keep the hour and everyone understands it.", vector(1, 0.04)),
    ];
    const result = groupTakes(takes, [], { cutoff: 0.5, maxReviewPairs: 2 });
    expect(result.reviewList).toHaveLength(2);
    expect(MAX_REVIEW_PAIRS).toBe(30);
  });
});

describe("a proposed position", () => {
  it("is always proposed, with its first take's words and date", () => {
    const first = take("take-a", "pricing", "2026-10-01", "Charge for the result.", vector(1, 0));
    const made = proposedPosition("pos-new", first, "market");
    expect(made).toMatchObject({
      id: "pos-new",
      status: "proposed",
      topic: "pricing",
      view: first.words,
      first_held: first.date,
      last_said: first.date,
      pillar: "market",
    });
  });
});

// The sample set with the vectors made by scripts/opinions/embed-fixtures.ts.
describe("the sample set", () => {
  const fixtures = new URL("./fixtures/", import.meta.url);
  const takes = JSON.parse(readFileSync(new URL("takes.json", fixtures), "utf8")) as TakeBankEntry[];
  const key = JSON.parse(readFileSync(new URL("key.json", fixtures), "utf8")) as {
    positions: Array<{ id: string; takes: string[] }>;
    contradictingPairs: Array<{ earlier: string; later: string }>;
  };
  const vectors = JSON.parse(readFileSync(new URL("vectors.json", fixtures), "utf8")) as {
    takes: Record<string, number[]>;
  };

  const groupTakes2 = takes.map((entry) => ({
    id: entry.id,
    words: entry.words,
    topic: entry.topic,
    date: entry.date,
    vector: vectors.takes[entry.id],
  }));
  const result = groupTakes(groupTakes2, []);
  const keyOf = new Map<string, string>();
  for (const position of key.positions) for (const id of position.takes) keyOf.set(id, position.id);

  it("groups the takes into their positions, measured pairwise", () => {
    const cluster = new Map(result.assignments.map((assignment) => [assignment.take_id, assignment.position_id]));
    let together = 0;
    let apart = 0;
    let wrong = 0;
    const ids = groupTakes2.map((entry) => entry.id);
    for (let i = 0; i < ids.length; i += 1)
      for (let j = i + 1; j < ids.length; j += 1) {
        const sameCluster = cluster.get(ids[i]) === cluster.get(ids[j]);
        const samePosition = keyOf.get(ids[i]) !== undefined && keyOf.get(ids[i]) === keyOf.get(ids[j]);
        if (samePosition && sameCluster) together += 1;
        else if (samePosition && !sameCluster) apart += 1;
        else if (!samePosition && sameCluster) wrong += 1;
      }
    const precision = together / (together + wrong || 1);
    const recall = together / (together + apart || 1);
    expect(wrong).toBe(0);
    expect((2 * precision * recall) / (precision + recall)).toBeGreaterThan(0.95);
  });

  it("keeps the review list inside its cap and finds at least half the changed minds", () => {
    expect(result.reviewList.length).toBeLessThanOrEqual(MAX_REVIEW_PAIRS);
    const listed = new Set(result.reviewList.map((pair) => [pair.newest, pair.oldest].sort().join("|")));
    const found = key.contradictingPairs.filter((pair) => listed.has([pair.earlier, pair.later].sort().join("|")));
    expect(found.length).toBeGreaterThanOrEqual(key.contradictingPairs.length / 2);
  });
});
