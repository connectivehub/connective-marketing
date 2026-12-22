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
  utilityWords: number;
  insults: number;
  hasMedia: number;
}

const CONTRAST = /\b(but|however|instead|most people|nobody|almost|actually|turns out|the thing is|n't)\b/i;
const UTILITY = /\b(how to|steps?|checklist|template|guide|framework|save[sd]? you|takes? \d+|minutes?|before you|avoid|mistake)/i;
const INSULT =
  /\b(idiot|stupid|moron|scum|trash|garbage|pathetic|clown|shut up|losers?|hate you|kill)\b/i;
const ASK_REPLY = /\b(reply|comment|tell me|let me know|drop a|what do you think|your take|which one|agree\?)/i;
const ASK_FOLLOW = /\b(follow|subscribe|bookmark|save this)\b/i;
const SPECIFIC = /\b(\d[\d,.]*(?:%|x|k|m|bn)?|monday|tuesday|wednesday|thursday|friday|saturday|sunday|singapore|july|august|september|october|november|december)\b/gi;
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu;

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

export function extractFeatures(draft: DraftInput): DraftFeatures {
  const posts = draft.posts.map((post) => post.trim()).filter((post) => post.length > 0);
  const whole = posts.join("\n\n");
  const firstPost = posts[0] ?? "";
  const firstLine = firstPost.split(/\n/)[0] ?? "";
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
    links: (whole.match(/https?:\/\/\S+/g) ?? []).length,
    linkInFirstPost: /https?:\/\/\S+/.test(firstPost) ? 1 : 0,
    hashtags: (whole.match(/(^|\s)#\w+/g) ?? []).length,
    mentions: (whole.match(/(^|\s)@\w+/g) ?? []).length,
    emojis: (whole.match(EMOJI) ?? []).length,
    exclamations: (whole.match(/!/g) ?? []).length,
    allCapsWords: allCaps.length,
    shouting: clamp01(allCaps.length / 6),
    asksForReply: ASK_REPLY.test(whole) ? 1 : 0,
    asksForFollow: ASK_FOLLOW.test(whole) ? 1 : 0,
    utilityWords: UTILITY.test(whole) ? 1 : 0,
    insults: INSULT.test(whole) ? 1 : 0,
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
  const clutter = Math.min((Math.max(features.hashtags - 1, 0) * 0.12 + features.links * 0.1) , 0.6);
  return clamp01(1 - sentencePenalty - lengthPenalty - clutter - 0.3 * features.shouting);
}

/** How likely the post is to irritate the people it reaches. */
export function irritation(features: DraftFeatures): number {
  return clamp01(
    0.55 * features.insults +
      0.2 * features.shouting +
      0.15 * Math.min(Math.max(features.hashtags - 2, 0) / 4, 1) +
      0.1 * Math.min(features.exclamations / 5, 1),
  );
}
