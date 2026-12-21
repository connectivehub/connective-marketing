// Local, deterministic text handling shared by the history importer and the
// repeat check. Words come from the guardrails tokeniser, so every script it
// accepts counts here too. No model, no embeddings service, no network.

import { tokenize } from "../guardrails/text.ts";

const LINK = /https?:\/\/\S+/g;
const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
const SCRIPT_RUN =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]+|[^\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]+/gu;

/**
 * De-duplication key for a post: scheme, host, path without a trailing slash and
 * query, so the same post exported twice or from two tools matches. The fragment
 * never changes which post a URL opens, so it is dropped.
 */
export function normaliseUrl(rawUrl: string): string {
  const url = new URL(rawUrl.trim());
  const path = url.pathname.replace(/\/+$/, "");
  return `${url.protocol}//${url.host}${path}${url.search}`;
}

/**
 * A run of CJK characters carries no spaces, so one run is one token: split it
 * into characters, or two rewordings of the same sentence would never overlap.
 * Latin and other runs stay whole words.
 */
function splitScripts(token: string): string[] {
  if (!CJK.test(token)) return [token];
  const runs = token.match(SCRIPT_RUN) ?? [token];
  return runs.flatMap((run) => (CJK.test(run) ? [...run] : [run]));
}

/** Links are dropped first: a shortlink or a tracking tail says nothing about wording. */
function words(text: string): string[] {
  return tokenize(text.replace(LINK, " ")).flatMap(splitScripts);
}

export function textTokens(text: string): Set<string> {
  return new Set(words(text));
}

/** Jaccard similarity of two token sets, 0 to 1. Same text is 1, unrelated text near 0. */
export function textSimilarity(left: string, right: string): number {
  const a = textTokens(left);
  const b = textTokens(right);
  if (a.size === 0 || b.size === 0) return 0;
  const [small, large] = a.size <= b.size ? [a, b] : [b, a];
  let shared = 0;
  for (const token of small) if (large.has(token)) shared += 1;
  return shared / (a.size + b.size - shared);
}

/** True when two topics share a word after normalisation, e.g. "hiring" and "hiring practices". */
export function topicsOverlap(left: string, right: string): boolean {
  const a = textTokens(left);
  const b = textTokens(right);
  for (const token of a) if (b.has(token)) return true;
  return false;
}
