// What a draft's words can tell us, and nothing about who will see it. Every
// number here is read off the text itself, so the same draft always gives the
// same features and the same score.

export interface DraftInput {
  /** One post, or the posts of a thread in order. */
  posts: string[];
  /** True when the post carries an image or video, which the text cannot show. */
  hasMedia?: boolean;
}

export interface DraftFeatures {
  posts: number;
  characters: number;
  words: number;
  firstLineCharacters: number;
  questionInFirstLine: number;
  numberInFirstLine: number;
  contrastInFirstLine: number;
  questionAnywhere: number;
  numbers: number;
  specificWords: number;
  lines: number;
  averageWordsPerSentence: number;
  links: number;
  linkInFirstPost: number;
  hashtags: number;
  mentions: number;
  emojis: number;
  exclamations: number;
  allCapsWords: number;
  shouting: number;
  asksForReply: number;
  asksForFollow: number;
  asksForLike: number;
  utilityWords: number;
  insults: number;
  hasMedia: number;
}

const LINK = /https?:\/\/\S+/g;
const CONTRAST = /\b(but|however|instead|most people|nobody|almost|actually|turns out|the thing is|n't)\b/i;
const UTILITY = /\b(how to|steps?|checklist|template|guide|framework|save[sd]? you|takes? \d+|minutes?|before you|avoid|mistake)/i;
// Every place a listed insult could be. "Hate you" needs a speaker, because "your customers
// will hate you" is a warning about a choice, not abuse.
const MAYBE_INSULT =
  /\b(idiot|stupid|moron|scum|trash|garbage|pathetic|clown|shut up|losers?|(?:i|we)\s+(?:(?:really|so|just|actually|absolutely|fucking)\s+)?hate\s+you|kill\s+(?:yourself|urself|yourselves|you|u))\b/gi;
// Sayings that carry a listed word and insult nobody.
const SET_PHRASES = new RegExp(
  [
    // "Keep it simple, stupid", "It's the economy, stupid"
    String.raw`\bkeep\s+it\s+(?:simple|short)(?:\s+and)?[\s,:;–—-]+stupid\b`,
    String.raw`\bit(?:['’]s|\s+is)\s+the\s+[\w'’-]+(?:\s+[\w'’-]+)?,\s*stupid\b`,
    String.raw`\bstupid[ \t-]+(?:simple|easy|cheap)\b`,
    String.raw`\bno\s+(?:such\s+thing\s+as\s+(?:a\s+)?)?stupid\s+questions?\b`,
    String.raw`\bidiot[ \t-]*proof(?:ed|ing)?\b`,
    String.raw`\bsoap\s+scum\b`,
    String.raw`\bshut\s+up\s+shop\b`,
    String.raw`\bshut\s+up\s+and\s+take\s+my\s+money\b`,
    String.raw`\b(?:can['’]?t|cannot|couldn['’]?t|won['’]?t)\s+shut\s+up\s+about\b`,
    String.raw`\bwinners?\s+(?:and|&|or|vs\.?)\s+losers?\b`,
  ].join("|"),
  "gi",
);
// "Trash" and "garbage" are mostly things people throw out, so they count only where the
// words around them pass judgment. These are read against the text just before the word
// (ending in $) or just after it (starting with ^).
const SENTENCE_START = /(?:^|[.!?\n])\s*$/;
const SENTENCE_END = /^[ \t]*(?:$|[.!?\n])/;
// "is total", "you're", "what a load of". A bare "you" is left out: "what do you trash?"
// is the verb.
const CALLED =
  /(?:\b(?:is|are|was|were|am|be|sounds?|looks?|total|pure|complete|absolute|utter|hot|such|what|you['’]?re|ur|(?:piece|load|pile) of)|\b(?:it|that|this|he|she)['’]s)(?:\s+(?:just|really|so|all|like|literally|actually|basically|totally|completely|absolutely|utterly|a|an|total|pure|complete|absolute|utter|hot))*\s+$/i;
// The verdict has to end there: "is trash." judges something, "is trash day" does not.
const PHRASE_END = /^(?:[ \t]*(?:$|\n|[^\w\s'’-])|[ \t]+(?:[-–—]|(?:and|but|because|if|so|tbh|imo|lol)\b))/i;
// "a trash take". "Trash posts that don't sell" is the verb, so a noun alone is not enough.
const BEFORE_JUDGED = /\b(?:a|an|another|this|that|these|those|your|some|such|is|are|total|pure|complete|absolute|utter|hot)\s+$/i;
const JUDGED = /^[ \t]+(?:advice|takes?|opinions?|ideas?|posts?|content|products?|people|person|humans?)\b/i;
// Opening a sentence, "Trash take on this" cannot be the verb, which would need "the take".
const JUDGED_SINGULAR = /^[ \t]+(?:advice|take|opinion|idea)\b/i;
// "Late payments kill shops" and "don't kill yourself over it" are ordinary talk: only an
// order or a threat counts.
const ORDERED = /(?:(?:^|[.!?,\n])\s*|\b(?:go(?:\s+and)?|just|should|please|pls)\s+)$/i;
const THREATENED =
  /\b(?:i['’]?ll|i will|i['’]?m going to|i am going to|i['’]?m gonna|i am gonna|imma)\s+(?:(?:actually|literally|fucking)\s+)?$/i;
const ASK_REPLY = /\b(reply|comment|tell me|let me know|drop a(?! like\b)|what do you think|your take|which one|agree\?)/i;
// Asking for the like itself. "Like this:" and "like it or not" lead into a point and ask
// for nothing, so a bare "like" is not enough.
const ASK_LIKE = new RegExp(
  [
    // "Like if you agree", "like this post", "like and repost"
    String.raw`(?:^|[.!?\n,:;(&+]|\band\b)\s*like\s+(?:(?:this|the)\s+(?:post|tweet|thread)\b|(?:(?:this|it)\s+)?if\s+(?:you|u|your|this|it|so)\b|(?:(?:this|it)\s+)?(?:and|&|\+)\s+(?:share|repost|retweet|rt|follow|comment|subscribe|bookmark)\b)`,
    // "please like"
    String.raw`\b(?:please|pls|plz)\s+like\b(?!-)`,
    // "smash the like button", "hit like if ..."
    String.raw`\b(?:smash|hit|tap|press)\s+(?:(?:that|the|a)\s+)?like(?:\s+button)?\b(?=[ \t]*(?:$|[.!?,\n]|if\b|and\b|below\b))`,
    // "drop a like", "give it a like"
    String.raw`\b(?:drop|leave|give)\s+(?:(?:this|it|us|me|the post)\s+)?(?:a|your)\s+like\b(?!-)`,
    // "If this helped, like it."
    String.raw`\bif\s+(?:you|this|that)\b[^.!?\n]{0,60},\s*like\s+(?:this|it)(?=\s*(?:$|[.!?\n]))`,
  ].join("|"),
  "i",
);
const ASK_FOLLOW = /\b(follow|subscribe|bookmark|save this)\b/i;
const SPECIFIC = /\b(\d[\d,.]*(?:%|x|k|m|bn)?|monday|tuesday|wednesday|thursday|friday|saturday|sunday|singapore|july|august|september|october|november|december)\b/gi;
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu;

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

export function asksForLike(text: string): boolean {
  return ASK_LIKE.test(text);
}

function isInsult(found: string, before: string, after: string): boolean {
  const word = found.toLowerCase();
  if (word === "trash" || word === "garbage") {
    return (
      (SENTENCE_START.test(before) && (SENTENCE_END.test(after) || JUDGED_SINGULAR.test(after))) ||
      (CALLED.test(before) && PHRASE_END.test(after)) ||
      (BEFORE_JUDGED.test(before) && JUDGED.test(after))
    );
  }
  if (!word.startsWith("kill")) return true;
  return /\s(?:you|u)$/.test(word) ? THREATENED.test(before) : ORDERED.test(before);
}

/**
 * Where each insult sits in `text`. The count and the rewrite both read this, so a rewrite
 * changes only words that were counted.
 */
export function findInsults(text: string): { start: number; end: number }[] {
  // Blanked rather than cut, so a position still holds in the text as written.
  const blank = (hidden: string) => " ".repeat(hidden.length);
  const said = text.replace(LINK, blank).replace(SET_PHRASES, blank);
  return [...said.matchAll(MAYBE_INSULT)]
    .filter(({ 0: found, index }) =>
      // No context pattern looks further back than this, and a long thread stays quick to read.
      isInsult(found, said.slice(Math.max(0, index - 80), index), said.slice(index + found.length)),
    )
    .map(({ 0: found, index }) => ({ start: index, end: index + found.length }));
}

export function extractFeatures(draft: DraftInput): DraftFeatures {
  const posts = draft.posts.map((post) => post.trim()).filter((post) => post.length > 0);
  // A link's address is not something the post says: "/how-to-checklist-2026" must not read
  // as a useful post with a number in it. Links are counted on their own.
  const said = posts.map((post) => post.replace(LINK, "").trim());
  const whole = said.filter((post) => post.length > 0).join("\n\n");
  const firstPost = posts[0] ?? "";
  const firstLine = (said[0] ?? "").split(/\n/)[0] ?? "";
  const words = whole.split(/\s+/).filter((word) => word.length > 0);
  const sentences = whole.split(/[.!?。！？]+\s*/).filter((sentence) => sentence.trim().length > 0);
  const allCaps = words.filter((word) => word.length > 2 && word === word.toUpperCase() && /[A-Z]/.test(word));

  return {
    posts: posts.length,
    characters: whole.length,
    words: words.length,
    firstLineCharacters: firstLine.length,
    questionInFirstLine: firstLine.includes("?") ? 1 : 0,
    numberInFirstLine: /\d/.test(firstLine) ? 1 : 0,
    contrastInFirstLine: CONTRAST.test(firstLine) ? 1 : 0,
    questionAnywhere: whole.includes("?") ? 1 : 0,
    numbers: (whole.match(SPECIFIC) ?? []).length,
    specificWords: clamp01((whole.match(SPECIFIC) ?? []).length / 3),
    lines: whole.split(/\n/).filter((line) => line.trim().length > 0).length,
    averageWordsPerSentence: sentences.length === 0 ? words.length : words.length / sentences.length,
    links: posts.flatMap((post) => post.match(LINK) ?? []).length,
    linkInFirstPost: firstPost.match(LINK) ? 1 : 0,
    hashtags: (whole.match(/(^|\s)#\w+/g) ?? []).length,
    mentions: (whole.match(/(^|\s)@\w+/g) ?? []).length,
    emojis: (whole.match(EMOJI) ?? []).length,
    exclamations: (whole.match(/!/g) ?? []).length,
    allCapsWords: allCaps.length,
    shouting: clamp01(allCaps.length / 6),
    asksForReply: ASK_REPLY.test(whole) ? 1 : 0,
    asksForFollow: ASK_FOLLOW.test(whole) ? 1 : 0,
    asksForLike: asksForLike(whole) ? 1 : 0,
    utilityWords: UTILITY.test(whole) ? 1 : 0,
    // Read post by post, as the rewrite does, so nothing is counted that it cannot find. The joined
    // text runs posts together and cuts links out, and both change the words around a match.
    insults: posts.some((post) => findInsults(post).length > 0) ? 1 : 0,
    hasMedia: draft.hasMedia ? 1 : 0,
  };
}

/** A hook strong enough to stop a thumb: a question, a number, or a turn. */
export function hookStrength(features: DraftFeatures): number {
  const shortFirstLine = features.firstLineCharacters > 0 && features.firstLineCharacters <= 100 ? 1 : 0;
  return clamp01(
    0.3 * features.questionInFirstLine +
      0.3 * features.numberInFirstLine +
      0.25 * features.contrastInFirstLine +
      0.15 * shortFirstLine,
  );
}

/** How much a reader gets for their time. */
export function valueStrength(features: DraftFeatures): number {
  return clamp01(0.45 * features.specificWords + 0.35 * features.utilityWords + 0.2 * features.questionAnywhere);
}

/** How easy the post is to read at speed. */
export function readability(features: DraftFeatures): number {
  const sentencePenalty = Math.min(Math.abs(features.averageWordsPerSentence - 12) / 24, 1);
  const lengthPenalty = features.characters > 900 ? 0.4 : features.characters > 600 ? 0.2 : 0;
  // No term for links: X weighs opening one and publishes no penalty for carrying one.
  const clutter = Math.min(Math.max(features.hashtags - 1, 0) * 0.12, 0.6);
  return clamp01(1 - sentencePenalty - lengthPenalty - clutter - 0.3 * features.shouting);
}

/** How likely the post is to irritate the people it reaches. */
export function irritation(features: DraftFeatures): number {
  return clamp01(
    0.55 * features.insults +
      0.2 * features.shouting +
      0.15 * Math.min(Math.max(features.hashtags - 2, 0) / 4, 1) +
      0.1 * Math.min(features.exclamations / 5, 1) +
      // Small on purpose: X's negative weights are large enough that this already outweighs
      // the like it asks for.
      0.02 * features.asksForLike,
  );
}
