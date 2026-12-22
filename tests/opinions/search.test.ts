import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { LOCAL_MODEL } from "../../lib/opinions/embed/local.ts";
import { importTakes } from "../../lib/opinions/import.ts";
import {
  centreOf,
  loadSearchCandidates,
  matchesFilter,
  rankPositions,
  type RankablePosition,
  type SearchFilter,
} from "../../lib/opinions/search.ts";
import { createOpinionStore } from "../../lib/opinions/store.ts";
import type { OpinionPosition, OpinionStore } from "../../lib/opinions/types.ts";
import type { TakeBankEntry } from "../../lib/schemas/types.ts";

const fixtures = new URL("./fixtures/", import.meta.url);
const read = <T>(name: string): T => JSON.parse(readFileSync(new URL(name, fixtures), "utf8")) as T;

const takes = read<TakeBankEntry[]>("takes.json");
const key = read<{ positions: Array<{ id: string; pillar: OpinionPosition["pillar"]; topic: string; view: string; takes: string[] }> }>(
  "key.json",
);
const questions = read<Array<{ id: string; position: string; words: string }>>("questions.json");
const vectors = read<{ model: string; size: number; takes: Record<string, number[]>; questions: Record<string, number[]> }>(
  "vectors.json",
);

const takeById = new Map(takes.map((take) => [take.id, take]));

function fixturePosition(position: (typeof key.positions)[number]): OpinionPosition {
  const dates = position.takes.map((id) => takeById.get(id)!.date).sort();
  return {
    id: position.id,
    pillar: position.pillar,
    topic: position.topic,
    view: position.view,
    status: "current",
    first_held: dates[0],
    last_said: dates[dates.length - 1],
  };
}

const candidates: RankablePosition[] = key.positions.map((position) => ({
  position: fixturePosition(position),
  vector: centreOf(position.takes.map((id) => vectors.takes[id]), vectors.size),
  takes: position.takes.map((id) => {
    const take = takeById.get(id)!;
    return { id: take.id, words: take.words, date: take.date, source_ref: take.source_ref };
  }),
}));

