// Text matching for the guardrail checks. Everything here is pure: the same
// text and terms always give the same answer.

const LETTERS_AND_DIGITS = /[\p{L}\p{N}]+/gu;

// Characters a reader never sees and odd spaces a keyboard rarely types, often carried in by
// text pasted out of an AI tool. The list is from instagram-agent-skill (MIT): see
// scripts/ig-tools/NOTICE. The first group keeps what an emoji needs: a flag's tag letters,
// and the joiner inside a family or a job emoji.
const HIDDEN =
  /(\u{1F3F4}[\u{E0020}-\u{E007E}]+\u{E007F}|(?<=\p{Extended_Pictographic}[\uFE0F\u{1F3FB}-\u{1F3FF}]?)\u200D(?=\p{Extended_Pictographic}))|([\u00AD\u061C\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF\u{E0000}-\u{E007F}])|([\u00A0\u2002\u2003\u2007\u2009\u202F])/gu;

/** Deletes what can't be seen, and turns an odd space into a plain one. */
export function stripInvisible(text: string): string {
  return text.replace(HIDDEN, (_, emoji: string | undefined, unseen: string | undefined) => emoji ?? (unseen === undefined ? " " : ""));
}

/** What stripInvisible would change, as "U+200B x2", in the order first met. */
export function invisibleIn(text: string): string[] {
  const counts = new Map<string, number>();
  for (const [found, emoji] of text.matchAll(HIDDEN)) {
    if (emoji !== undefined) continue;
    const code = `U+${found.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}`;
    counts.set(code, (counts.get(code) ?? 0) + 1);
  }
  return [...counts].map(([code, count]) => `${code} x${count}`);
}

/**
 * The text as written, and as it looks when that differs. A word check reads both: only the
 * clean one finds a word with a hidden character inside it, and only the raw one still has
 * the break where a hidden character stands between two words.
 */
export function readings(text: string): string[] {
  const clean = stripInvisible(text);
  return clean === text ? [text] : [text, clean];
}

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
