import {
  DRAFT_STATUSES,
  type Draft,
  type DraftFormat,
  type DraftStatus,
  type Identity,
  type Platform,
  type StatsRecord,
  type StatsSource,
  type TakeStatus,
} from "../schemas/types.ts";
import type { RecordStore } from "../store";
import { WITHHELD, withClientNamesWithheld } from "./withheld.ts";

// Views for the read-only status API. Each view lists its fields one by one so
// nothing outside SPEC.md's status table can leak: no take words, no source
// references, no kill reasons, no transcripts.

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;
const QUEUE_DAYS = 14;
const HISTORY_LIMIT = 20;

// Singapore is UTC+8 all year, with no daylight saving.
const SINGAPORE_OFFSET_MS = 8 * 60 * 60 * 1000;

/** The Singapore calendar day (YYYY-MM-DD) an instant falls on. */
export function singaporeDay(instantMs: number): string {
  return new Date(instantMs + SINGAPORE_OFFSET_MS).toISOString().slice(0, 10);
}

/** Days a scheduled or posted draft sits on. A day that already posted is still filled. */
function filledDays(drafts: readonly Draft[]): Set<string> {
  const days = new Set<string>();
  for (const draft of drafts) {
    if (draft.scheduled_for === undefined) continue;
    if (draft.status !== "scheduled" && draft.status !== "posted") continue;
    days.add(singaporeDay(Date.parse(draft.scheduled_for)));
  }
  return days;
}

export interface StatusOverview {
  generated_at: string;
  window: { since: string; until: string };
  takes: { fresh: number; kept_this_week: number; killed_this_week: number };
  drafts_by_status: Record<DraftStatus, number>;
  scheduled_buffer_days: number;
  jobs: { job: string; last_run_at: string; result: "ok" | "failed" }[];
}

/** Singapore days from today that each hold a scheduled or posted draft, before the first empty day. */
export function scheduledBufferDays(drafts: readonly Draft[], now: Date): number {
  const days = filledDays(drafts);
  let count = 0;
  while (count < 366 && days.has(singaporeDay(now.getTime() + count * DAY_MS))) count += 1;
  return count;
}

export function overview(store: RecordStore, now: Date): StatusOverview {
  const since = new Date(now.getTime() - WEEK_MS);
  const inWeek = (date: string): boolean => {
    const at = Date.parse(date);
    return !Number.isNaN(at) && at >= since.getTime();
  };

  const draftsByStatus = Object.fromEntries(
    DRAFT_STATUSES.map((status) => [status, 0]),
  ) as Record<DraftStatus, number>;
  for (const draft of store.drafts) draftsByStatus[draft.status] += 1;

  const latestRun = new Map<string, RecordStore["jobRuns"][number]>();
  for (const run of store.jobRuns) {
    const seen = latestRun.get(run.job);
    if (seen === undefined || run.finished_at > seen.finished_at) latestRun.set(run.job, run);
  }
  // Only the last run time and result: a job's error text can carry vendor
  // payloads or a token.
  const jobs = [...latestRun.values()]
    .sort((left, right) => left.job.localeCompare(right.job))
    .map((run) => ({
      job: run.job,
      last_run_at: run.finished_at,
      result: run.result,
    }));

  return {
    generated_at: now.toISOString(),
    window: { since: since.toISOString(), until: now.toISOString() },
    takes: {
      fresh: store.takes.filter((take) => take.status === "fresh").length,
      kept_this_week: store.takes.filter((take) => take.status === "kept" && inWeek(take.date))
        .length,
      killed_this_week: store.takes.filter((take) => take.status === "killed" && inWeek(take.date))
        .length,
    },
    drafts_by_status: draftsByStatus,
    scheduled_buffer_days: scheduledBufferDays(store.drafts, now),
    jobs,
  };
}

export interface TakeStatusItem {
  id: string;
  topic: string;
  stance: string;
  heat: number;
  status: TakeStatus;
  date: string;
}

export function takesView(
  store: RecordStore,
  options: { status?: TakeStatus; blocklist: readonly string[] },
): TakeStatusItem[] {
  return store.takes
    .filter((take) => options.status === undefined || take.status === options.status)
    .sort((left, right) => right.date.localeCompare(left.date) || left.id.localeCompare(right.id))
    .map((take) => ({
      id: take.id,
      topic: withClientNamesWithheld(take.topic, options.blocklist),
      stance: withClientNamesWithheld(take.stance, options.blocklist),
      heat: take.heat,
      status: take.status,
      date: take.date,
    }));
}

export interface DraftStatusItem {
  id: string;
  identity: Identity;
  platform: Platform;
  format: DraftFormat;
  status: DraftStatus;
  scheduled_for?: string;
}

export function draftsView(
  store: RecordStore,
  options: { status?: DraftStatus; identity?: Identity },
): DraftStatusItem[] {
  return store.drafts
    .filter((draft) => options.status === undefined || draft.status === options.status)
    .filter((draft) => options.identity === undefined || draft.identity === options.identity)
    .sort((left, right) => left.id.localeCompare(right.id))
    .map((draft) => ({
      id: draft.id,
      identity: draft.identity,
      platform: draft.platform,
      format: draft.format,
      status: draft.status,
      ...(draft.scheduled_for === undefined ? {} : { scheduled_for: draft.scheduled_for }),
    }));
}

export interface QueueView {
  from: string;
  to: string;
  posts: { id: string; identity: Identity; platform: Platform; scheduled_for: string }[];
  /** Singapore days in the window with no scheduled or posted draft. */
  gaps: string[];
}

