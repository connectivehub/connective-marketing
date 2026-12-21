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
import { withClientNamesWithheld } from "./withheld.ts";

// Views for the read-only status API. Each view lists its fields one by one so
// nothing outside SPEC.md's status table can leak: no take words, no source
// references, no kill reasons, no transcripts.

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;
const QUEUE_DAYS = 14;
const HISTORY_LIMIT = 20;

function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function scheduledDate(draft: Draft): string | undefined {
  if (draft.status !== "scheduled" || draft.scheduled_for === undefined) return undefined;
  return draft.scheduled_for.slice(0, 10);
}

export interface StatusOverview {
  generated_at: string;
  window: { since: string; until: string };
  takes: { fresh: number; kept_this_week: number; killed_this_week: number };
  drafts_by_status: Record<DraftStatus, number>;
  scheduled_buffer_days: number;
  jobs: { job: string; last_run_at: string; result: "ok" | "failed"; error?: string }[];
}

/** Days from today that each hold at least one scheduled post, before the first empty day. */
export function scheduledBufferDays(drafts: readonly Draft[], now: Date): number {
  const dates = new Set(drafts.map(scheduledDate).filter((day) => day !== undefined));
  let days = 0;
  while (days < 366 && dates.has(dayKey(new Date(now.getTime() + days * DAY_MS)))) days += 1;
  return days;
}

export function overview(store: RecordStore, now: Date, blocklist: readonly string[]): StatusOverview {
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
  const jobs = [...latestRun.values()]
    .sort((left, right) => left.job.localeCompare(right.job))
    .map((run) => ({
      job: run.job,
      last_run_at: run.finished_at,
      result: run.result,
      ...(run.error === undefined
        ? {}
        : { error: withClientNamesWithheld(run.error, blocklist) }),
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
  /** Days in the window with no scheduled post. */
  gaps: string[];
}

export function queueView(store: RecordStore, now: Date): QueueView {
  const days: string[] = [];
  for (let offset = 0; offset < QUEUE_DAYS; offset += 1) {
    days.push(dayKey(new Date(now.getTime() + offset * DAY_MS)));
  }

  const posts = store.drafts
    .filter((draft) => {
      const day = scheduledDate(draft);
      return day !== undefined && days.includes(day);
    })
    .sort((left, right) => left.scheduled_for!.localeCompare(right.scheduled_for!))
    .map((draft) => ({
      id: draft.id,
      identity: draft.identity,
      platform: draft.platform,
      scheduled_for: draft.scheduled_for!,
    }));

  const filled = new Set(posts.map((post) => post.scheduled_for.slice(0, 10)));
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
  records: number;
  topics: string[];
  /** A metric is null, never 0, when any record in the account cannot supply it. */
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

  const groups = new Map<string, StatsRecord[]>();
  for (const record of wanted) {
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
  return store.history
    .filter((post) => post.topic.toLowerCase().includes(needle))
    .sort((left, right) => right.posted_at.localeCompare(left.posted_at))
    .slice(0, HISTORY_LIMIT)
    .map((post) => ({
      id: post.id,
      identity: post.identity,
      platform: post.platform,
      posted_at: post.posted_at,
      url: post.url,
      topic: withClientNamesWithheld(post.topic, blocklist),
      summary: withClientNamesWithheld(post.summary, blocklist),
    }));
}
