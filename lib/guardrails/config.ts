import type { Platform } from "../schemas/types.ts";

// Hard character limits per platform, counted in Unicode code points. Correct
// these here, not in the checks. Null means no limit is enforced yet.
export const PLATFORM_CHAR_LIMITS: Record<Platform, number | null> = {
  linkedin: 3000,
  x: 280,
  instagram: 2200,
  threads: 500,
  facebook: 63206,
  youtube_shorts: 5000,
  substack: null,
  substack_notes: null,
};

// Hype words, matched as whole words or phrases, case-insensitive. Spellings
// common in Singapore (colour, organise, analyse) are not listed; British -ise
// forms of a banned word are, because they are the same word.
export const BANNED_TERMS: readonly string[] = [
  "delve",
  "delves",
  "delved",
  "delving",
  "leverage",
  "leverages",
  "leveraged",
  "leveraging",
  "utilize",
  "utilizes",
  "utilized",
  "utilizing",
  "utilise",
  "utilises",
  "utilised",
  "utilising",
  "facilitate",
  "facilitates",
  "facilitated",
  "facilitating",
  "synergy",
  "synergies",
  "transformation",
  "transformations",
  "game changer",
  "game changers",
  "gamechanger",
  "gamechangers",
];

export const EM_DASH = "—";

// Words that mark a post as policy or government content for the POFMA and
// election checks. A caller can also mark a post explicitly.
export const POLICY_KEYWORDS: readonly string[] = [
  "government",
  "minister",
  "ministry",
  "policy",
  "policies",
  "parliament",
  "election",
  "elections",
  "legislation",
  "pofma",
];

// How TK Ong states a rule of his own shop (skills/produce/tk-ong/language.md), so
// the "policy" in it is not a government one. Only this wording is set aside: "our
// policy" or "the policy" can mean the country's.
export const TK_ONG_SHOP_RULE = /\bmy\s+policy\s+is\b/gi;

// Phrases that claim real qualifications, clients or results. A TK Ong post
// must never contain them, because he is a made-up character. A
// review flag is cheaper than a claim slipping through.
export const TK_ONG_REAL_CLAIM_PATTERNS: readonly RegExp[] = [
  /\b(my|our)\s+(real\s+)?clients?\b/i,
  /\b(certified|licensed|chartered|qualified)\b/i,
  /\b(MBA|PhD|CFA|CPA|ACCA)\b/,
  /\bI\s+(helped|grew|saved|made)\s+\d/i,
  /\bI\s+(?:helped|grew|saved|made)\b[^.!?]{0,24}?\b\d[\d,.]*\s*(?:%|percent|x\b|k\b|m\b|million|billion|clients?|firms?|companies|businesses|shops?)/i,
  /\bI\s+(?:helped|grew|saved|made|earned)\b[^.!?]{0,16}?(?:S\$|US\$|\$|RM|£)\s?\d/i,
];

// Leon's standing rule, 25 Dec 2026: a made-up character or story never says it is fiction,
// unless he asks for it. It never says it is real either. A bio says who makes the page.
export const MAKER_BYLINE = /\bConnective Labs\b/i;
export const SAYS_FICTION =
  /\b(fiction|fictional|fictionali[sz]ed|fictitious|not a real person|not a true story|made[- ]up (character|person|story))\b/i;
export const SAYS_REAL =
  /\b(true stor(y|ies)|true events|real[- ]life|real (person|people|stor(y|ies)|clients?|customers?)|(really|actually) happened)\b/i;

export interface GuardrailConfig {
  /** Client names that must never appear in publishable text. */
  clientBlocklist: string[];
  /** Inclusive ISO dates (YYYY-MM-DD) during which policy posts are flagged. */
  electionPeriod?: { start: string; end: string };
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Reads the guardrail settings from environment variable names. Values live in
 * the host's environment settings, never in the repository.
 */
export function loadGuardrailConfig(
  env: Record<string, string | undefined>,
): GuardrailConfig {
  const clientBlocklist = (env.GUARDRAIL_CLIENT_BLOCKLIST ?? "")
    .split(",")
    .map((name) => name.trim())
    .filter((name) => name.length > 0);

  const start = env.ELECTION_PERIOD_START?.trim() ?? "";
  const end = env.ELECTION_PERIOD_END?.trim() ?? "";
  if (start === "" && end === "") return { clientBlocklist };
  if (start === "" || end === "") {
    throw new Error("ELECTION_PERIOD_START and ELECTION_PERIOD_END must be set together");
  }
  if (!ISO_DATE.test(start) || !ISO_DATE.test(end)) {
    throw new Error("ELECTION_PERIOD_START and ELECTION_PERIOD_END must be YYYY-MM-DD");
  }
  return { clientBlocklist, electionPeriod: { start, end } };
}
