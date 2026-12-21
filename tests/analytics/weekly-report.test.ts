import { describe, expect, it } from "vitest";
import type { AttributionRecord, PostMetrics } from "../../src/adapters/analytics.ts";
import type { Draft } from "../../lib/schemas/types.ts";
import {
  buildWeeklyReport,
  renderWeeklyReport,
  type WeeklyReportInput,
} from "../../lib/analytics/weekly-report.ts";

// Invented fixtures only: no client names, no real accounts.

const DAY_MS = 86_400_000;
const SGT_OFFSET_MS = 8 * 60 * 60 * 1000;
const NOW = new Date("2026-12-21T00:00:00.000Z");

function post(overrides: Partial<PostMetrics> = {}): PostMetrics {
  return {
    providerPostId: "post-base",
    persona: "leon",
    platform: "linkedin",
    topic: "pricing",
    capturedAt: "2026-12-20T06:00:00.000Z",
    source: "platform_api",
    missing: [],
    ...overrides,
  };
}

function sgtDay(offsetDays: number): string {
  return new Date(NOW.getTime() + SGT_OFFSET_MS + offsetDays * DAY_MS).toISOString().slice(0, 10);
}

function scheduledDraft(offsetDays: number): Draft {
  return {
    id: `draft-${offsetDays}`,
    take_id: "take-1",
    identity: "leon",
    platform: "linkedin",
    format: "text",
    body: "Placeholder body.",
    ai_label_required: false,
    status: "scheduled",
    approved_by: "Leon",
    approved_at: "2026-12-20T00:00:00.000Z",
    scheduled_for: `${sgtDay(offsetDays)}T02:00:00.000Z`,
  };
}

function queueForDays(days: number): Draft[] {
  return Array.from({ length: days }, (_, offset) => scheduledDraft(offset));
}

function build(input: Partial<WeeklyReportInput>): ReturnType<typeof buildWeeklyReport> {
  return buildWeeklyReport({ metrics: [], queue: queueForDays(14), ...input }, NOW);
}

