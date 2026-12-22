// Record types for the seven schemas in SPEC.md ("Data schemas"), with Kenji's
// changes from docs/handoff/STARTER-BRIEF.md applied. Field names are the Notion
// property names. Enum values are exported as const arrays so the Notion schema
// (lib/schemas/notion-databases.ts) and tests read the same list the types use.

export const PLATFORMS = [
  "linkedin",
  "x",
  "instagram",
  "threads",
  "facebook",
  "youtube_shorts",
  "substack",
  "substack_notes",
] as const;
export type Platform = (typeof PLATFORMS)[number];

export const IDENTITIES = ["leon", "connective_labs", "tk_ong"] as const;
export type Identity = (typeof IDENTITIES)[number];

export const TAKE_SOURCE_TYPES = ["call", "news_answer", "profile"] as const;
export type TakeSourceType = (typeof TAKE_SOURCE_TYPES)[number];

export const TAKE_STATUSES = ["fresh", "kept", "killed", "used", "retired"] as const;
export type TakeStatus = (typeof TAKE_STATUSES)[number];

// The kinds of take a rubric can hold back from approval. Neither can be read off every post.
export const TAKE_CATEGORIES = ["policy", "divisive"] as const;
export type TakeCategory = (typeof TAKE_CATEGORIES)[number];

export interface TakeBankEntry {
  id: string;
  /** Leon's exact words. */
  words: string;
  speaker: "Leon";
  date: string;
  /** Meeting id or news item id. Never a client name. */
  source_ref: string;
  source_type: TakeSourceType;
  topic: string;
  stance: string;
  /** 0 to 10. */
  heat: number;
  status: TakeStatus;
  kill_reason?: string;
  /** TakeBankEntry id this take replaces. */
  replaces?: string;
  identities: Identity[];
  /** Empty for an ordinary take. */
  categories: TakeCategory[];
}

export const DRAFT_FORMATS = ["text", "carousel", "clip", "reel"] as const;
export type DraftFormat = (typeof DRAFT_FORMATS)[number];

export const DRAFT_STATUSES = [
  "draft",
  "approved",
  "rejected",
  "scheduled",
  "posted",
  "failed",
] as const;
export type DraftStatus = (typeof DRAFT_STATUSES)[number];

export interface DraftSlide {
  heading: string;
  text: string;
  photo_query: string;
}

export interface Draft {
  id: string;
  take_id: string;
  identity: Identity;
  platform: Platform;
  format: DraftFormat;
  body: string;
  slides?: DraftSlide[];
  script?: string;
  ai_label_required: boolean;
  status: DraftStatus;
  approved_by?: string;
  approved_at?: string;
  scheduled_for?: string;
  scheduler_post_id?: string;
  error?: string;
}

export const ASSET_KINDS = ["slide_png", "voice_mp3", "avatar_mp4", "stock_photo"] as const;
export type AssetKind = (typeof ASSET_KINDS)[number];

/**
 * Vendor-neutral origin of an asset. `provider` names the vendor that made or
 * supplied it, such as "elevenlabs", "heygen", "unsplash", "pexels" or "render"
 * for the in-house slide renderer. `kind` names what that provider did, such as
 * "voice", "avatar" or "stock". Both are free strings so a new vendor needs no
 * type change.
 */
export interface AssetSource {
  provider: string;
  kind: string;
}

export interface Asset {
  id: string;
  draft_id: string;
  kind: AssetKind;
  drive_file_id: string;
  source: AssetSource;
  credit?: string;
  ai_generated: boolean;
}

export const STATS_SOURCES = [
  "aggregator",
  "platform_api",
  "csv_import",
  "manual",
  "attribution",
] as const;
export type StatsSource = (typeof STATS_SOURCES)[number];

export interface StatsRecord {
  id: string;
  draft_id: string;
  platform: Platform;
  captured_at: string;
  impressions: number;
  reach: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  dm_shares?: number;
  followers: number;
  persona: Identity;
  topic?: string;
  replies?: number;
  profile_visits?: number;
  clicks?: number;
  /** Never from social APIs; comes from attribution. */
  inbound_leads?: number;
  source: StatsSource;
  /**
   * Names of metric fields this platform or source cannot supply. A missing
   * field is left unset, never written as 0, and listed here.
   */
  missing: string[];
}

export const HISTORY_SOURCES = ["import", "published"] as const;
export type HistorySource = (typeof HISTORY_SOURCES)[number];

export interface HistoryPost {
  id: string;
  identity: Identity;
  platform: Platform;
  posted_at: string;
  url: string;
  text: string;
  summary: string;
  topic: string;
  take_id?: string;
  metrics?: Record<string, number>;
  /** HistoryPost id this post re-runs. */
  rerun_of?: string;
  source: HistorySource;
}

export const NEWS_PROMPT_STATUSES = ["open", "answered", "skipped"] as const;
export type NewsPromptStatus = (typeof NEWS_PROMPT_STATUSES)[number];

export interface NewsPrompt {
  id: string;
  news_url: string;
  headline: string;
  /** 3 to 4 provocative take options. */
  options: string[];
  leon_choice?: string;
  leon_edit?: string;
  status: NewsPromptStatus;
}

export interface CharacterBible {
  identity: Identity;
  want: string;
  obstacle: string;
  tactics: string[];
  pet_peeves: string[];
  hard_opinions: string[];
  contradiction: string;
  signature_phrases: string[];
  never_says: string[];
  voice_id?: string;
  look?: string;
}
