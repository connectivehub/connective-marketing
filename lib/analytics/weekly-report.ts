import type { AttributionRecord, PostMetrics } from "../../src/adapters/analytics.ts";
import type { Persona, Platform } from "../../src/adapters/types.ts";
import type { Draft } from "../schemas/types.ts";
import { scheduledBufferDays } from "../status/queries.ts";

// The weekly report is a pure function of what it is given: no clock, no
// network, no randomness. `now` arrives as an argument so the same input
// always renders the same report, and tests can pin the day.

export const MINIMUM_QUEUE_DAYS = 14;

export const REPORT_METRICS = [
  "replies",
  "shares",
  "saves",
  "reach",
  "profileVisits",
  "inboundLeads",
] as const;
export type ReportMetric = (typeof REPORT_METRICS)[number];

export const RANKING_METRICS = ["reach", "replies", "shares", "saves"] as const;
export type RankingMetric = (typeof RANKING_METRICS)[number];

export interface WeeklyReportInput {
  metrics: readonly PostMetrics[];
  /** Leads and visits that social APIs cannot supply. */
  attribution?: readonly AttributionRecord[];
  /** The scheduled queue, read for the buffer-day flag. */
  queue: readonly Draft[];
  /** Which metric orders top and bottom posts. Defaults to "reach". */
  rankBy?: RankingMetric;
}

export interface RankedPost {
  providerPostId: string;
  postUrl?: string;
  /** The ranking metric's value for this post. */
  value: number;
}

export interface GroupRanking {
  metric: RankingMetric;
  /** Posts that supplied the ranking metric; the rest are not ranked. */
  rankedPosts: number;
  top: RankedPost | null;
  bottom: RankedPost | null;
}

export interface WeeklyReportGroup {
  persona: Persona;
  topic: string | null;
  platform: Platform;
  /** Posts counted, not captures: daily snapshots of one post count once. */
  posts: number;
  totals: Record<ReportMetric, number | null>;
  missing: ReportMetric[];
  ranking: GroupRanking;
}

export interface QueueStatus {
  scheduledBufferDays: number;
  minimumDays: number;
  underFilled: boolean;
}

export interface UnmatchedAttribution {
  records: number;
  inboundLeads: number | null;
  profileVisits: number | null;
}

export interface WeeklyReport {
  now: string;
  queue: QueueStatus;
  groups: WeeklyReportGroup[];
  /** Attribution that names no group; kept visible, never added to one. */
  unmatchedAttribution: UnmatchedAttribution;
}

/**
 * Counting rules, chosen once so nothing is counted twice:
 * - Daily snapshots are cumulative, so only the newest capture of each post
 *   per platform is counted.
 * - replies, shares, saves and reach come from the post captures only.
 * - inboundLeads comes from the matching attribution records when any of them
 *   gives it, otherwise from the post captures. Social APIs cannot supply it.
 * - profileVisits comes from the post captures when any post in the group
 *   supplies it, otherwise from matching attribution records.
 * - The two sources are never added together, so one lead or visit recorded
 *   in both cannot be counted twice.
 * - A total is null, never 0, when the source chosen for it cannot supply the
 *   field for every record in the group, the same rule lib/status statsView
 *   uses.
 */
function unavailable(record: PostMetrics, field: ReportMetric): boolean {
  return record.missing.includes(field) || record[field] === undefined;
}

function capturedAtMs(record: PostMetrics): number {
  const at = Date.parse(record.capturedAt);
  return Number.isNaN(at) ? 0 : at;
}

/** Newest capture of each post per platform; later entries win only when newer. */
function newestCaptures(metrics: readonly PostMetrics[]): PostMetrics[] {
  const newest = new Map<string, PostMetrics>();
  for (const record of metrics) {
    const key = `${record.platform}|${record.providerPostId}`;
    const seen = newest.get(key);
    if (seen === undefined || isNewer(record, seen)) newest.set(key, record);
  }
  return [...newest.values()];
}

function isNewer(candidate: PostMetrics, seen: PostMetrics): boolean {
  const byTime = capturedAtMs(candidate) - capturedAtMs(seen);
  if (byTime !== 0) return byTime > 0;
  if (candidate.capturedAt !== seen.capturedAt) return candidate.capturedAt > seen.capturedAt;
  return candidate.source > seen.source;
}

function groupKey(record: { persona?: string; topic?: string | null; platform?: string }): string {
  return JSON.stringify([record.persona ?? null, record.topic ?? null, record.platform ?? null]);
}

function topicOf(record: { topic?: string | null }): string | null {
  return record.topic ?? null;
}

function totalFromPosts(posts: readonly PostMetrics[], field: ReportMetric): number | null {
  let total = 0;
  for (const post of posts) {
    if (unavailable(post, field)) return null;
    total += post[field] ?? 0;
  }
  return total;
}

function totalFromAttribution(
  records: readonly AttributionRecord[],
  field: "profileVisits" | "inboundLeads",
): number | null {
  if (records.length === 0) return null;
  let total = 0;
  for (const record of records) {
    const value = record[field];
    if (value === undefined) return null;
    total += value;
  }
  return total;
}