export function queueView(store: RecordStore, now: Date): QueueView {
  const days: string[] = [];
  for (let offset = 0; offset < QUEUE_DAYS; offset += 1) {
    days.push(singaporeDay(now.getTime() + offset * DAY_MS));
  }

  const posts = store.drafts
    .filter(
      (draft) =>
        draft.status === "scheduled" &&
        draft.scheduled_for !== undefined &&
        days.includes(singaporeDay(Date.parse(draft.scheduled_for))),
    )
    .sort((left, right) => left.scheduled_for!.localeCompare(right.scheduled_for!))
    .map((draft) => ({
      id: draft.id,
      identity: draft.identity,
      platform: draft.platform,
      scheduled_for: draft.scheduled_for!,
    }));

  const filled = filledDays(store.drafts);
  return {
    from: days[0],
    to: days[days.length - 1],
    posts,
    gaps: days.filter((day) => !filled.has(day)),
  };
}

export const SUMMED_METRICS = [
  "impressions",
  "reach",
  "likes",
  "comments",
  "shares",
  "saves",
  "dm_shares",
  "replies",
  "profile_visits",
  "clicks",
  "inbound_leads",
] as const;

export const LATEST_METRICS = ["followers"] as const;

export const METRIC_FIELDS = [...SUMMED_METRICS, ...LATEST_METRICS] as const;

export type MetricField = (typeof METRIC_FIELDS)[number];

export interface AccountStats {
  persona: Identity;
  platform: Platform;
  source: StatsSource;
  /** Posts counted, not captures: daily snapshots of one post count once. */
  records: number;
  topics: string[];
  /** A metric is null, never 0, when any post in the account cannot supply it. */
  metrics: Record<MetricField, number | null>;
  missing: MetricField[];
}

export interface StatsView {
  since: string | null;
  accounts: AccountStats[];
}

/** A metric is unavailable when the record leaves it unset or names it in "missing". */
function metricMissing(record: StatsRecord, field: MetricField): boolean {
  return record.missing.includes(field) || record[field] === undefined;
}

function aggregate(records: StatsRecord[], field: MetricField, latest: StatsRecord): number | null {
  if (records.some((record) => metricMissing(record, field))) return null;
  if (field === "followers") return latest[field] ?? null;
  let total = 0;
  for (const record of records) total += record[field] ?? 0;
  return total;
}

export function statsView(
  store: RecordStore,
  options: { since?: string; blocklist: readonly string[] },
): StatsView {
  const wanted = store.stats.filter(
    (record) => options.since === undefined || Date.parse(record.captured_at) >= Date.parse(options.since),
  );

  // stats-pull writes a cumulative snapshot per post per day, so only the newest
  // snapshot of each post is counted. `since` applies first, so a window picks
  // the newest snapshot inside it rather than an older one outside it.
  const latestPerPost = new Map<string, StatsRecord>();
  for (const record of wanted) {
    const key = `${record.draft_id}|${record.platform}|${record.source}`;
    const seen = latestPerPost.get(key);
    if (seen === undefined || record.captured_at > seen.captured_at) latestPerPost.set(key, record);
  }

  const groups = new Map<string, StatsRecord[]>();
  for (const record of latestPerPost.values()) {
    const key = `${record.persona}|${record.platform}|${record.source}`;
    const group = groups.get(key);
    if (group === undefined) groups.set(key, [record]);
    else group.push(record);
  }

  const accounts: AccountStats[] = [...groups.values()]
    .map((records) => {
      const latest = records.reduce((newest, record) =>
        record.captured_at > newest.captured_at ? record : newest,
      );
      const metrics = {} as Record<MetricField, number | null>;
      const missing: MetricField[] = [];
      for (const field of METRIC_FIELDS) {
        const value = aggregate(records, field, latest);
        metrics[field] = value;
        if (value === null) missing.push(field);
      }
      const topics = [
        ...new Set(
          records
            .map((record) => record.topic)
            .filter((topic): topic is string => topic !== undefined && topic !== "")
            .map((topic) => withClientNamesWithheld(topic, options.blocklist)),
        ),
      ];
      return {
        persona: latest.persona,
        platform: latest.platform,
        source: latest.source,
        records: records.length,
        topics,
        metrics,
        missing,
      };
    })
    .sort(
      (left, right) =>
        left.persona.localeCompare(right.persona) ||
        left.platform.localeCompare(right.platform) ||
        left.source.localeCompare(right.source),
    );

  return { since: options.since ?? null, accounts };
}

export interface HistoryStatusItem {
  id: string;
  identity: Identity;
  platform: Platform;
  posted_at: string;
  url: string;
  topic: string;
  summary: string;
}

export function historyView(
  store: RecordStore,
  query: string,
  blocklist: readonly string[],
): HistoryStatusItem[] {
  const needle = query.trim().toLowerCase();
  if (needle === "") return [];

  const matches: HistoryStatusItem[] = [];
  for (const post of store.history) {
    const topic = withClientNamesWithheld(post.topic, blocklist);
    // Matching a withheld topic would confirm the client name the blocklist hides.
    if (topic === WITHHELD) continue;
    if (!topic.toLowerCase().includes(needle)) continue;
    matches.push({
      id: post.id,
      identity: post.identity,
      platform: post.platform,
      posted_at: post.posted_at,
      url: post.url,
      topic,
      summary: withClientNamesWithheld(post.summary, blocklist),
    });
  }
  return matches
    .sort((left, right) => right.posted_at.localeCompare(left.posted_at))
    .slice(0, HISTORY_LIMIT);
}
