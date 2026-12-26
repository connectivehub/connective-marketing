// The score: X's weight for each action, multiplied by our estimate of the
// chance a reader takes it, added up. X publishes no chances for a draft, so
// every chance below is an assumption, written out where it can be read and
// argued with. The score says which of these chances a draft is good at, not what
// X will do with it.

import {
  asksForLike,
  extractFeatures,
  findInsults,
  hookStrength,
  irritation,
  readability,
  valueStrength,
  type DraftFeatures,
  type DraftInput,
} from "./features.ts";
import { ACTION_WEIGHTS, ACTION_WEIGHT_BY_KEY, WEIGHTS_SOURCE } from "./weights.ts";

/** Our guesses, per action, in one place. Nothing here is X's. */
export const CHANCE_MODEL = {
  favorite: { base: 0.012, quality: 0.06, asks: 0.01 },
  reply: { base: 0.002, quality: 0.012, asks: 0.022 },
  retweet: { base: 0.002, quality: 0.012 },
  quote: { base: 0.001, quality: 0.006 },
  share: { base: 0.0015, quality: 0.008 },
  share_via_dm: { base: 0.0008, quality: 0.004, utility: 0.006 },
  share_via_copy_link: { base: 0.0002, quality: 0.0015, utility: 0.003 },
  click: { base: 0.02, quality: 0.05, link: 0.02 },
  open_link: { base: 0.0, quality: 0.03, link: 0.02 },
  profile_click: { base: 0.005, quality: 0.02, thread: 0.01 },
  follow_author: { base: 0.0005, quality: 0.003, asks: 0.002 },
  photo_expand: { base: 0.0, quality: 0.02, media: 0.06 },
  not_interested: { base: 0.005, irritation: 0.03 },
  mute_author: { base: 0.002, irritation: 0.02 },
  block_author: { base: 0.0008, irritation: 0.008 },
  report: { base: 0.0005, irritation: 0.004 },
} as const;

/**
 * Where a draft lands on the 0-100 dial. The weighted sum is measured against our
 * own baseline, the chances of a featureless draft, so a plain post sits near the
 * bottom of the dial and a good one climbs it.
 */
export const SCORE_DIAL = { middle: 0.09, spread: 0.055 } as const;

export interface ActionEstimate {
  key: string;
  about: string;
  weight: number;
  /** Our estimate of the chance a reader takes this action. Not X's figure. */
  chance: number;
  /** The chance our model gives a draft with none of the features, the zero point. */
  baseline: number;
  /** Then the weight times how far the chance sits above that baseline. */
  contribution: number;
}

export interface ScoreFix {
  suggestion: string;
  /** Points on the 0-100 dial that applying it here would add. */
  gain: number;
  /** The same improvement in the weighted sum, which still moves where the dial is pinned. */
  sumGain: number;
  /** The draft with the change made, so the caller can see what it means. */
  after: DraftInput;
}

export interface ScoreResult {
  score: number;
  weightedSum: number;
  actions: ActionEstimate[];
  features: DraftFeatures;
  fixes: ScoreFix[];
  notes: string[];
  weights: typeof WEIGHTS_SOURCE;
}

export class ScoreXInputError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = "ScoreXInputError";
  }
}

/** The chance an action gets with none of the features: the zero point of the dial. */
function baselineOf(key: string): number {
  const entry = (CHANCE_MODEL as Record<string, { base?: number }>)[key];
  return entry?.base ?? 0;
}

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function dial(weightedSum: number): number {
  const { middle, spread } = SCORE_DIAL;
  return Math.round(1000 / (1 + Math.exp(-(weightedSum - middle) / spread))) / 10;
}

export function parseDraft(value: unknown): DraftInput {
  // Bare text goes through the same cleaning and limits as { text }.
  const draft = typeof value === "string" ? { text: value } : value;
  if (typeof draft !== "object" || draft === null) throw new ScoreXInputError("invalid_draft", "the draft must be text or an object");
  const record = draft as Record<string, unknown>;
  const posts = Array.isArray(record.posts)
    ? record.posts
    : typeof record.text === "string"
      ? [record.text]
      : undefined;
  if (posts === undefined) throw new ScoreXInputError("invalid_draft", "the draft needs text or posts");
  // A Windows caller's line endings are the same post, and must score and count the same.
  const cleaned = posts.map((post) => (typeof post === "string" ? post.replace(/\r\n?/g, "\n").trim() : ""));
  if (cleaned.length === 0 || cleaned.every((post) => post === "")) {
    throw new ScoreXInputError("empty_draft", "the draft is empty");
  }
  if (cleaned.length > 50) throw new ScoreXInputError("too_many_posts", "a thread is at most 50 posts");
  if (cleaned.some((post) => post.length > 4000)) throw new ScoreXInputError("post_too_long", "a post is at most 4000 characters");
  return { posts: cleaned.filter((post) => post !== ""), hasMedia: record.hasMedia === true };
}

