import type {
  Anchor,
  Draft,
  HistoryPost,
  NewsPrompt,
  Position,
  ReportRecord,
  SourceRecord,
  StatsRecord,
  TakeBankEntry,
} from "../schemas/types.ts";
import { seedRecords } from "./seed.ts";

/** One finished job run, as the status API reports it. */
export interface JobRun {
  job: string;
  started_at: string;
  finished_at: string;
  result: "ok" | "failed";
  error?: string;
}

/** The records the app works on, held in memory, so a restart clears them. */
export interface RecordStore {
  sources: SourceRecord[];
  takes: TakeBankEntry[];
  drafts: Draft[];
  stats: StatsRecord[];
  history: HistoryPost[];
  jobRuns: JobRun[];
  positions: Position[];
  anchors: Anchor[];
  prompts: NewsPrompt[];
  reports: ReportRecord[];
}

export function createStore(seed?: Partial<RecordStore>): RecordStore {
  return {
    sources: seed?.sources ?? [],
    takes: seed?.takes ?? [],
    drafts: seed?.drafts ?? [],
    stats: seed?.stats ?? [],
    history: seed?.history ?? [],
    jobRuns: seed?.jobRuns ?? [],
    positions: seed?.positions ?? [],
    anchors: seed?.anchors ?? [],
    prompts: seed?.prompts ?? [],
    reports: seed?.reports ?? [],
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
