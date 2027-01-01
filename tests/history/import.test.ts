import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { HistoryImportError, importHistoryCsv, importHistoryJson } from "../../lib/history/import.ts";
import { InMemoryHistoryStore } from "../../lib/history/store.ts";
import type { HistoryPost } from "../../lib/schemas/types.ts";

// Invented posts only. Expected values are typed by hand from the fixtures and
// from SPEC.md's HistoryPost schema, never read back from the importer.
const csvFixture = readFileSync(new URL("./fixtures/history-posts.csv", import.meta.url), "utf8");
const jsonFixture = readFileSync(new URL("./fixtures/history-posts.json", import.meta.url), "utf8");

const EXPECTED_POSTS: HistoryPost[] = [
  {
    id: "history-post-001",
    identity: "leon",
    platform: "linkedin",
    posted_at: "2026-09-14T01:05:00.000Z",
    url: "https://www.linkedin.com/posts/history-placeholder-hiring-001",
    text: "Most hiring rounds fail before the first interview. You write the job ad for a person who does not exist, then reject everyone who is available.",
    summary: "Hiring rounds fail before the first interview.",
    topic: "hiring",
    metrics: { impressions: 1840, likes: 52 },
    source: "import",
  },
  {
    id: "history-post-002",
    identity: "connective_labs",
    platform: "x",
    posted_at: "2026-09-02T09:30:00.000Z",
    url: "https://x.com/history_placeholder/status/1820000000000000001",
    text: 'Everyone quotes runway in months. Nobody quotes it in decisions.\n\nA founder with 9 months left and one clear "no" beats a founder with 18 months and five maybes.',
    summary: "Runway is measured in months, not decisions.",
    topic: "runway",
    source: "import",
  },
  {
    id: "history-post-003",
    identity: "leon",
    platform: "substack",
    posted_at: "2026-08-21T23:10:00.000Z",
    url: "https://history-placeholder.substack.com/p/pricing-is-a-message",
    text: "Pricing is a message, not a spreadsheet. If the number needs a footnote, the offer is doing too much of the work.",
    summary: "Pricing is a message, not a spreadsheet.",
    topic: "pricing",
    take_id: "take-placeholder-pricing-01",
    source: "import",
  },
];

const CSV_HEADER = "id,identity,platform,posted_at,url,text,summary,topic";

function csvOf(...rows: string[]): string {
  return [CSV_HEADER, ...rows].join("\n");
}

describe("T18 history import: CSV and JSON become HistoryPost records", () => {
  it("T18: each CSV row becomes one HistoryPost with source import", () => {
    const store = new InMemoryHistoryStore();
    const result = importHistoryCsv(csvFixture, store);

    expect(result.imported).toEqual(EXPECTED_POSTS);
    expect(result.skipped).toBe(0);
    expect(store.all()).toEqual(EXPECTED_POSTS);
  });

  it("T18: the JSON export of the same posts becomes the same records", () => {
    const store = new InMemoryHistoryStore();
    const result = importHistoryJson(jsonFixture, store);

    expect(result.imported).toEqual(EXPECTED_POSTS);
    expect(store.all()).toEqual(EXPECTED_POSTS);
  });

  it("T18: a quoted CSV field keeps its commas, doubled quotes and line break", () => {
    const store = new InMemoryHistoryStore();
    importHistoryCsv(csvFixture, store);
    const [, runwayPost] = store.all();

    expect(runwayPost?.text).toBe(
      'Everyone quotes runway in months. Nobody quotes it in decisions.\n\nA founder with 9 months left and one clear "no" beats a founder with 18 months and five maybes.',
    );
    expect(runwayPost?.summary).toBe("Runway is measured in months, not decisions.");
  });
});

describe("SPEC.md error handling: jobs are idempotent, a rerun never duplicates", () => {
  it("T18: importing the same CSV file again adds nothing", () => {
    const store = new InMemoryHistoryStore();
    importHistoryCsv(csvFixture, store);

    const second = importHistoryCsv(csvFixture, store);

    expect(second.imported).toEqual([]);
    expect(second.skipped).toBe(3);
    expect(store.all()).toEqual(EXPECTED_POSTS);
  });

  it("T18: the same post arriving as JSON after the CSV adds nothing", () => {
    const store = new InMemoryHistoryStore();
    importHistoryCsv(csvFixture, store);

    const second = importHistoryJson(jsonFixture, store);

    expect(second.imported).toEqual([]);
    expect(second.skipped).toBe(3);
    expect(store.all()).toEqual(EXPECTED_POSTS);
  });

  it("T18: a link differing only by a trailing slash or fragment is the same post", () => {
    const store = new InMemoryHistoryStore();
    importHistoryCsv(
      csvOf(
        "url-key-1,leon,linkedin,2026-09-14T01:05:00.000Z,https://example.test/posts/one,Fine post for the first row.,Fine summary,one",
      ),
      store,
    );
    const again = {
      id: "url-key-2",
      identity: "leon",
      platform: "linkedin",
      posted_at: "2026-09-14T01:05:00.000Z",
      url: "https://example.test/posts/one/#comments",
      text: "Fine post for the first row.",
      summary: "Fine summary",
      topic: "one",
    };

    const second = importHistoryJson(JSON.stringify([again]), store);

    expect(second).toEqual({ imported: [], skipped: 1 });
    expect(store.all()).toHaveLength(1);
  });

  it("T18: a post without an export id is skipped when the same URL comes back", () => {
    const store = new InMemoryHistoryStore();
    const rows = [
      ",leon,linkedin,2026-09-14T01:05:00.000Z,https://example.test/posts/one,Fine post for the first row.,Fine summary,one",
      ",connective_labs,x,2026-09-02T09:30:00.000Z,https://example.test/posts/two,Second post body,Second summary,two",
    ];
    const body = [CSV_HEADER, ...rows].join("\n");

    const first = importHistoryCsv(body, store);
    const second = importHistoryCsv(body, store);

    expect(first.imported).toHaveLength(2);
    expect(first.imported[1]?.id).toMatch(/^history-[0-9a-f]{12}$/);
    expect(second.imported).toEqual([]);
    expect(second.skipped).toBe(2);
  });
});