function weightedSumOf(features: DraftFeatures): { actions: ActionEstimate[]; sum: number } {
  const quality =
    0.45 * hookStrength(features) + 0.35 * valueStrength(features) + 0.2 * readability(features);
  const q = clamp01(quality);
  const n = irritation(features);
  const model = CHANCE_MODEL;

  const chanceOf: Record<string, number> = {
    favorite: model.favorite.base + model.favorite.quality * q + model.favorite.asks * features.asksForLike,
    reply: model.reply.base + model.reply.quality * q + model.reply.asks * features.asksForReply,
    retweet: model.retweet.base + model.retweet.quality * q,
    quote: model.quote.base + model.quote.quality * q,
    share: model.share.base + model.share.quality * q,
    share_via_dm: model.share_via_dm.base + model.share_via_dm.quality * q + model.share_via_dm.utility * features.utilityWords,
    share_via_copy_link:
      model.share_via_copy_link.base +
      model.share_via_copy_link.quality * q +
      model.share_via_copy_link.utility * features.utilityWords,
    click: model.click.base + model.click.quality * q + model.click.link * features.linkInFirstPost,
    open_link: model.open_link.base + model.open_link.quality * q + model.open_link.link * Math.min(features.links, 1),
    profile_click: model.profile_click.base + model.profile_click.quality * q + model.profile_click.thread * (features.posts > 1 ? 1 : 0),
    follow_author: model.follow_author.base + model.follow_author.quality * q + model.follow_author.asks * features.asksForFollow,
    photo_expand: model.photo_expand.base + model.photo_expand.quality * q + model.photo_expand.media * features.hasMedia,
    not_interested: model.not_interested.base + model.not_interested.irritation * n,
    mute_author: model.mute_author.base + model.mute_author.irritation * n,
    block_author: model.block_author.base + model.block_author.irritation * n,
    report: model.report.base + model.report.irritation * n,
  };

  const actions = ACTION_WEIGHTS.map((action) => {
    const chance = Math.round(clamp01(chanceOf[action.key] ?? 0) * 10000) / 10000;
    const baseline = Math.round(clamp01(baselineOf(action.key)) * 10000) / 10000;
    return {
      key: action.key,
      about: action.about,
      weight: action.weight,
      chance,
      baseline,
      contribution: Math.round(action.weight * (chance - baseline) * 10000) / 10000,
    };
  });

  return { actions, sum: actions.reduce((total, action) => total + action.contribution, 0) };
}

const FIX_LABELS = {
  hashtags_down: "Cut the post down to one hashtag.",
  hashtags_up: "Add one hashtag a builder would follow.",
  ask_reply: "End with a question that invites a reply.",
  no_like_ask: "Stop asking for likes: X weighs a like lightly and a complaint far more heavily.",
  shorter_first_line: "Put the point in a first line short enough to read at a glance.",
  no_insult: "Drop the insult: it costs report and mute weight.",
  no_shouting: "Stop shouting in capitals.",
  thread: "Break the long post into a thread.",
  media: "Add an image or video; the text cannot stand in for one.",
} as const;

interface Candidate {
  suggestion: string;
  after: DraftInput;
}

// A stand-in is the same part of speech as the insult it replaces, or the sentence around it
// stops reading as one. Each starts with a consonant, so an "an" in front has to become "a".
// A counted phrase such as "I really hate you" keeps its other words: only the word here changes.
const CALMER_WORDS: Record<string, string> = {
  idiot: "beginner",
  moron: "beginner",
  clown: "beginner",
  loser: "beginner",
  losers: "beginners",
  stupid: "wrong",
  scum: "wrong",
  pathetic: "weak",
  trash: "noise",
  garbage: "noise",
  "shut up": "be quiet",
  hate: "blame",
  kill: "stop",
};
const SWAPPABLE_WORD = new RegExp(String.raw`\b(${Object.keys(CALMER_WORDS).join("|")})\b`, "i");

/** `word` in the capitals of `original`, so a sentence still opens with one. */
function inCaseOf(original: string, word: string): string {
  if (original === original.toUpperCase()) return word.toUpperCase();
  return original.charAt(0) === original.charAt(0).toUpperCase() ? word.charAt(0).toUpperCase() + word.slice(1) : word;
}

/** A counted insult as it should read instead. */
function calmer(insult: string): string {
  return insult.replace(SWAPPABLE_WORD, (word) => {
    // "Stop yourself" is not a sentence anyone would write, so an order against oneself differs.
    const atSelf = word.toLowerCase() === "kill" && /(self|selves)$/i.test(insult);
    return inCaseOf(word, atSelf ? "tire" : CALMER_WORDS[word.toLowerCase()]!);
  });
}

