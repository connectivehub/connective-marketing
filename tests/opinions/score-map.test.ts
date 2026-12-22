import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { LOCAL_MODEL } from "../../lib/opinions/embed/local.ts";
import { buildOpinionMap, renderOpinionMap } from "../../lib/opinions/map.ts";
import { CHANGED_MINDS_WEIGHT, GROUPING_WEIGHT, SEARCH_WEIGHT, checkFinishLine, scoreOpinions, type SampleSet } from "../../lib/opinions/score.ts";
import { createOpinionStore } from "../../lib/opinions/store.ts";
import type { OpinionPosition, OpinionStore } from "../../lib/opinions/types.ts";
import type { TakeBankEntry } from "../../lib/schemas/types.ts";

const fixtures = new URL("./fixtures/", import.meta.url);
const read = <T>(name: string): T => JSON.parse(readFileSync(new URL(name, fixtures), "utf8")) as T;

const sample: SampleSet = {
  takes: read<TakeBankEntry[]>("takes.json"),
  key: read("key.json"),
  questions: read("questions.json"),
  split: read("split.json"),
  vectors: read("vectors.json"),
};

describe("the score", () => {
  it("meets the finish line in the handoff doc", () => {
    const all = scoreOpinions(sample, "all");
    const main = scoreOpinions(sample, "main");
    const holdout = scoreOpinions(sample, "holdout");
    const finish = checkFinishLine(all, main, holdout);
    expect(finish.lines.map((line) => `${line.check}: ${line.passed}`)).toEqual(
      finish.lines.map((line) => `${line.check}: true`),
    );
    expect(finish.passed).toBe(true);
    expect(all.score).toBeGreaterThanOrEqual(80);
    expect(all.margin).toBeGreaterThanOrEqual(15);
  });

  it("gives the same number twice", () => {
    expect(scoreOpinions(sample, "all")).toEqual(scoreOpinions(sample, "all"));
  });

  it("keeps every part inside its weight", () => {
    const all = scoreOpinions(sample, "all");
    expect(all.parts.search).toBeLessThanOrEqual(SEARCH_WEIGHT);
    expect(all.parts.grouping).toBeLessThanOrEqual(GROUPING_WEIGHT);
    expect(all.parts.changedMinds).toBeLessThanOrEqual(CHANGED_MINDS_WEIGHT);
    expect(all.parts.search + all.parts.grouping + all.parts.changedMinds).toBeCloseTo(all.score, 1);
  });

  it("beats plain word overlap by a wide margin", () => {
    const all = scoreOpinions(sample, "all");
    expect(all.baseline).toBeLessThan(all.score);
    expect(all.baselineParts.grouping).toBe(0);
  });
});

describe("the map", () => {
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

  async function seededStore(): Promise<OpinionStore> {
    const folder = mkdtempSync(join(tmpdir(), "opinions-map-"));
    folders.push(folder);
    const store = createOpinionStore(`file:${join(folder, "opinions.db").replace(/[\\]/g, "/")}`);
    stores.push(store);
    const takes = sample.takes;
    const byId = new Map(takes.map((take) => [take.id, take]));
    for (const take of takes) await store.saveTake(take);
    for (const position of sample.key.positions) {
      const dates = position.takes.map((id) => byId.get(id)!.date).sort();
      const record: OpinionPosition = {
        id: position.id,
        pillar: position.pillar,
        topic: position.topic,
        view: position.view,
        status: "proposed",
        first_held: dates[0],
        last_said: dates[dates.length - 1],
      };
      await store.savePosition(record);
      for (const id of position.takes) await store.linkTake(position.id, id, 0.9);
    }
    for (const take of takes) {
      await store.saveVector({
        target: "take",
        target_id: take.id,
        model: LOCAL_MODEL,
        size: sample.vectors.size,
        vector: sample.vectors.takes[take.id],
      });
    }
    return store;
  }

  it("lists pillar, then position, then the quotes, and asks Leon about what may disagree", async () => {
    const store = await seededStore();
    const map = await buildOpinionMap(store, LOCAL_MODEL);
    const page = renderOpinionMap(map);

    expect(page.startsWith("# Leon's opinion map")).toBe(true);
    expect(page).toContain("## Market");
    expect(page).toContain("## Organisation");
    expect(page).toContain("## Needs Leon");
    for (const position of sample.key.positions.slice(0, 5)) {
      expect(page).toContain(`### ${position.view}`);
    }
    const firstTake = sample.takes[0];
    expect(page).toContain(`> ${firstTake.words}`);
    expect(page).toContain(`\`${firstTake.date}\``);
    expect(page).toContain(firstTake.source_ref);
    expect(map.needsLeon.length).toBeGreaterThan(0);
    expect(map.needsLeon[0].reason.length).toBeGreaterThan(0);
    expect(page).toContain("Only Leon decides");
  }, 60000);

  it("still writes a page when there are no positions yet", async () => {
    const folder = mkdtempSync(join(tmpdir(), "opinions-empty-"));
    folders.push(folder);
    const store = createOpinionStore(`file:${join(folder, "opinions.db").replace(/[\\]/g, "/")}`);
    stores.push(store);
    const map = await buildOpinionMap(store, LOCAL_MODEL);
    const page = renderOpinionMap(map);
    expect(page).toContain("# Leon's opinion map");
    expect(page).toContain("Nothing looks like a changed mind right now.");
  });
});