describe("SPEC.md error handling: a bad row fails loudly and imports nothing", () => {
  it("T18: an unknown platform names the row and leaves the store empty", () => {
    const store = new InMemoryHistoryStore();
    const body = csvOf(
      "bad-1,leon,linkedin,2026-09-14T01:05:00.000Z,https://example.test/posts/one,Fine post for the first row.,Fine summary,one",
      "bad-2,leon,linkedin-beta,2026-09-15T01:05:00.000Z,https://example.test/posts/two,Second post body,Second summary,two",
    );

    let thrown: unknown;
    try {
      importHistoryCsv(body, store);
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(HistoryImportError);
    expect((thrown as HistoryImportError).row).toBe(3);
    expect((thrown as HistoryImportError).message).toBe(
      'history import failed at row 3: platform "linkedin-beta" is not one of linkedin, x, instagram, threads, facebook, youtube_shorts, substack, substack_notes, tiktok',
    );
    expect(store.all()).toEqual([]);
  });

  it("T18: a missing required field names the row and half-imports nothing", () => {
    const store = new InMemoryHistoryStore();
    const body = csvOf(
      "ok-1,leon,linkedin,2026-09-14T01:05:00.000Z,https://example.test/posts/one,Fine post for the first row.,Fine summary,one",
      "ok-2,leon,linkedin,2026-09-15T01:05:00.000Z,https://example.test/posts/two,,Second summary,two",
    );

    expect(() => importHistoryCsv(body, store)).toThrow(
      "history import failed at row 3: missing text",
    );
    expect(store.all()).toEqual([]);
  });

  it("T18: a bad JSON entry names that entry, not the file", () => {
    const store = new InMemoryHistoryStore();
    const entries = [
      {
        id: "entry-1",
        identity: "leon",
        platform: "linkedin",
        posted_at: "2026-09-14T01:05:00.000Z",
        url: "https://example.test/posts/one",
        text: "Fine post for the first row.",
        summary: "Fine summary",
        topic: "one",
      },
      {
        id: "entry-2",
        identity: "someone_else",
        platform: "linkedin",
        posted_at: "2026-09-15T01:05:00.000Z",
        url: "https://example.test/posts/two",
        text: "Second post body",
        summary: "Second summary",
        topic: "two",
      },
    ];

    expect(() => importHistoryJson(JSON.stringify(entries), store)).toThrow(
      'history import failed at entry 2: identity "someone_else" is not one of leon, connective_labs, tk_ong',
    );
    expect(store.all()).toEqual([]);
  });

  it("T18: a metrics value that is not a number fails its row", () => {
    const store = new InMemoryHistoryStore();
    const entry = {
      id: "entry-1",
      identity: "leon",
      platform: "linkedin",
      posted_at: "2026-09-14T01:05:00.000Z",
      url: "https://example.test/posts/one",
      text: "Fine post for the first row.",
      summary: "Fine summary",
      topic: "one",
      metrics: { impressions: "lots" },
    };

    expect(() => importHistoryJson(JSON.stringify([entry]), store)).toThrow(
      "history import failed at entry 1: metrics.impressions must be a number",
    );
    expect(store.all()).toEqual([]);
  });

  it("T18: an unrecognised column is reported instead of ignored", () => {
    const store = new InMemoryHistoryStore();
    const body = [
      "id,identity,platform,posted_at,url,postbody,summary,topic",
      "col-1,leon,linkedin,2026-09-14T01:05:00.000Z,https://example.test/posts/one,Text,Summary,one",
    ].join("\n");

    expect(() => importHistoryCsv(body, store)).toThrow(
      'history import failed at row 1: unknown column "postbody"',
    );
    expect(store.all()).toEqual([]);
  });
});
