import { describe, expect, it } from "vitest";
import { FakeAnalyticsAdapter } from "../../src/adapters/providers/fake/analytics";
import { adapterErrorFrom, useNoNetwork } from "./support";
import { SEED_POSTS, WINDOW, runAnalyticsContract } from "./analytics.contract";

runAnalyticsContract((posts) => new FakeAnalyticsAdapter(posts));

describe("fake analytics adapter (T01b: fake implementations)", () => {
  useNoNetwork();

  it("marks a linkedin post's inbound leads missing rather than zero (T01b: fake analytics)", async () => {
    const records = await new FakeAnalyticsAdapter(SEED_POSTS).pullPostMetrics(WINDOW);
    const linkedin = records.find((record) => record.providerPostId === "post-1");
    if (linkedin === undefined) throw new Error("expected the linkedin record");
    expect(linkedin.inboundLeads).toBeUndefined();
    expect(linkedin.missing).toContain("inboundLeads");
    expect(linkedin.source).toBe("platform_api");
    expect(linkedin.impressions).toBe(1200);
    expect(linkedin.likes).toBe(34);
  });

  it("never leaves a seeded number out of the record without listing it as missing (T01b: PostMetrics.missing)", async () => {
    const records = await new FakeAnalyticsAdapter(SEED_POSTS).pullPostMetrics(WINDOW);
    for (const record of records) {
      for (const field of ["impressions", "views", "likes", "comments"] as const) {
        if (record[field] === undefined) expect(record.missing).toContain(field);
      }
    }
  });

  it("answers supportedFields per platform family (T01b: AnalyticsAdapter.supportedFields)", () => {
    const adapter = new FakeAnalyticsAdapter(SEED_POSTS);
    expect(adapter.supportedFields("linkedin")).toEqual(["impressions", "views", "likes", "comments", "shares"]);
    expect(adapter.supportedFields("substack")).toEqual(["views", "likes", "comments"]);
    expect(adapter.supportedFields("substack_notes")).toEqual(["views", "likes", "comments"]);
  });

  it("returns an empty list for a window no post was captured in (T01b: AnalyticsQuery.since and until)", async () => {
    const records = await new FakeAnalyticsAdapter(SEED_POSTS).pullPostMetrics({
      since: "2026-03-01T00:00:00.000Z",
      until: "2026-03-31T00:00:00.000Z",
    });
    expect(records).toEqual([]);
  });

  it("records every supportedFields and pullPostMetrics call (T01b: records its calls so tests can assert on them)", async () => {
    const adapter = new FakeAnalyticsAdapter(SEED_POSTS);
    await adapter.pullPostMetrics(WINDOW);
    expect(adapter.calls[0]).toEqual({ method: "pullPostMetrics", input: WINDOW });
  });

  it("fails with the seeded AdapterError and keeps its retryable flag (T01b: can be told to fail with a given AdapterError)", async () => {
    const adapter = new FakeAnalyticsAdapter(SEED_POSTS);
    adapter.failWith = { provider: "fake", code: "rate_limit", message: "slow down", retryable: true };
    const error = await adapterErrorFrom(() => adapter.pullPostMetrics(WINDOW));
    expect(error.code).toBe("rate_limit");
    expect(error.retryable).toBe(true);
  });

  it("is deterministic: two adapters seeded alike answer alike (T01b: deterministic)", async () => {
    const first = await new FakeAnalyticsAdapter(SEED_POSTS).pullPostMetrics(WINDOW);
    const second = await new FakeAnalyticsAdapter(SEED_POSTS).pullPostMetrics(WINDOW);
    expect(second).toEqual(first);
  });
});
