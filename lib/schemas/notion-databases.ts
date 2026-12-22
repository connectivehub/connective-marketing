import {
  DRAFT_FORMATS,
  DRAFT_STATUSES,
  HISTORY_SOURCES,
  IDENTITIES,
  NEWS_PROMPT_STATUSES,
  PLATFORMS,
  STATS_SOURCES,
  TAKE_CATEGORIES,
  TAKE_SOURCE_TYPES,
  TAKE_STATUSES,
  type Draft,
  type HistoryPost,
  type NewsPrompt,
  type StatsRecord,
  type TakeBankEntry,
} from "./types.ts";

// Sources has no schema in SPEC.md yet: capture-sources writes "Source records"
// without naming their fields. This shape is provisional, drafted here so the
// dry run can print all six databases. Confirm or replace before T4 builds on it.
export interface SourceRecord {
  id: string;
  title: string;
  /** Granola or Notion meeting id. Never a client name. */
  meeting_id: string;
  started_at: string;
  off_record: boolean;
}

export type NotionPropertyType =
  | "title"
  | "rich_text"
  | "number"
  | "date"
  | "checkbox"
  | "url"
  | "select"
  | "multi_select";

export interface NotionProperty {
  type: NotionPropertyType;
  options?: readonly string[];
  note?: string;
}

export interface NotionDatabaseSchema {
  /** Env var that holds the database id, per SPEC.md. */
  envVar: string;
  /** TypeScript record the database stores. */
  record: string;
  properties: Record<string, NotionProperty>;
}

export interface NotionDatabase<T> extends NotionDatabaseSchema {
  /**
   * One entry per record field, including id. Typed as a full Record, so a
   * field added to a type without a Notion property fails to compile.
   */
  properties: Record<keyof T, NotionProperty>;
}

const title: NotionProperty = { type: "title", note: "record id" };
const text: NotionProperty = { type: "rich_text" };
const number: NotionProperty = { type: "number" };
const date: NotionProperty = { type: "date" };
const checkbox: NotionProperty = { type: "checkbox" };
const url: NotionProperty = { type: "url" };
const json = (note: string): NotionProperty => ({ type: "rich_text", note });
const select = (options: readonly string[]): NotionProperty => ({ type: "select", options });
const multiSelect = (options: readonly string[]): NotionProperty => ({
  type: "multi_select",
  options,
});

const takeBank: NotionDatabase<TakeBankEntry> = {
  envVar: "NOTION_TAKE_BANK_DB",
  record: "TakeBankEntry",
  properties: {
    id: title,
    words: { type: "rich_text", note: "Leon's exact words" },
    speaker: select(["Leon"]),
    date,
    source_ref: { type: "rich_text", note: "meeting id, never a client name" },
    source_type: select(TAKE_SOURCE_TYPES),
    topic: text,
    stance: text,
    heat: { type: "number", note: "0 to 10" },
    status: select(TAKE_STATUSES),
    kill_reason: text,
    replaces: { type: "rich_text", note: "TakeBankEntry id" },
    identities: multiSelect(IDENTITIES),
    categories: multiSelect(TAKE_CATEGORIES),
  },
};

const sources: NotionDatabase<SourceRecord> = {
  envVar: "NOTION_SOURCES_DB",
  record: "SourceRecord (provisional)",
  properties: {
    id: title,
    title: text,
    meeting_id: text,
    started_at: date,
    off_record: checkbox,
  },
};

const drafts: NotionDatabase<Draft> = {
  envVar: "NOTION_DRAFTS_DB",
  record: "Draft",
  properties: {
    id: title,
    take_id: { type: "rich_text", note: "TakeBankEntry id" },
    identity: select(IDENTITIES),
    platform: select(PLATFORMS),
    format: select(DRAFT_FORMATS),
    body: text,
    slides: json("JSON array of {heading, text, photo_query}"),
    script: text,
    ai_label_required: checkbox,
    status: select(DRAFT_STATUSES),
    approved_by: text,
    approved_at: date,
    scheduled_for: date,
    scheduler_post_id: text,
    error: text,
  },
};

const stats: NotionDatabase<StatsRecord> = {
  envVar: "NOTION_STATS_DB",
  record: "StatsRecord",
  properties: {
    id: title,
    draft_id: { type: "rich_text", note: "Draft id" },
    platform: select(PLATFORMS),
    captured_at: date,
    impressions: number,
    reach: number,
    likes: number,
    comments: number,
    shares: number,
    saves: number,
    dm_shares: { type: "number", note: "optional" },
    followers: number,
    persona: select(IDENTITIES),
    topic: text,
    replies: number,
    profile_visits: number,
    clicks: number,
    inbound_leads: { type: "number", note: "from attribution, never social APIs" },
    source: select(STATS_SOURCES),
    missing: multiSelect([]),
  },
};

const history: NotionDatabase<HistoryPost> = {
  envVar: "NOTION_HISTORY_DB",
  record: "HistoryPost",
  properties: {
    id: title,
    identity: select(IDENTITIES),
    platform: select(PLATFORMS),
    posted_at: date,
    url: url,
    text: { type: "rich_text", note: "post text" },
    summary: text,
    topic: text,
    take_id: { type: "rich_text", note: "TakeBankEntry id" },
    metrics: json("JSON object of metric name to number"),
    rerun_of: { type: "rich_text", note: "HistoryPost id" },
    source: select(HISTORY_SOURCES),
  },
};

const newsPrompts: NotionDatabase<NewsPrompt> = {
  envVar: "NOTION_NEWS_PROMPTS_DB",
  record: "NewsPrompt",
  properties: {
    id: title,
    news_url: url,
    headline: text,
    options: json("JSON array of 3 to 4 strings"),
    leon_choice: text,
    leon_edit: text,
    status: select(NEWS_PROMPT_STATUSES),
  },
};

/** The six Notion databases in SPEC.md, in the order the dry run prints them. */
export const NOTION_DATABASES: readonly NotionDatabaseSchema[] = [
  takeBank,
  sources,
  drafts,
  stats,
  history,
  newsPrompts,
];
