import { describe, expect, it } from "vitest";
import type { AnalyticsAdapter, PostMetrics } from "../../src/adapters/analytics";
import type { Platform } from "../../src/adapters/types";
import { expectInvalidInput, expectNonEmptyName, expectIsoTimestamp, useNoNetwork } from "./support";

// The numeric fields PostMetrics can carry (T01b: PostMetrics). inboundLeads is listed because
// a platform must say it is missing rather than invent a 0.
export const METRIC_FIELDS = [
  "impressions",
  "views",
  "reach",
  "likes",
  "comments",
  "replies",
  "shares",
  "reposts",
  "saves",
  "clicks",
  "profileVisits",
  "followers",
  "followerDelta",
  "inboundLeads",
] as const satisfies readonly (keyof PostMetrics)[];

const SOURCES = ["aggregator", "platform_api", "csv_import", "manual", "attribution"] as const;

export const SEED_POSTS: Omit<PostMetrics, "source" | "missing">[] = [
  {
    providerPostId: "post-1",
    persona: "connective_labs",
    platform: "linkedin",
    topic: "hiring policy",
    capturedAt: "2026-01-10T00:00:00.000Z",
    impressions: 1200,
    likes: 34,
    comments: 5,
  },
  {
    providerPostId: "post-2",
    persona: "tk_ong",
    platform: "substack",
    topic: "policy explainer",
    capturedAt: "2026-01-12T00:00:00.000Z",
    views: 480,
    likes: 12,
  },
];

export const WINDOW = { since: "2026-01-01T00:00:00.000Z", until: "2026-01-31T00:00:00.000Z" };

export type AnalyticsFactory = (posts?: Omit<PostMetrics, "source" | "missing">[]) => AnalyticsAdapter;

export function runAnalyticsContract(makeAdapter: AnalyticsFactory): void {
  describe("AnalyticsAdapter contract", () => {
    useNoNetwork();

    it("exposes a non-empty name (T01b: every adapter exposes readonly name)", () => {
      expectNonEmptyName(makeAdapter());
    });

    it("supportedFields names only PostMetrics metric fields (T01b: AnalyticsAdapter.supportedFields)", () => {
      const supported = makeAdapter(SEED_POSTS).supportedFields("linkedin");
      expect(Array.isArray(supported)).toBe(true);
      for (const field of supported) {
        expect(METRIC_FIELDS).toContain(field);
      }
    });

    it("pullPostMetrics returns one record per post in the window, in the documented shape (T01b: happy path)", async () => {
      const metrics = await makeAdapter(SEED_POSTS).pullPostMetrics(WINDOW);
      expect(metrics.map((record) => record.providerPostId)).toEqual(["post-1", "post-2"]);
      for (const record of metrics) {
        expect(record.persona.trim().length).toBeGreaterThan(0);
        expect(record.platform.trim().length).toBeGreaterThan(0);
        expectIsoTimestamp(record.capturedAt);
        expect(SOURCES).toContain(record.source);
        expect(Array.isArray(record.missing)).toBe(true);
      }
    });

    it("never reports an unavailable field as 0: every field in missing is absent (T01b: never reports an unavailable field as 0)", async () => {
      const metrics = await makeAdapter(SEED_POSTS).pullPostMetrics(WINDOW);
      for (const record of metrics) {
        for (const field of record.missing) {
          expect(record[field]).toBeUndefined();
        }
      }
    });

    it("every metric it does report is a whole, non-negative number (T01b: PostMetrics)", async () => {
      const metrics = await makeAdapter(SEED_POSTS).pullPostMetrics(WINDOW);
      for (const record of metrics) {
        for (const field of METRIC_FIELDS) {
          const value = record[field];
          if (value === undefined) continue;
          expect(typeof value).toBe("number");
          expect(Number.isFinite(value)).toBe(true);
          expect(value).toBeGreaterThanOrEqual(0);
        }
      }
    });

    it("pullPostMetrics filters on persona (T01b: AnalyticsQuery.persona)", async () => {
      const metrics = await makeAdapter(SEED_POSTS).pullPostMetrics({ ...WINDOW, persona: "tk_ong" });
      expect(metrics.map((record) => record.providerPostId)).toEqual(["post-2"]);
    });

    it("pullPostMetrics filters on platform (T01b: AnalyticsQuery.platform)", async () => {
      const metrics = await makeAdapter(SEED_POSTS).pullPostMetrics({ ...WINDOW, platform: "linkedin" });
      expect(metrics.map((record) => record.providerPostId)).toEqual(["post-1"]);
    });

    it("pullPostMetrics filters on the since/until window (T01b: AnalyticsQuery.since and until)", async () => {
      const metrics = await makeAdapter(SEED_POSTS).pullPostMetrics({
        since: "2026-01-11T00:00:00.000Z",
        until: "2026-01-31T00:00:00.000Z",
      });
      expect(metrics.map((record) => record.providerPostId)).toEqual(["post-2"]);
    });

    it("rejects a window whose since is after until with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter(SEED_POSTS);
      await expectInvalidInput(adapter, () =>
        adapter.pullPostMetrics({ since: "2026-02-01T00:00:00.000Z", until: "2026-01-01T00:00:00.000Z" }),
      );
    });

    it("rejects an unparseable window with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter(SEED_POSTS);
      await expectInvalidInput(adapter, () =>
        adapter.pullPostMetrics({ since: "yesterday", until: "2026-01-01T00:00:00.000Z" }),
      );
    });

    it("supportedFields answers for every platform without throwing (T01b: AnalyticsAdapter.supportedFields)", () => {
      const platforms: Platform[] = [
        "linkedin",
        "x",
        "instagram",
        "threads",
        "facebook",
        "youtube_shorts",
        "substack",
        "substack_notes",
      ];
      for (const platform of platforms) {
        expect(Array.isArray(makeAdapter(SEED_POSTS).supportedFields(platform))).toBe(true);
      }
    });
  });
}
