import { describe, expect, it } from "vitest";
import { FakeResearchAdapter } from "../../src/adapters/providers/fake/research";
import type { ResearchItem } from "../../src/adapters/research";
import { adapterErrorFrom, useNoNetwork } from "./support";
import { runResearchContract } from "./research.contract";

runResearchContract((items, texts) => new FakeResearchAdapter(items, texts));

const ITEMS: ResearchItem[] = [
  { url: "https://example.test/a", title: "Hiring policy update", source: "example-feed" },
  { url: "https://example.test/b", title: "Other story", source: "example-feed" },
];

describe("fake research adapter (T01b: fake implementations)", () => {
  useNoNetwork();

  it("records every search and fetchText call (T01b: records its calls so tests can assert on them)", async () => {
    const adapter = new FakeResearchAdapter(ITEMS, { "https://example.test/a": "full text" });
    await adapter.search({ query: "hiring", maxResults: 5 });
    await adapter.fetchText("https://example.test/a");
    expect(adapter.calls).toEqual([
      { method: "search", input: { query: "hiring", maxResults: 5 } },
      { method: "fetchText", input: "https://example.test/a" },
    ]);
  });

  it("matches on title and is seeded with fixture items (T01b: can be seeded with fixture data)", async () => {
    const adapter = new FakeResearchAdapter(ITEMS);
    expect(await adapter.search({ query: "HIRING" })).toEqual([ITEMS[0]]);
  });

  it("serves fixture text for a seeded url (T01b: can be seeded with fixture data)", async () => {
    const adapter = new FakeResearchAdapter(ITEMS, { "https://example.test/a": "full text" });
    expect(await adapter.fetchText("https://example.test/a")).toBe("full text");
  });

  it("fails with the seeded AdapterError and keeps its retryable flag (T01b: can be told to fail with a given AdapterError)", async () => {
    const adapter = new FakeResearchAdapter(ITEMS);
    adapter.failWith = { provider: "fake", code: "rate_limit", message: "quota", retryable: true };
    const error = await adapterErrorFrom(() => adapter.search({ query: "hiring" }));
    expect(error.code).toBe("rate_limit");
    expect(error.retryable).toBe(true);
  });

  it("is deterministic: two adapters seeded alike answer alike (T01b: deterministic)", async () => {
    const first = new FakeResearchAdapter(ITEMS);
    const second = new FakeResearchAdapter(ITEMS);
    expect(await second.search({ query: "story" })).toEqual(await first.search({ query: "story" }));
  });
});
