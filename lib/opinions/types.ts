// The opinion map has two records. A take is one exact quote from Leon, in the
// shape the take bank already uses. A position is what he thinks now about one
// subject, with the takes behind it. Neither type knows which database keeps
// them: lib/opinions/store.ts is the only place that does.

import type { TakeBankEntry } from "../schemas/types.ts";

export const POSITION_PILLARS = ["market", "organisation", "upkeep", "shop"] as const;
/** Empty when the position is not filed under a pillar yet. */
export type PositionPillar = (typeof POSITION_PILLARS)[number] | "";

export const POSITION_STATUSES = ["proposed", "current", "changed", "retired"] as const;
/** Only Leon turns a position `current`; the library proposes and never promotes. */
export type PositionStatus = (typeof POSITION_STATUSES)[number];

export const VECTOR_TARGETS = ["take", "position"] as const;
export type VectorTarget = (typeof VECTOR_TARGETS)[number];

export interface OpinionPosition {
  id: string;
  pillar: PositionPillar;
  topic: string;
  /** The tool, client or system the subject is, when it is one thing. */
  tool?: string;
  /** What Leon thinks now about the subject. */
  view: string;
  /** Leon's own words for it, when he gave any. */
  owner_version?: string;
  status: PositionStatus;
  /** Date of the first take behind it. */
  first_held: string;
  /** Date of the latest take behind it. */
  last_said: string;
  recheck_on?: string;
  /** Position id this one replaces. */
  replaces?: string;
}

export interface PositionTake {
  position_id: string;
  take_id: string;
  /** How close the take sits to the position's view, 0 to 1. */
  closeness: number;
}

export interface OpinionVector {
  target: VectorTarget;
  target_id: string;
  /** Embedding model name, so a change of model is noticed. */
  model: string;
  /** How many numbers the vector holds. */
  size: number;
  vector: number[];
}

export interface OpinionStore {
  /** Creates whatever is missing, so a fresh file works on first use. */
  init(): Promise<void>;
  /** Saving the same take twice leaves one take. */
  saveTake(take: TakeBankEntry): Promise<void>;
  getTake(id: string): Promise<TakeBankEntry | null>;
  allTakes(): Promise<TakeBankEntry[]>;
  countTakes(): Promise<number>;
  /**
   * A new position is always `proposed`; promoting it is Leon's step. `restore` is
   * for putting an exported position back exactly as it was, never for the library.
   */
  savePosition(position: OpinionPosition, options?: { restore?: boolean }): Promise<void>;
  getPosition(id: string): Promise<OpinionPosition | null>;
  allPositions(): Promise<OpinionPosition[]>;
  /** Puts a take under a position, or moves it there with a new closeness. */
  linkTake(positionId: string, takeId: string, closeness: number): Promise<void>;
  takesForPosition(positionId: string): Promise<PositionTake[]>;
  saveVector(vector: OpinionVector): Promise<void>;
  getVector(target: VectorTarget, targetId: string, model: string): Promise<OpinionVector | null>;
  countVectors(target: VectorTarget): Promise<number>;
  close(): void;
}
