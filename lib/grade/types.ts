// The result contract of grade-content, shared by the library, the MCP tools and the CLI.
// Capy workers parse these shapes, so a change here is a breaking change for them.

import type { CheckName } from "../guardrails/index.ts";
import type { DraftFormat, Identity, Platform } from "../schemas/types.ts";

/** A past post to compare against. Only the wording is needed; the rest improves the report. */
export interface GradeHistoryPost {
  text: string;
  id?: string;
  url?: string;
  summary?: string;
  topic?: string;
  posted_at?: string;
}

export interface GradeInput {
  text: string;
  platform: Platform;
  identity: Identity;
  format?: DraftFormat;
  topic?: string;
  /** Intended publish date, YYYY-MM-DD. */
  postDate?: string;
  rubric?: string;
  history?: GradeHistoryPost[];
  /** The page bio, checked for TK Ong's fictional disclosure. */
  bio?: string;
  /** Source URLs behind the post's claims. They stand in for the draft notes. */
  links?: string[];
  isPolicyPost?: boolean;
  /**
   * Marks the draft as a divisive take. A divisive post cannot be read off its wording, so it
   * has to be declared. Only a rubric that blocks the divisive category acts on it.
   */
  isDivisive?: boolean;
  /** Ask for the model taste gate. It only runs on a draft that passes Layer 1. */
  layer2?: boolean;
}

export type HardFailCheck =
  | CheckName
  | "repeat"
  | "foreign_interference"
  | "forbidden_topic"
  | "blocked_category";

export interface HardFail {
  check: HardFailCheck;
  reason: string;
}

export type SignalGroup =
  | "x_ranking"
  | "sme_grounding"
  | "platform"
  | "persona"
  | "anti_slop"
  | "repeat"
  | "compliance";

export interface Signal {
  id: string;
  group: SignalGroup;
  /** The rubric's weight. Negative for a penalty. */
  weight: number;
  /** Points added to the total; zero or negative for a penalty. */
  score: number;
  /** The most this signal can add; 0 for a penalty. */
  maxScore: number;
  reason: string;
}

export interface Fix {
  signal: string;
  instruction: string;
  /** 1 clears a hard fail, 2 is a large gain, 3 a small one. */
  priority: 1 | 2 | 3;
}

export interface Layer1 {
  /** 0 to 100. Any hard fail makes it 0, so a violating draft never outranks a clean one. */
  score: number;
  passed: boolean;
  hardFails: HardFail[];
  signals: Signal[];
  fixes: Fix[];
}

export interface Layer2 {
  status: "skipped" | "graded" | "unavailable";
  /** "none" when no model was asked. */
  provider: string;
  model?: string;
  /** Never above the Layer 1 score. */
  score?: number;
  notes?: string;
  fixes?: Fix[];
}

export interface GradeResult {
  rubric: string;
  rubricVersion: string;
  layer1: Layer1;
  layer2?: Layer2;
}
