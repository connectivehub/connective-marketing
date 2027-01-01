// The files of one week, and the release that leaves the private folder. SPEC.md explains them.

export const CHANNELS = ["linkedin", "x", "instagram", "tiktok"] as const;
export type Channel = (typeof CHANNELS)[number];

export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Day = (typeof DAYS)[number];

export interface Claim {
  /** The figure or phrase, exactly as the post has it. */
  text: string;
  source: string;
  /** YYYY-MM-DD, the day someone last opened the source and saw it there. */
  checked_on: string;
}

export interface VideoSpec {
  kind: "infographic" | "drama";
  /** Where the finished video goes, inside the week's folder. */
  file: string;
  /** A reel.py inside the week's folder. When it's there, video/reel/reel.py draws the video and Remotion isn't used. */
  script?: string;
  /** A storyboard.json inside the week's folder, with its scenes.tsx beside it. Remotion draws it as a Reel. */
  storyboard?: string;
  /** What the Remotion composition needs. Every string in it is treated as published text. */
  props: Record<string, unknown>;
}

/** One side of a hook test: two videos that differ only in their first three seconds. */
export interface HookVariant {
  /** The same for both sides, and never used again. */
  test: string;
  /** "a" is the hook we use today. "b" is the one on trial. */
  variant: "a" | "b";
  /** The kind of hook, from infographic-reels/hooks.md or the outlier research. */
  kind: string;
  /** The first line, as the viewer reads or hears it. */
  line: string;
}

export interface Piece {
  id: string;
  channel: Channel;
  purpose: string;
  /** What the post says, in one plain sentence. */
  point: string;
  /** What it's about, for the index of the work. Never published. */
  topics?: string[];
  /** What it rests on: what Leon said and when, or the real event. For the judge, never published. */
  basis?: string;
  /** The one case, story or comparison it leans on. An example is only ever used once. */
  example?: string;
  /** The file holding the exact words of the post. */
  text: string;
  day: Day;
  /** HH:MM, Singapore time. */
  time: string;
  video?: VideoSpec;
  claims?: Claim[];
  illustrative?: boolean;
  story?: boolean;
  /** Sharp on purpose. Needs its proof and a reply ready. One a week at most. */
  hot?: { proof: string; reply: string };
  ai_label?: boolean;
  sensitive?: boolean;
  hook?: HookVariant;
}

export interface Week {
  id: string;
  source: string;
  pieces: Piece[];
}

export interface FrozenPiece {
  id: string;
  channel: Channel;
  day: Day;
  time: string;
  ai_label: boolean;
  sensitive: boolean;
  hot: boolean;
  text_sha256: string;
  file?: string;
  file_sha256?: string;
}

export interface Batch {
  week: string;
  pieces: FrozenPiece[];
  fingerprint: string;
}

export interface Approval {
  fingerprint: string;
  /** Leon's own words. */
  said: string;
  at: string;
  dropped: string[];
  /** Why he dropped a post, by its id, when he said. */
  reasons?: Record<string, string>;
  /** Sensitive posts he said yes to by name. */
  sensitive: string[];
  /** The Monday these posts start from, YYYY-MM-DD. */
  start: string;
  /** True for a trial: the posts reach Buffer as drafts, which never post themselves. */
  rehearsal?: boolean;
}

/** One approved post, as it stands in the public repo. */
export interface ReleasedPost {
  id: string;
  channel: Channel;
  due_at: string;
  ai_label: boolean;
  text: string;
  text_sha256: string;
  video?: string;
  video_sha256?: string;
}

/** All that leaves the private folder: approved posts, and nothing about the rest. */
export interface Release {
  week: string;
  rehearsal: boolean;
  posts: ReleasedPost[];
}

export interface Sent {
  id: string;
  channel: Channel;
  post_id: string;
  due_at: string;
}
