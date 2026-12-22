import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { exportOpinions, writeOpinionExport } from "../../lib/opinions/export.ts";
import { importOpinionExport, importTakes } from "../../lib/opinions/import.ts";
import { createOpinionStore } from "../../lib/opinions/store.ts";
import type { OpinionPosition, OpinionStore } from "../../lib/opinions/types.ts";
import type { TakeBankEntry } from "../../lib/schemas/types.ts";

const folders: string[] = [];
const stores: OpinionStore[] = [];

function scratchFolder(): string {
  const folder = mkdtempSync(join(tmpdir(), "opinions-import-"));
  folders.push(folder);
  return folder;
}

function freshStore(): OpinionStore {
  const store = createOpinionStore(`file:${join(scratchFolder(), "opinions.db").replace(/[\\]/g, "/")}`);
  stores.push(store);
  return store;
}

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

const sampleTakes = JSON.parse(
  readFileSync(new URL("./fixtures/takes.json", import.meta.url), "utf8"),
) as TakeBankEntry[];

function takesFile(): Array<Record<string, unknown>> {
  return JSON.parse(JSON.stringify(sampleTakes.slice(0, 3)));
}

const BLOCKED_CLIENT = "Orchard Lane Dental";

describe("importing a good file", () => {
  it("puts every take in and changes nothing on a second run", async () => {
    const store = freshStore();
    const first = await importTakes(takesFile(), store);
    expect(first.imported).toHaveLength(3);
    expect(first.refused).toEqual([]);
    expect(await store.countTakes()).toBe(3);

    const second = await importTakes(takesFile(), store);
    expect(second.imported).toEqual([]);
    expect(second.unchanged).toBe(3);
    expect(await store.countTakes()).toBe(3);
  });

  it("keeps the optional pillar and tool on the take", async () => {
    const store = freshStore();
    const file = takesFile();
    file[0].pillar = "market";
    file[0].tool = "Notion";
    await importTakes(file, store);
    const stored = (await store.getTake(String(file[0].id))) as TakeBankEntry & Record<string, unknown>;
    expect(stored.pillar).toBe("market");
    expect(stored.tool).toBe("Notion");
  });
});

describe("importing a mixed file", () => {
  it("refuses the bad entries one by one and keeps the good ones", async () => {
    const store = freshStore();
    const file = takesFile();
    file.push({ id: "take-x1", words: "" }, { words: "no id here" } as never);
    const result = await importTakes(file, store);
    expect(result.imported).toHaveLength(3);
    expect(result.refused).toHaveLength(2);
    expect(result.refused[0].id).toBe("take-x1");
    expect(result.refused[0].reason).toMatch(/no words/);
    expect(result.refused[1].id).toBeNull();
    expect(result.refused[1].reason).toMatch(/has no id/);
    expect(await store.countTakes()).toBe(3);
  });

  it("refuses an entry whose heat or source type is wrong", async () => {
    const store = freshStore();
    const file = takesFile();
    file[1].heat = 11;
    file[2].source_type = "rumour";
    const result = await importTakes(file, store);
    expect(result.imported).toHaveLength(1);
    expect(result.refused.map((entry) => entry.reason)).toEqual([
      expect.stringMatching(/heat must be a whole number/),
      expect.stringMatching(/source_type must be one of/),
    ]);
  });
});

describe("a client on the blocklist", () => {
  it("refuses the take, names its id and never names the client", async () => {
    const store = freshStore();
    const file = takesFile();
    file[0].words = `I told ${BLOCKED_CLIENT} the same thing last week.`;
    const result = await importTakes(file, store, { blocklist: [BLOCKED_CLIENT] });
    expect(result.imported).toHaveLength(2);
    expect(result.refused).toHaveLength(1);
    const [refusal] = result.refused;
    expect(refusal.id).toBe(file[0].id);
    expect(refusal.reason).toContain(String(file[0].id));
    expect(JSON.stringify(result)).not.toContain(BLOCKED_CLIENT);
  });
});

describe("leaving the database", () => {
  it("exports takes, positions and links, and imports them into an empty file with nothing lost", async () => {
    const store = freshStore();
    await importTakes(takesFile(), store);
    const position: OpinionPosition = {
      id: "pos-01",
      pillar: "market",
      topic: "software cost",
      tool: "Notion",
      view: "Software earns its place only when it gives measurable hours back.",
      status: "proposed",
      first_held: "2026-07-14",
      last_said: "2026-11-19",
    };
    await store.savePosition(position);
    await store.savePosition({ ...position, status: "current", owner_version: "It has to give me hours back." });
    await store.linkTake("pos-01", String(takesFile()[0].id), 0.94);
    await store.linkTake("pos-01", String(takesFile()[1].id), 0.71);

    const exported = await exportOpinions(store);
    const folder = scratchFolder();
    const written = writeOpinionExport(exported, folder);
    expect(written).toHaveLength(3);
    expect(JSON.parse(readFileSync(join(folder, "positions.json"), "utf8"))[0].status).toBe("current");

    const empty = freshStore();
    const result = await importOpinionExport(
      {
        takes: JSON.parse(readFileSync(join(folder, "takes.json"), "utf8")),
        positions: JSON.parse(readFileSync(join(folder, "positions.json"), "utf8")),
        links: JSON.parse(readFileSync(join(folder, "links.json"), "utf8")),
      },
      empty,
    );

    expect(result.takes.refused).toEqual([]);
    expect(result.positions.refused).toEqual([]);
    expect(await exportOpinions(empty)).toEqual(exported);
  });

  it("writes files any other tool can read, without vectors", async () => {
    const store = freshStore();
    await importTakes(takesFile(), store);
    const folder = scratchFolder();
    writeOpinionExport(await exportOpinions(store), folder);
    const takes = JSON.parse(readFileSync(join(folder, "takes.json"), "utf8"));
    expect(Array.isArray(takes)).toBe(true);
    expect(takes[0].words).toBe(takesFile()[0].words);
    expect(() => readFileSync(join(folder, "vectors.json"), "utf8")).toThrow();
  });

  it("creates the folder when it is not there yet", async () => {
    const store = freshStore();
    const folder = join(scratchFolder(), "nested", "export");
    const written = writeOpinionExport(await exportOpinions(store), folder);
    expect(written).toHaveLength(3);
    expect(JSON.parse(readFileSync(written[2], "utf8"))).toEqual([]);
  });

  it("puts a take file through the store by hand as well", async () => {
    const store = freshStore();
    const file = scratchFolder();
    writeFileSync(join(file, "takes.json"), JSON.stringify(takesFile()));
    const result = await importTakes(JSON.parse(readFileSync(join(file, "takes.json"), "utf8")), store);
    expect(result.imported).toHaveLength(3);
  });
});
