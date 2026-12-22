import type { Identity, Platform } from "../../schemas/types.ts";
import type { XSignalId } from "./x-weights.ts";

export type SignalId =
  | XSignalId
  | "sme.concrete_number"
  | "sme.local_context"
  | "sme.generic_advice"
  | "platform.length"
  | "platform.hashtags"
  | "platform.structure"
  | "persona.no_contractions"
  | "persona.no_exclamation"
  | "persona.no_emoji_or_hashtags"
  | "persona.plain_mechanics"
  | "persona.concrete_number"
  | "persona.closer"
  | "slop.cliche"
  | "slop.bro_opener"
  | "slop.sentence_stack"
  | "slop.buzzwords"
  | "repeat.history"
  | "compliance.tk_ong_disclosure";

export interface PlatformRules {
  /** The length band that scores full marks, in characters. */
  idealChars: { min: number; max: number };
  maxHashtags: number;
  /** Whether a link in the post itself costs points here. */
  penalisesLinks: boolean;
  /** For a short caption under media: how many lines it should run to. */
  captionLines?: { min: number; max: number };
}

export interface PersonaRules {
  /** Score the written register: the persona.* signals. */
  register: boolean;
  /** Phrases the character never says. Each is a hard fail through the T07 never_says check. */
  neverSays: string[];
  /** Words that only cost points. */
  buzzwords: string[];
  /** Subjects the character never writes about. Each is a hard fail. */
  forbiddenTopics: { topic: string; terms: string[] }[];
  /** Phrases that count as a closing question without a question mark. */
  closers: string[];
  /** Openers and particles the written register bans. */
  caricature: RegExp[];
  /** When true, grading fails unless a bio is supplied to check for the fictional disclosure. */
  requireDisclosureBio: boolean;
}

export interface Rubric {
  name: string;
  /** Bump on any change to weights, lists or rules, so two scores can be compared. */
  version: string;
  description: string;
  /** Positive weights share out 100 points; negative weights are points taken off. */
  weights: Record<SignalId, number>;
  platforms: Record<Platform, PlatformRules>;
  repeat: {
    mode: "hard_fail" | "penalty";
    /** Similarity from which a draft is warned it is close, under the repeat threshold. */
    nearThreshold: number;
  };
  layer2: {
    /** A draft under this Layer 1 score is not worth a judge call. */
    minScore: number;
  };
  antiSlop: {
    cliches: string[];
    clichePatterns: RegExp[];
    broOpeners: RegExp[];
    buzzwords: string[];
  };
  engagementBait: RegExp[];
  grounding: {
    /** Matched as whole words, any case. */
    localTerms: string[];
    /** Matched exactly, so "MOM" the ministry is not "mom". */
    localAcronyms: string[];
    genericTerms: string[];
  };
  compliance: {
    foreignFraming: RegExp[];
    politicsTerms: string[];
    /** Statements of what an official body did or will do, which need a source. */
    officialClaims: RegExp[];
  };
  personas: Partial<Record<Identity, PersonaRules>>;
}
