// What every signal module reads, and the text handling they share. Pure: the same draft
// and rubric always give the same answer.

import { isPolicyPost, type GuardrailDraft } from "../../guardrails/checks.ts";
import { containsPhrase, invisibleIn, stripInvisible, tokenize } from "../../guardrails/text.ts";
import type { PersonaRules, PlatformRules, Rubric, SignalId } from "../rubrics/index.ts";
import type { GradeInput, HardFail, SignalGroup } from "../types.ts";

/** One signal's reading, before the rubric's weight turns it into points. */
export interface Evaluation {
  id: SignalId;
  group: SignalGroup;
  /** 0 to 1: how much of a positive signal is earned, or how much of a penalty applies. */
  value: number;
  reason: string;
  /** What to change to gain the points. */
  fix?: string;
}

/** A hard fail with the edit that clears it. */
export interface Violation extends HardFail {
  instruction: string;
}

export interface SignalContext {
  input: GradeInput;
  rubric: Rubric;
  platform: PlatformRules;
  persona: PersonaRules | undefined;
  /** The draft with LF line endings, trimmed, and without its invisible characters. */
  text: string;
  /** What that took out, as `invisibleIn` names it. */
  invisible: string[];
  /** Non-empty lines, trimmed. */
  lines: string[];
  /** Blocks separated by a blank line. */
  paragraphs: string[];
  /** Sentences of the prose: lines that are only hashtags or a link are left out. */
  sentences: string[];
  words: string[];
  tokens: string[];
  links: string[];
  hashtags: string[];
  /** The draft in the shape the T07 checks read. */
  draft: GuardrailDraft;
  /** True when the post states what an official body did or will do. */
  officialClaim: boolean;
  policy: boolean;
}

const LINK =
  /\b(?:https?:\/\/|www\.)[^\s<>"')\]]+|(?<![@\w.-])(?:[a-z0-9-]+\.)+(?:com|sg|net|org|io|co|ly|me|app)\b(?:\/[^\s<>"')\]]*)?/gi;
const HASHTAG = /(?<![\p{L}\p{N}_&/])#[\p{L}\p{N}_]*\p{L}[\p{L}\p{N}_]*/gu;
const WORD = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;
const LIST_MARKER = /^[ \t]*\d+[.)][ \t]+/gm;

export function withoutLinksAndHashtags(text: string): string {
  return text.replace(LINK, " ").replace(HASHTAG, " ");
}

export function wordsOf(text: string): string[] {
  return withoutLinksAndHashtags(text).match(WORD) ?? [];
}

export function sentencesOf(text: string): string[] {
  return text
    .split("\n")
    .filter((line) => wordsOf(line).length > 0)
    .flatMap((line) => line.split(/(?<=[.!?…])\s+/))
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 0);
}

// A block this small reads at a glance however many sentences it holds.
const GLANCE_CHARS = 200;
const BLOCK_CHARS = 300;
const BLOCK_SENTENCES = 3;

export function isScannable(block: string): boolean {
  return block.length <= GLANCE_CHARS || (block.length <= BLOCK_CHARS && sentencesOf(block).length <= BLOCK_SENTENCES);
}

export function hasQuestion(text: string): boolean {
  return /\?(?=\s|$|["'”’)])/.test(text);
}

const NUMBER_WORD =
  "(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty)";
const PERIOD_OR_COUNT = "(?:hours?|days?|weeks?|months?|years?|lorries|staff|percent)";
const WORDED_NUMBER = new RegExp(
  `\\b${NUMBER_WORD}\\s+${PERIOD_OR_COUNT}\\b|\\b(?:year|month|week|day)\\s+${NUMBER_WORD}\\b`,
  "gi",
);
const FIGURE = /(?:(?:S\$|US\$|\$|RM)\s?)?\d[\d,]*(?:\.\d+)?\s?%?/g;

/** Concrete numbers: `figures` are digits and money, `worded` are spelled out ("two weeks"). */
export function numbersIn(text: string): { figures: number; worded: number } {
  // A numbered list's markers say nothing concrete.
  const prose = withoutLinksAndHashtags(text).replace(LIST_MARKER, "");
  return {
    figures: new Set((prose.match(FIGURE) ?? []).map((figure) => figure.trim())).size,
    worded: prose.match(WORDED_NUMBER)?.length ?? 0,
  };
}

/** The phrases from the list that appear as whole words. */
export function phraseHits(tokens: readonly string[], phrases: readonly string[]): string[] {
  return phrases.filter((phrase) => containsPhrase(tokens, phrase));
}

export function buildContext(input: GradeInput, rubric: Rubric): SignalContext {
  // The guardrails and the length limit get the draft as it would be published.
  const published = input.text.replace(/\r\n?/g, "\n").trim();
  const text = stripInvisible(published).trim();
  const links = (text.match(LINK) ?? []).map((link) => link.replace(/[.,!?;:]+$/, ""));
  const draft: GuardrailDraft = {
    identity: input.identity,
    platform: input.platform,
    body: published,
    ai_label_required: false,
    notes: (input.links ?? []).map((link) => `Source: ${link}`).join("\n"),
  };
  const officialClaim = rubric.compliance.officialClaims.some((pattern) => pattern.test(text));
  return {
    input,
    rubric,
    platform: rubric.platforms[input.platform],
    persona: rubric.personas[input.identity],
    text,
    // The draft as sent, so a byte-order mark the trim removed is still counted.
    invisible: invisibleIn(input.text),
    lines: text.split("\n").map((line) => line.trim()).filter((line) => line.length > 0),
    paragraphs: text.split(/\n\s*\n/).map((block) => block.trim()).filter((block) => block.length > 0),
    sentences: sentencesOf(text),
    words: wordsOf(text),
    tokens: tokenize(text),
    links,
    hashtags: text.replace(LINK, " ").match(HASHTAG) ?? [],
    draft,
    officialClaim,
    policy: isPolicyPost(draft, input.isPolicyPost === true || officialClaim),
  };
}

/** All-caps words that are names or acronyms, not shouting. */
export const ACRONYMS: ReadonlySet<string> = new Set([
  "ACRA", "AI", "AM", "CEO", "CNY", "CPF", "EP", "FICA", "GST", "HDB", "HR", "IRAS", "IT", "LTA",
  "MAS", "MC", "MOM", "MP", "MTI", "NS", "PAP", "PDPA", "PM", "POFMA", "POS", "PR", "SG", "SME",
  "SMES", "UEN", "US",
]);