function rankPosts(posts: readonly PostMetrics[], metric: RankingMetric): GroupRanking {
  const ranked = posts.filter((post) => !unavailable(post, metric));
  const byMetric = [...ranked].sort(
    (left, right) =>
      (right[metric] ?? 0) - (left[metric] ?? 0) ||
      left.providerPostId.localeCompare(right.providerPostId),
  );
  const highlight = (post: PostMetrics): RankedPost => ({
    providerPostId: post.providerPostId,
    ...(post.postUrl === undefined ? {} : { postUrl: post.postUrl }),
    value: post[metric] ?? 0,
  });
  return {
    metric,
    rankedPosts: byMetric.length,
    top: byMetric.length === 0 ? null : highlight(byMetric[0]),
    bottom: byMetric.length < 2 ? null : highlight(byMetric[byMetric.length - 1]),
  };
}

export function buildWeeklyReport(input: WeeklyReportInput, now: Date): WeeklyReport {
  const chosen = newestCaptures(input.metrics);
  const rankBy = input.rankBy ?? "reach";
  const attribution = input.attribution ?? [];

  const postsByGroup = new Map<string, PostMetrics[]>();
  for (const post of chosen) {
    const key = groupKey(post);
    const group = postsByGroup.get(key);
    if (group === undefined) postsByGroup.set(key, [post]);
    else group.push(post);
  }

  const usedAttribution = new Set<AttributionRecord>();
  const groups: WeeklyReportGroup[] = [...postsByGroup.values()].map((posts) => {
    const first = posts[0];
    const topic = topicOf(first);
    const matched = attribution.filter(
      (record) =>
        record.persona === first.persona &&
        (record.topic ?? null) === topic &&
        record.platform === first.platform,
    );
    for (const record of matched) usedAttribution.add(record);

    const totals = {} as Record<ReportMetric, number | null>;
    for (const field of REPORT_METRICS) {
      if (field === "inboundLeads") {
        totals[field] = matched.some((record) => record.inboundLeads !== undefined)
          ? totalFromAttribution(matched, "inboundLeads")
          : totalFromPosts(posts, "inboundLeads");
      } else if (field === "profileVisits") {
        totals[field] = posts.some((post) => !unavailable(post, "profileVisits"))
          ? totalFromPosts(posts, "profileVisits")
          : totalFromAttribution(matched, "profileVisits");
      } else {
        totals[field] = totalFromPosts(posts, field);
      }
    }

    return {
      persona: first.persona,
      topic,
      platform: first.platform,
      posts: posts.length,
      totals,
      missing: REPORT_METRICS.filter((field) => totals[field] === null),
      ranking: rankPosts(posts, rankBy),
    };
  });

  groups.sort(
    (left, right) =>
      left.persona.localeCompare(right.persona) ||
      (left.topic ?? "").localeCompare(right.topic ?? "") ||
      left.platform.localeCompare(right.platform),
  );

  const unmatched = attribution.filter((record) => !usedAttribution.has(record));
  const bufferDays = scheduledBufferDays(input.queue, now);

  return {
    now: now.toISOString(),
    queue: {
      scheduledBufferDays: bufferDays,
      minimumDays: MINIMUM_QUEUE_DAYS,
      underFilled: bufferDays < MINIMUM_QUEUE_DAYS,
    },
    groups,
    unmatchedAttribution: {
      records: unmatched.length,
      inboundLeads: totalFromAttribution(unmatched, "inboundLeads"),
      profileVisits: totalFromAttribution(unmatched, "profileVisits"),
    },
  };
}

function formatValue(value: number | null): string {
  return value === null ? "missing" : String(value);
}

function rankedLine(label: string, post: RankedPost | null, metric: RankingMetric): string {
  if (post === null) return `- ${label} by ${metric}: none ranked`;
  const where = post.postUrl === undefined ? "" : ` (${post.postUrl})`;
  return `- ${label} by ${metric}: ${post.providerPostId}${where} at ${post.value}`;
}

export function renderWeeklyReport(report: WeeklyReport): string {
  const lines: string[] = [`# Weekly report — ${report.now.slice(0, 10)}`, ""];
  const queue = report.queue;
  lines.push(
    `Queue: ${queue.scheduledBufferDays} of ${queue.minimumDays} days filled.` +
      (queue.underFilled ? ` **FLAG: queue under ${queue.minimumDays} days.**` : ""),
  );
  lines.push(
    "Inbound leads come from attribution records when present, otherwise from posts; profile visits come from posts when present, otherwise attribution. The two sources are never added.",
  );
  lines.push("");

  if (report.groups.length === 0) {
    lines.push("No posts in this report.");
    lines.push("");
  }

  for (const group of report.groups) {
    const topic = group.topic ?? "untagged";
    lines.push(`## ${group.persona} · ${group.platform} · ${topic}`);
    lines.push(`Posts: ${group.posts}`);
    for (const field of REPORT_METRICS) {
      lines.push(`- ${field}: ${formatValue(group.totals[field])}`);
    }
    lines.push(rankedLine("Top", group.ranking.top, group.ranking.metric));
    lines.push(rankedLine("Bottom", group.ranking.bottom, group.ranking.metric));
    if (group.ranking.rankedPosts < group.posts) {
      lines.push(
        `- Ranked ${group.ranking.rankedPosts} of ${group.posts} posts; the rest lack ${group.ranking.metric}`,
      );
    }
    if (group.missing.length > 0) lines.push(`Missing: ${group.missing.join(", ")}`);
    lines.push("");
  }

  if (report.unmatchedAttribution.records > 0) {
    const unmatched = report.unmatchedAttribution;
    lines.push(
      `Unmatched attribution: ${unmatched.records} records (inbound leads ${formatValue(unmatched.inboundLeads)}, profile visits ${formatValue(unmatched.profileVisits)}).`,
      "",
    );
  }

  return lines.join("\n").trimEnd() + "\n";
}
