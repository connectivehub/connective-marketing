import type { SourceRecord } from "../schemas/notion-databases.ts";
import type { Draft, HistoryPost, StatsRecord, TakeBankEntry } from "../schemas/types.ts";
import { seedRecords } from "./seed.ts";

/** One finished job run, as the status API reports it. */
export interface JobRun {
  job: string;
  started_at: string;
  finished_at: string;
  result: "ok" | "failed";
  error?: string;
}

/**
 * The records the approvals page and the status API work on, held in memory.
 * T02's types are the contract, so a Notion-backed store can replace this one
 * without changing the routes.
 */
export interface RecordStore {
  sources: SourceRecord[];
  takes: TakeBankEntry[];
  drafts: Draft[];
  stats: StatsRecord[];
  history: HistoryPost[];
  jobRuns: JobRun[];
}

export function createStore(seed?: Partial<RecordStore>): RecordStore {
  return {
    sources: seed?.sources ?? [],
    takes: seed?.takes ?? [],
    drafts: seed?.drafts ?? [],
    stats: seed?.stats ?? [],
    history: seed?.history ?? [],
    jobRuns: seed?.jobRuns ?? [],
  };
}

let store: RecordStore | undefined;

/** The process-wide store, seeded with invented records on first use. */
export function getStore(): RecordStore {
  store ??= seedRecords();
  return store;
}

/** Replaces the store, for tests or for a fresh seed. */
export function setStore(next: RecordStore = seedRecords()): RecordStore {
  store = next;
  return store;
}

export function resetStore(): RecordStore {
  store = seedRecords();
  return store;
}