describe("finding the position behind a question", () => {
  it("puts the right position in the top three for most of the sample questions", () => {
    let hit = 0;
    for (const question of questions) {
      const ranked = rankPositions(question.words, vectors.questions[question.id], candidates, { limit: 3 });
      if (ranked.some((entry) => entry.position.id === question.position)) hit += 1;
    }
    expect(hit / questions.length).toBeGreaterThanOrEqual(0.8);
  });

  it("returns the takes behind the position, each with its date and source", () => {
    const question = questions[0];
    const [first] = rankPositions(question.words, vectors.questions[question.id], candidates, { limit: 1 });
    expect(first.takes.length).toBeGreaterThan(0);
    for (const take of first.takes) {
      expect(take.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(take.source_ref).toMatch(/^sample-/);
      for (let index = 1; index < first.takes.length; index += 1) {
        expect(first.takes[index - 1].date <= first.takes[index].date).toBe(true);
      }
    }
  });

  it("gives the same ranking twice, and settles a tie by position id", () => {
    const question = questions[3];
    const once = rankPositions(question.words, vectors.questions[question.id], candidates);
    const twice = rankPositions(question.words, vectors.questions[question.id], candidates);
    expect(twice).toEqual(once);
    const tied = rankPositions("x", [1, 0], [
      { position: { ...mandatory("pos-b"), view: "same" }, vector: [1, 0], takes: [] },
      { position: { ...mandatory("pos-a"), view: "same" }, vector: [1, 0], takes: [] },
    ]);
    expect(tied.map((entry) => entry.position.id)).toEqual(["pos-a", "pos-b"]);
  });
});

function mandatory(id: string): OpinionPosition {
  return {
    id,
    pillar: "",
    topic: "pricing",
    view: "same",
    status: "current",
    first_held: "2026-01-01",
    last_said: "2026-12-31",
  };
}

describe("filters come first", () => {
  const position = fixturePosition(key.positions[4]);

  it("matches the pillar, topic, tool, status and the dates said", () => {
    expect(matchesFilter(position, { pillar: position.pillar })).toBe(true);
    expect(matchesFilter(position, { pillar: "organisation" })).toBe(false);
    expect(matchesFilter(position, { topic: position.topic.toUpperCase() })).toBe(true);
    expect(matchesFilter(position, { topic: "hiring" })).toBe(false);
    expect(matchesFilter({ ...position, tool: "Notion" }, { tool: "notion" })).toBe(true);
    expect(matchesFilter(position, { tool: "Notion" })).toBe(false);
    expect(matchesFilter(position, { status: "current" })).toBe(true);
    expect(matchesFilter(position, { status: "proposed" })).toBe(false);
    expect(matchesFilter(position, { from: "2026-01-01" })).toBe(true);
    expect(matchesFilter(position, { from: "2027-01-01" })).toBe(false);
    expect(matchesFilter(position, { to: "2026-01-01" })).toBe(false);
  });

  it("never ranks a position the filter excludes, however well it fits", () => {
    const question = questions[0];
    const hit = rankPositions(question.words, vectors.questions[question.id], candidates, {
      filter: { pillar: "shop" },
    });
    expect(hit.every((entry) => entry.position.pillar === "shop")).toBe(true);
  });
});

describe("the words themselves still count", () => {
  it("puts a position naming the exact tool first even when meaning ties", () => {
    const base = mandatory("pos-01");
    const hit = rankPositions("what did he say about Notion", [1, 0], [
      {
        position: { ...base, id: "pos-other", view: "Software should pay for itself." },
        vector: [1, 0],
        takes: [{ id: "take-1", words: "Software should pay for itself.", date: "2026-05-01", source_ref: "sample-call-01" }],
      },
      {
        position: { ...base, id: "pos-notion", view: "Notion earns its place in the month.", tool: "Notion" },
        vector: [1, 0],
        takes: [{ id: "take-2", words: "Notion earns its place in the month.", date: "2026-05-01", source_ref: "sample-call-02" }],
      },
    ]);
    expect(hit[0].position.id).toBe("pos-notion");
    expect(hit[0].score).toBeGreaterThan(hit[1].score);
  });
});

describe("reading the store", () => {
  const folders: string[] = [];
  const stores: OpinionStore[] = [];
  afterEach(() => {
    for (const store of stores.splice(0)) store.close();
    for (const folder of folders.splice(0)) {
      try {
        rmSync(folder, { recursive: true, force: true });
      } catch {
        // Windows can hold the SQLite file a moment longer than close().
      }
    }
  });

  it("builds each position's vector from the takes behind it, with no model at all", async () => {
    const folder = mkdtempSync(join(tmpdir(), "opinions-search-"));
    folders.push(folder);
    const store = createOpinionStore(`file:${join(folder, "opinions.db").replace(/[\\]/g, "/")}`);
    stores.push(store);

    await importTakes(takes, store);
    for (const position of key.positions) {
      await store.savePosition({ ...fixturePosition(position), status: "proposed" });
      for (const id of position.takes) await store.linkTake(position.id, id, 0.9);
    }
    for (const take of takes) {
      await store.saveVector({ target: "take", target_id: take.id, model: LOCAL_MODEL, size: vectors.size, vector: vectors.takes[take.id] });
    }

    const loaded = await loadSearchCandidates(store, LOCAL_MODEL);
    expect(loaded.candidates).toHaveLength(key.positions.length);
    expect(loaded.size).toBe(vectors.size);
    const question = questions[1];
    const ranked = rankPositions(question.words, vectors.questions[question.id], loaded.candidates, { limit: 3 });
    expect(ranked.some((entry) => entry.position.id === question.position)).toBe(true);
  }, 60000);
});

describe("a filter the caller passes whole", () => {
  it("accepts an empty filter and keeps every position", () => {
    const filter: SearchFilter = {};
    expect(candidates.every((candidate) => matchesFilter(candidate.position, filter))).toBe(true);
  });
});
