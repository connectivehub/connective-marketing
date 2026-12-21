// Text matching for the guardrail checks. Everything here is pure: the same
// text and terms always give the same answer.

const LETTERS_AND_DIGITS = /[\p{L}\p{N}]+/gu;

/**
 * Lowercases, strips accents and folds compatibility forms (full-width
 * letters), then splits into words. Punctuation, hyphens and spacing never
 * form part of a word, so "Acme's", "ACME" and "A-cme" all yield the word "acme"
 * or its pieces.
 */
export function tokenize(text: string): string[] {
  const folded = text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
  return folded.match(LETTERS_AND_DIGITS) ?? [];
}

/** True when the phrase appears as consecutive whole words. */
export function containsPhrase(tokens: readonly string[], phrase: string): boolean {
  const target = tokenize(phrase);
  if (target.length === 0) return false;
  for (let start = 0; start + target.length <= tokens.length; start++) {
    if (target.every((word, offset) => tokens[start + offset] === word)) return true;
  }
  return false;
}

/**
 * True when the name appears with its words run together or split by spaces
 * and punctuation, such as "Zephyr Holdings", "zephyr-holdings" or "Z e p h y r
 * Holdings". A match must start and end on word boundaries, so a name inside a
 * longer word ("Zephyrology") does not count.
 */
export function containsName(tokens: readonly string[], name: string): boolean {
  const target = tokenize(name).join("");
  if (target.length === 0) return false;
  for (let start = 0; start < tokens.length; start++) {
    let joined = "";
    for (let end = start; end < tokens.length && joined.length < target.length; end++) {
      joined += tokens[end];
      if (joined === target) return true;
    }
  }
  return false;
}
