import { describe, expect, it } from "vitest";
import type { ResearchAdapter, ResearchItem } from "../../src/adapters/research";
import { expectInvalidInput, expectNonEmptyName, useNoNetwork } from "./support";

const ITEMS: ResearchItem[] = [
  {
    url: "https://example.test/a",
    title: "Hiring policy update",
    publishedAt: "2026-01-08T00:00:00.000Z",
    snippet: "A short summary.",
    source: "example-feed",
    engagement: 12,
  },
  {
    url: "https://example.test/b",
    title: "Hiring policy follow-up",
    publishedAt: "2026-01-14T00:00:00.000Z",
    source: "example-feed",
  },
  {
    url: "https://example.test/c",
    title: "Unrelated story",
    publishedAt: "2026-01-15T00:00:00.000Z",
    source: "example-feed",
  },
];

export type ResearchFactory = (
  items?: ResearchItem[],
  texts?: Record<string, string>,
) => ResearchAdapter;

export function runResearchContract(makeAdapter: ResearchFactory): void {
  describe("ResearchAdapter contract", () => {
    useNoNetwork();

    it("exposes a non-empty name (T01b: every adapter exposes readonly name)", () => {
      expectNonEmptyName(makeAdapter());
    });

    it("search returns matching items in the documented shape (T01b: happy path returns the documented shape)", async () => {
      const items = await makeAdapter(ITEMS).search({ query: "hiring policy" });
      expect(items.map((item) => item.url)).toEqual(["https://example.test/a", "https://example.test/b"]);
      for (const item of items) {
        expect(typeof item.url).toBe("string");
        expect(typeof item.title).toBe("string");
        expect(typeof item.source).toBe("string");
      }
    });

    it("search honours maxResults (T01b: ResearchQuery.maxResults)", async () => {
      const items = await makeAdapter(ITEMS).search({ query: "hiring policy", maxResults: 1 });
      expect(items.map((item) => item.url)).toEqual(["https://example.test/a"]);
    });

    it("search filters on sinceIso (T01b: ResearchQuery.sinceIso)", async () => {
      const items = await makeAdapter(ITEMS).search({
        query: "hiring policy",
        sinceIso: "2026-01-10T00:00:00.000Z",
      });
      expect(items.map((item) => item.url)).toEqual(["https://example.test/b"]);
    });

    it("rejects an empty query with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter(ITEMS);
      await expectInvalidInput(adapter, () => adapter.search({ query: "  " }));
    });

    it("fetchText, when implemented, rejects an empty url with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter(ITEMS);
      if (adapter.fetchText === undefined) return;
      await expectInvalidInput(adapter, () => adapter.fetchText!("#"));
    });
  });
}
