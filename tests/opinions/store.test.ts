import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createOpinionStore } from "../../lib/opinions/store.ts";
import type { OpinionPosition, OpinionStore } from "../../lib/opinions/types.ts";
import type { TakeBankEntry } from "../../lib/schemas/types.ts";

// A store on a throwaway file each time, so nothing is left behind and one test
// cannot see another's rows.
const folders: string[] = [];
const stores: OpinionStore[] = [];

function freshStore(): OpinionStore {
  const folder = mkdtempSync(join(tmpdir(), "opinions-store-"));
  folders.push(folder);
  const store = createOpinionStore(`file:${join(folder, "opinions.db").replace(/[\\]/g, "/")}`);
  stores.push(store);
  return store;
}

afterEach(() => {
  for (const store of stores.splice(0)) store.close();
  for (const folder of folders.splice(0)) {
    try {
      rmSync(folder, { recursive: true, force: true });
    } catch {
      // Windows can hold the SQLite file a moment longer than close(); the folder is in the OS temp dir.
    }
  }
});

const sampleTakes = JSON.parse(
  readFileSync(new URL("./fixtures/takes.json", import.meta.url), "utf8"),
) as TakeBankEntry[];

function sampleTake(id = "take-s001"): TakeBankEntry {
  return structuredClone(sampleTakes.find((take) => take.id === id)!);
}

function samplePosition(overrides: Partial<OpinionPosition> = {}): OpinionPosition {
  return {
    id: "pos-01",
    pillar: "market",
    topic: "software cost",
    view: "Software earns its place only when it gives measurable hours back.",
    status: "proposed",
    first_held: "2026-07-14",
    last_said: "2026-11-19",
    ...overrides,
  };
}

describe("a fresh file", () => {
  it("sets itself up on first use", async () => {
    const store = freshStore();
    await store.init();
    expect(await store.countTakes()).toBe(0);
    expect(await store.allPositions()).toEqual([]);
    await store.saveTake(sampleTake());
    expect(await store.countTakes()).toBe(1);
  });
});

describe("takes", () => {
  it("holds one row when the same take is saved twice", async () => {
    const store = freshStore();
    await store.saveTake(sampleTake());
    await store.saveTake(sampleTake());
    expect(await store.countTakes()).toBe(1);
    expect(await store.allTakes()).toHaveLength(1);
  });

  it("keeps the TakeBankEntry fields as they are", async () => {
    const store = freshStore();
    const take = sampleTake("take-s002");
    await store.saveTake(take);
    expect(await store.getTake(take.id)).toEqual(take);
  });

  it("keeps fields the store does not know about", async () => {
    const store = freshStore();
    const take = JSON.parse(
      JSON.stringify({
        ...sampleTake(),
        client_ref: "sample-only",
        tags: ["pricing", "tools"],
        confidence: { level: 3, why: "said twice" },
      }),
    ) as TakeBankEntry;
    await store.saveTake(take);
    const back = (await store.getTake(take.id)) as TakeBankEntry & Record<string, unknown>;
    expect(back.client_ref).toBe("sample-only");
    expect(back.tags).toEqual(["pricing", "tools"]);
    expect(back.confidence).toEqual({ level: 3, why: "said twice" });
    expect(back.words).toBe(take.words);
  });

  it("returns null for an id it has never seen", async () => {
    const store = freshStore();
    expect(await store.getTake("take-s999")).toBeNull();
  });
});

describe("positions", () => {
  it("starts a new position as proposed even when it is written as current", async () => {
    const store = freshStore();
    await expect(store.savePosition(samplePosition({ status: "current" }))).rejects.toThrow(
      /must start proposed/,
    );
    expect(await store.getPosition("pos-01")).toBeNull();
  });

  it("lets Leon's own status be stored once the position exists", async () => {
    const store = freshStore();
    await store.savePosition(samplePosition());
    await store.savePosition(samplePosition({ status: "current" }));
    expect((await store.getPosition("pos-01"))?.status).toBe("current");
    expect(await store.allPositions()).toHaveLength(1);
  });

  it("refuses an unknown pillar or an empty view", async () => {
    const store = freshStore();
    await expect(
      store.savePosition(samplePosition({ pillar: "weather" as never })),
    ).rejects.toThrow(/unknown pillar/);
    await expect(store.savePosition(samplePosition({ view: "  " }))).rejects.toThrow(/needs a view/);
  });
});

describe("links between a take and a position", () => {
  it("keeps one link per pair and reads them closest first", async () => {
    const store = freshStore();
    await store.savePosition(samplePosition());
    await store.saveTake(sampleTake("take-s001"));
    await store.saveTake(sampleTake("take-s002"));
    await store.linkTake("pos-01", "take-s001", 0.91);
    await store.linkTake("pos-01", "take-s002", 0.72);
    await store.linkTake("pos-01", "take-s001", 0.95);
    const links = await store.takesForPosition("pos-01");
    expect(links).toHaveLength(2);
    expect(links[0]).toEqual({ position_id: "pos-01", take_id: "take-s001", closeness: 0.95 });
    expect(links[1].take_id).toBe("take-s002");
    expect(await store.takesForPosition("pos-404")).toEqual([]);
  });

  it("refuses a closeness outside 0 to 1", async () => {
    const store = freshStore();
    await expect(store.linkTake("pos-01", "take-s001", 1.4)).rejects.toThrow(/between 0 and 1/);
  });
});

describe("vectors", () => {
  it("keeps the model name and size beside the numbers", async () => {
    const store = freshStore();
    await store.saveVector({ target: "take", target_id: "take-s001", model: "fake", size: 3, vector: [0.1, 0.2, 0.3] });
    await store.saveVector({ target: "take", target_id: "take-s001", model: "fake", size: 3, vector: [0.4, 0.5, 0.6] });
    await store.saveVector({ target: "position", target_id: "pos-01", model: "fake", size: 3, vector: [1, 0, 0] });
    expect(await store.countVectors("take")).toBe(1);
    expect(await store.countVectors("position")).toBe(1);
    const vector = await store.getVector("take", "take-s001", "fake");
    expect(vector).toEqual({ target: "take", target_id: "take-s001", model: "fake", size: 3, vector: [0.4, 0.5, 0.6] });
  });

  it("refuses a vector whose size does not match its numbers", async () => {
    const store = freshStore();
    await expect(
      store.saveVector({ target: "take", target_id: "take-s001", model: "fake", size: 4, vector: [0.1, 0.2] }),
    ).rejects.toThrow(/holds 2/);
  });
});

describe("addresses", () => {
  it("keeps two files apart", async () => {
    const first = freshStore();
    const second = freshStore();
    await first.saveTake(sampleTake());
    expect(await first.countTakes()).toBe(1);
    expect(await second.countTakes()).toBe(0);
  });
});
