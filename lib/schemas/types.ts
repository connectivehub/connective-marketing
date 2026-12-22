// The record shapes. SPEC.md ("Data schemas") is the guide to them. Enum values are
// exported as const arrays so code that checks a value reads the same list the types use.

export const PILLARS = ["market", "organisation", "upkeep", "shop"] as const;
export type Pillar = (typeof PILLARS)[number];

// Draft wording, from the table in ARCHITECTURE.md ("Pillars"). Code shows a pillar through
// this table and spells no name anywhere else, so new wording is one edit.
export const PILLAR_NAMES: Record<Pillar, string> = {
  market: "What to buy, what to skip",
  organisation: "Busier is not faster",
  upkeep: "The real cost is upkeep",
  shop: "Running the shop",
};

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

export interface SourceRecord {
  id: string;
  title: string;
  /** Granola or Notion meeting id. Never a client name. */
  meeting_id: string;
  started_at: string;
  off_record: boolean;
  /** When the call was read for takes, even if it gave none. Unset means not read yet. */
  mined_at?: string;
}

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
  pillar?: Pillar;
  /** Position id this take backs. */
  position_id?: string;
  /** Leon's own rewrite. `words` stays the exact quote. */
  edited_words?: string;
  /** HistoryPost id this take re-runs on purpose. */
  rerun_of?: string;
  /** When the weekly judge read it, then its verdict and why. */
  judged_on?: string;
  judge_pass?: boolean;
  judge_reason?: string;
  /** When it went to Leon in a short list. */
  shortlisted_on?: string;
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
  pillar?: Pillar;
  position_id?: string;
  posted_at?: string;
  posted_url?: string;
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
  pillar?: Pillar;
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
  pillar?: Pillar;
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

export const POSITION_STATUSES = ["proposed", "current", "changed", "retired"] as const;
/** Only Leon makes a position `current`. */
export type PositionStatus = (typeof POSITION_STATUSES)[number];

export const POSITION_RESULTS = ["open", "held", "missed", "too_early"] as const;
export type PositionResult = (typeof POSITION_RESULTS)[number];

export interface PositionSource {
  url: string;
  title: string;
  checked_on: string;
}

// What Connective thinks now about one subject. A field the opinion library's position also
// has (lib/opinions/types.ts) keeps the same name, so its positions can be saved as these.
export interface Position {
  id: string;
  pillar: Pillar;
  topic: string;
  tool?: string;
  view: string;
  owner_version?: string;
  sources: PositionSource[];
  prediction?: string;
  status: PositionStatus;
  /** Date of the first take behind it. */
  first_held: string;
  /** Date of the latest take behind it. */
  last_said: string;
  recheck_on?: string;
  /** How the prediction turned out. */
  result: PositionResult;
  /** Position id this one replaces. */
  replaces?: string;
}

export const ANCHOR_KINDS = ["house_note", "issue", "talk", "checklist", "lessons"] as const;
export type AnchorKind = (typeof ANCHOR_KINDS)[number];

/** A big piece kept up to date behind a pillar. */
export interface Anchor {
  id: string;
  kind: AnchorKind;
  title: string;
  pillar?: Pillar;
  edition?: string;
  published_on?: string;
  next_check_on?: string;
  url?: string;
}

/** One saved weekly report. */
export interface ReportRecord {
  id: string;
  week_of: string;
  body: string;
  made_at: string;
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
