// Local, deterministic text handling shared by the history importer and the
// repeat check. No model, no embeddings service, no network.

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

/** Lowercase, accent-free words only: punctuation, hashtags and shortlinks go. */
export function normaliseText(text: string): string {
  return text
    .replace(/https?:\/\/\S+/g, " ")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function textTokens(text: string): Set<string> {
  const normalised = normaliseText(text);
  if (normalised === "") return new Set();
  return new Set(normalised.split(" "));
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