function withoutInsults(text: string): string {
  // Last first, so the positions still to be replaced do not move.
  return findInsults(text).reduceRight((rewritten, { start, end }) => {
    const before = rewritten.slice(0, start).replace(/\ban(?=\s+["'“‘]?$)/i, (article) => inCaseOf(article, "a"));
    return before + calmer(rewritten.slice(start, end)) + rewritten.slice(end);
  }, text);
}

/** Deterministic ways to improve a draft, each measured by scoring it again. */
function candidateFixes(draft: DraftInput, features: DraftFeatures): Candidate[] {
  const candidates: Candidate[] = [];
  const posts = [...draft.posts];
  const first = posts[0] ?? "";
  const offer = (label: keyof typeof FIX_LABELS, change: Partial<DraftInput>) =>
    candidates.push({ suggestion: FIX_LABELS[label], after: { ...draft, ...change } });

  if (features.hashtags > 1) {
    let seen = 0;
    const trimmed = posts.map((post) =>
      post
        .replace(/(^|\s)#\w+/g, (tag) => (seen++ === 0 ? tag : ""))
        .replace(/[ \t]{2,}/g, " ")
        .trim(),
    );
    offer("hashtags_down", { posts: trimmed.filter((post) => post !== "") });
  }
  if (features.hashtags === 0 && /\b(tools?|tips?|notes?|guide)\b/i.test(first)) {
    offer("hashtags_up", { posts: [`${first.replace(/\s+$/, "")}\n\n#buildinpublic`, ...posts.slice(1)] });
  }
  if (features.asksForReply === 0) {
    offer("ask_reply", { posts: [first.replace(/\s+$/, "") + "\n\nWhat would you add?", ...posts.slice(1)] });
  }
  if (features.asksForLike === 1) {
    // Sentence by sentence, so the rest of the post stays as written.
    const without = posts
      .map((post) => post.split(/(?<=[.!?\n])/).filter((part) => !asksForLike(part)).join("").trim())
      .filter((post) => post !== "");
    if (without.length > 0) offer("no_like_ask", { posts: without });
  }
  if (features.firstLineCharacters > 100) {
    const cut = first.slice(0, 100);
    const boundary = cut.lastIndexOf(" ");
    const shorter = boundary > 40 ? cut.slice(0, boundary) : cut;
    offer("shorter_first_line", { posts: [`${shorter.trim()}\n${first.slice(shorter.length).trim()}`, ...posts.slice(1)] });
  }
  if (features.insults === 1) {
    offer("no_insult", { posts: posts.map(withoutInsults) });
  }
  if (features.shouting > 0) {
    offer("no_shouting", {
      posts: posts.map((post) => post.replace(/\b[A-Z]{3,}\b/g, (word) => word[0] + word.slice(1).toLowerCase())),
    });
  }
  if (features.posts === 1 && features.characters > 500) {
    const chunks: string[] = [];
    let rest = first;
    while (rest.length > 280) {
      const cut = rest.lastIndexOf(" ", 280);
      const at = cut > 100 ? cut : 280;
      chunks.push(rest.slice(0, at).trim());
      rest = rest.slice(at).trim();
    }
    if (rest !== "") chunks.push(rest);
    if (chunks.length > 1) offer("thread", { posts: chunks });
  }
  if (features.hasMedia === 0) {
    offer("media", { hasMedia: true });
  }
  return candidates;
}

export function scoreDraft(value: unknown): ScoreResult {
  const draft = parseDraft(value);
  const features = extractFeatures(draft);
  const { actions, sum } = weightedSumOf(features);
  const score = dial(sum);

  const fixes: ScoreFix[] = [];
  for (const candidate of candidateFixes(draft, features)) {
    const next = weightedSumOf(extractFeatures(candidate.after)).sum;
    const sumGain = Math.round((next - sum) * 10000) / 10000;
    // Ranked on the sum, not the dial, so a draft pinned at 0 still gets its best move.
    if (sumGain <= 0) continue;
    fixes.push({
      suggestion: candidate.suggestion,
      gain: Math.round((dial(next) - score) * 10) / 10,
      sumGain,
      after: candidate.after,
    });
  }
  fixes.sort((left, right) => right.sumGain - left.sumGain);

  const positive = actions.filter((action) => action.weight > 0).sort((left, right) => right.contribution - left.contribution);
  const neutral = actions.filter((action) => action.weight === 0);
  const negative = actions.filter((action) => action.weight < 0).sort((left, right) => left.contribution - right.contribution);

  return {
    score,
    weightedSum: Math.round(sum * 10000) / 10000,
    actions: [...positive, ...neutral, ...negative],
    features,
    fixes: fixes.slice(0, 3),
    notes: [
      "The chances are estimates we work out from the text, not figures X publishes for a draft, so the score, contributions and gains built on them are estimates too.",
      `Weights: ${ACTION_WEIGHTS.length} actions from ${WEIGHTS_SOURCE.repository} at ${WEIGHTS_SOURCE.commit.slice(0, 7)}, ${WEIGHTS_SOURCE.licence}.`,
      "Not known here: who sees the post, the follower graph, reply and report history, video retention, timing, and the account's own standing.",
    ],
    weights: WEIGHTS_SOURCE,
  };
}

export { ACTION_WEIGHT_BY_KEY };
