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

// Where ResearchAdapter leaves the choice to a provider. The defaults are the fake's.
export interface ResearchContractChoices {
  /** Results come newest first. Otherwise in the order the provider holds them. */
  newestFirst?: boolean;
  /** A blank query asks for everything. Otherwise it is invalid input. */
  blankQueryReturnsAll?: boolean;
}

export function runResearchContract(makeAdapter: ResearchFactory, choices: ResearchContractChoices = {}): void {
  const matching = choices.newestFirst
    ? ["https://example.test/b", "https://example.test/a"]
    : ["https://example.test/a", "https://example.test/b"];

  describe("ResearchAdapter contract", () => {
    useNoNetwork();

    it("exposes a non-empty name (T01b: every adapter exposes readonly name)", () => {
      expectNonEmptyName(makeAdapter());
    });

    it("search returns matching items in the documented shape (T01b: happy path returns the documented shape)", async () => {
      const items = await makeAdapter(ITEMS).search({ query: "hiring policy" });
      expect(items.map((item) => item.url)).toEqual(matching);
      for (const item of items) {
        expect(typeof item.url).toBe("string");
        expect(typeof item.title).toBe("string");
        expect(typeof item.source).toBe("string");
      }
    });

    it("search honours maxResults (T01b: ResearchQuery.maxResults)", async () => {
      const items = await makeAdapter(ITEMS).search({ query: "hiring policy", maxResults: 1 });
      expect(items.map((item) => item.url)).toEqual([matching[0]]);
    });

    it("search filters on sinceIso (T01b: ResearchQuery.sinceIso)", async () => {
      const items = await makeAdapter(ITEMS).search({
        query: "hiring policy",
        sinceIso: "2026-01-10T00:00:00.000Z",
      });
      expect(items.map((item) => item.url)).toEqual(["https://example.test/b"]);
    });

    if (choices.blankQueryReturnsAll) {
      it("reads a blank query as everything (T33: a blank query returns all)", async () => {
        const items = await makeAdapter(ITEMS).search({ query: "  " });
        expect(items.map((item) => item.url).sort()).toEqual([
          "https://example.test/a",
          "https://example.test/b",
          "https://example.test/c",
        ]);
      });
    } else {
      it("rejects an empty query with invalid_input (T01b: invalid input yields AdapterError)", async () => {
        const adapter = makeAdapter(ITEMS);
        await expectInvalidInput(adapter, () => adapter.search({ query: "  " }));
      });
    }

    it.skipIf(makeAdapter().fetchText === undefined)(
      "fetchText, when implemented, rejects an empty url with invalid_input (T01b: invalid input yields AdapterError)",
      async () => {
        const adapter = makeAdapter(ITEMS);
        await expectInvalidInput(adapter, () => adapter.fetchText!("#"));
      },
    );
  });
}