describe("weekly report (T17: weekly-report job)", () => {
  it("weekly-report: A queue under 14 days shows a flag, at the 13 and 14 day boundary", () => {
    const under = build({ queue: queueForDays(13) });
    expect(under.queue.scheduledBufferDays).toBe(13);
    expect(under.queue.minimumDays).toBe(14);
    expect(under.queue.underFilled).toBe(true);

    const full = build({ queue: queueForDays(14) });
    expect(full.queue.scheduledBufferDays).toBe(14);
    expect(full.queue.underFilled).toBe(false);
  });

  it("groups per persona, topic and platform (T17: group per persona, topic and platform)", () => {
    const report = build({
      metrics: [
        post({ providerPostId: "a", reach: 10, replies: 1, shares: 1, saves: 1 }),
        post({ providerPostId: "b", reach: 20, replies: 2, shares: 2, saves: 2 }),
        post({ providerPostId: "c", persona: "tk_ong", reach: 5, replies: 0, shares: 0, saves: 0 }),
        post({ providerPostId: "d", topic: "hiring", platform: "x", reach: 7 }),
      ],
    });

    expect(
      report.groups.map((group) => [group.persona, group.topic, group.platform, group.posts]),
    ).toEqual([
      ["leon", "hiring", "x", 1],
      ["leon", "pricing", "linkedin", 2],
      ["tk_ong", "pricing", "linkedin", 1],
    ]);
    expect(report.groups[1].totals.reach).toBe(30);
  });

  it("counts only the newest capture of each post per platform (T17: snapshots are cumulative)", () => {
    const report = build({
      metrics: [
        post({
          providerPostId: "p1",
          capturedAt: "2026-12-19T00:00:00.000Z",
          reach: 100,
          replies: 7,
          shares: 5,
          saves: 4,
          profileVisits: 9,
        }),
        post({
          providerPostId: "p1",
          capturedAt: "2026-12-20T00:00:00.000Z",
          reach: 140,
          replies: 9,
          shares: 6,
          saves: 4,
          profileVisits: 12,
        }),
        post({
          providerPostId: "p1",
          platform: "x",
          reach: 3,
          replies: 1,
          shares: 0,
          saves: 0,
          profileVisits: 1,
        }),
      ],
    });

    expect(report.groups).toHaveLength(2);
    const linkedin = report.groups.find((group) => group.platform === "linkedin");
    expect(linkedin?.posts).toBe(1);
    expect(linkedin?.totals).toMatchObject({ reach: 140, replies: 9, shares: 6, saves: 4 });
    const x = report.groups.find((group) => group.platform === "x");
    expect(x?.posts).toBe(1);
  });

  it("reports an unavailable field as missing, never as 0, and a total missing if one post cannot supply it (T17: missing[])", () => {
    const report = build({
      metrics: [
        post({ providerPostId: "a", reach: 10, replies: 0, shares: 2, saves: 1 }),
        post({ providerPostId: "b", reach: 20, replies: 3, shares: 4, saves: undefined, missing: ["saves"] }),
      ],
    });

    const group = report.groups[0];
    expect(group.totals.replies).toBe(0 + 3);
    expect(group.totals.reach).toBe(30);
    expect(group.totals.saves).toBeNull();
    expect(group.missing).toEqual(["saves", "profileVisits", "inboundLeads"]);
  });

  it("treats a number named in missing as unavailable (T17: an unavailable field is missing, never 0)", () => {
    const report = build({
      metrics: [post({ providerPostId: "a", reach: 40, missing: ["reach"] })],
    });
    expect(report.groups[0].totals.reach).toBeNull();
    expect(report.groups[0].missing).toContain("reach");
  });

  it("ranks top and bottom by a named metric and skips posts without it (T17: top and bottom posts)", () => {
    const report = build({
      metrics: [
        post({
          providerPostId: "high",
          postUrl: "https://example.com/high",
          reach: 900,
        }),
        post({ providerPostId: "low", reach: 120 }),
        post({ providerPostId: "unknown", reach: undefined, missing: ["reach"] }),
      ],
    });

    const ranking = report.groups[0].ranking;
    expect(ranking.metric).toBe("reach");
    expect(ranking.rankedPosts).toBe(2);
    expect(ranking.top).toEqual({
      providerPostId: "high",
      postUrl: "https://example.com/high",
      value: 900,
    });
    expect(ranking.bottom).toEqual({ providerPostId: "low", value: 120 });
  });

  it("honours the requested ranking metric (T17: say which metric ranks them)", () => {
    const report = build({
      rankBy: "saves",
      metrics: [
        post({ providerPostId: "a", saves: 2, reach: 900 }),
        post({ providerPostId: "b", saves: 8, reach: 100 }),
      ],
    });

    expect(report.groups[0].ranking.metric).toBe("saves");
    expect(report.groups[0].ranking.top).toEqual({ providerPostId: "b", value: 8 });
    expect(report.groups[0].ranking.bottom).toEqual({ providerPostId: "a", value: 2 });
  });

  it("takes inbound leads from attribution and never adds a post's own figure (T17: never count the same figure twice)", () => {
    const attribution: AttributionRecord[] = [
      {
        persona: "leon",
        platform: "linkedin",
        topic: "pricing",
        inboundLeads: 4,
        profileVisits: 50,
        capturedAt: "2026-12-20T00:00:00.000Z",
        source: "posthog",
      },
    ];
    const report = build({
      metrics: [
        post({ providerPostId: "a", reach: 10, inboundLeads: 3, source: "attribution" }),
        post({ providerPostId: "b", reach: 10 }),
      ],
      attribution,
    });

    expect(report.groups[0].totals.inboundLeads).toBe(4);
    expect(report.groups[0].totals.profileVisits).toBe(50);
  });

  it("keeps the posts' own inbound leads when no attribution record gives any (T17: totals inbound leads)", () => {
    const attribution: AttributionRecord[] = [
      {
        persona: "leon",
        platform: "linkedin",
        topic: "pricing",
        profileVisits: 50,
        capturedAt: "2026-12-20T00:00:00.000Z",
        source: "posthog",
      },
    ];
    const report = build({
      metrics: [
        post({ providerPostId: "a", inboundLeads: 3, source: "csv_import" }),
        post({ providerPostId: "b", inboundLeads: 1, source: "manual" }),
      ],
      attribution,
    });

    expect(report.groups[0].totals.inboundLeads).toBe(4);
  });

  it("prefers posts for profile visits and never adds attribution on top (T17: never count the same figure twice)", () => {
    const attribution: AttributionRecord[] = [
      {
        persona: "leon",
        platform: "linkedin",
        topic: "pricing",
        profileVisits: 100,
        capturedAt: "2026-12-20T00:00:00.000Z",
        source: "posthog",
      },
    ];
    const report = build({
      metrics: [
        post({ providerPostId: "a", profileVisits: 5 }),
        post({ providerPostId: "b", profileVisits: 7 }),
      ],
      attribution,
    });

    expect(report.groups[0].totals.profileVisits).toBe(12);
  });

  it("leaves an attribution total missing when a matching record cannot supply it (T17: missing, never 0)", () => {
    const attribution: AttributionRecord[] = [
      {
        persona: "leon",
        platform: "linkedin",
        topic: "pricing",
        inboundLeads: 4,
        capturedAt: "2026-12-20T00:00:00.000Z",
        source: "form",
      },
      {
        persona: "leon",
        platform: "linkedin",
        topic: "pricing",
        capturedAt: "2026-12-20T00:00:00.000Z",
        source: "manual",
      },
    ];
    const report = build({ metrics: [post({ providerPostId: "a" })], attribution });

    expect(report.groups[0].totals.inboundLeads).toBeNull();
    expect(report.groups[0].missing).toContain("inboundLeads");
  });

  it("reports attribution that names no group separately, uncounted (T17: never count the same figure twice)", () => {
    const attribution: AttributionRecord[] = [
      {
        persona: "leon",
        platform: "linkedin",
        topic: "pricing",
        inboundLeads: 2,
        capturedAt: "2026-12-20T00:00:00.000Z",
        source: "posthog",
      },
      {
        inboundLeads: 9,
        profileVisits: 30,
        capturedAt: "2026-12-20T00:00:00.000Z",
        source: "manual",
      },
    ];
    const report = build({ metrics: [post({ providerPostId: "a" })], attribution });

    expect(report.groups[0].totals.inboundLeads).toBe(2);
    expect(report.unmatchedAttribution).toEqual({
      records: 1,
      inboundLeads: 9,
      profileVisits: 30,
    });
  });

  it("is deterministic and independent of input order (T17: pure and deterministic)", () => {
    const metrics = [
      post({ providerPostId: "a", reach: 10, saves: 4 }),
      post({ providerPostId: "b", reach: 10, saves: 2 }),
      post({ providerPostId: "c", persona: "tk_ong", reach: 5, saves: 1 }),
    ];
    const attribution: AttributionRecord[] = [
      {
        persona: "tk_ong",
        topic: "pricing",
        platform: "linkedin",
        inboundLeads: 1,
        capturedAt: "2026-12-20T00:00:00.000Z",
        source: "posthog",
      },
      { inboundLeads: 2, capturedAt: "2026-12-20T00:00:00.000Z", source: "manual" },
    ];
    const input: WeeklyReportInput = {
      metrics,
      attribution,
      queue: queueForDays(13),
      rankBy: "saves",
    };

    const forward = buildWeeklyReport(input, NOW);
    const backward = buildWeeklyReport(
      { ...input, metrics: [...metrics].reverse(), attribution: [...attribution].reverse() },
      NOW,
    );
    expect(backward).toEqual(forward);
    expect(buildWeeklyReport(input, NOW)).toEqual(forward);
  });

  it("renders Markdown that flags the queue and marks missing metrics (T17: Markdown renderer)", () => {
    const report = build({
      queue: queueForDays(13),
      metrics: [
        post({
          providerPostId: "post-1",
          postUrl: "https://example.com/post-1",
          reach: 900,
          replies: 2,
          shares: 1,
        }),
      ],
    });
    const markdown = renderWeeklyReport(report);

    expect(markdown).toContain("# Weekly report — 2026-12-21");
    expect(markdown).toContain("Queue: 13 of 14 days filled.");
    expect(markdown).toContain("**FLAG: queue under 14 days.**");
    expect(markdown).toContain("## leon · linkedin · pricing");
    expect(markdown).toContain("- saves: missing");
    expect(markdown).toContain("Top by reach: post-1");
  });
});
