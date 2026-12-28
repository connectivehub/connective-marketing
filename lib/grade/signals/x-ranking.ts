// Text traits that invite the actions X ranks on. The weight table and its sources are in
// rubrics/x-weights.ts; reading a trait off the wording is this grader's heuristic.

import {
  ACRONYMS,
  hasQuestion,
  isScannable,
  sentencesOf,
  wordsOf,
  type Evaluation,
  type SignalContext,
} from "./shared.ts";

const STANCE =
  /\b(?:i think|in my view|my view|my suggestion|my policy|i do not|i don['’]t|it is better|better to|not worth|no point|agree|good or not|i disagree|versus|vs|real cost)\b/i;
const CONTRAST = /\b(?:but|does not mean|is not|are not|rather than|instead of|real cost|very hard)\b/i;
const CLAIM = /\b(?:is|are|not|cannot|never|better|beats|costs?|means?)\b/i;
const INVITATION = /^(?:share your views|tell me|let me know|what would you|how do you)\b/i;
const ACTION =
  /^(?:ask|check|write|put|set|do|keep|count|pay|chase|review|try|start|stop|tell|show|call|sit|make|get|give|list|sign)\b/i;
const ACTION_CUE = /\b(?:my suggestion|here is|here are|how to|before you)\b/i;
const LIST_ITEM = /^(?:\d+[.)]|[-*•])\s+/;
const GREETING = /^(?:hi|hello|dear)\b[^.!?]{0,40},?$/i;
const GENERIC_OPENER = /^(?:in today|in the|as a|have you ever|let['’]s talk|so,|here['’]s)/i;
const CONCRETE_HOOK = /\d|\$|%|\?|\b(?:not|no|never|cannot|one|two|three)\b/i;

function replyChain({ text }: SignalContext): Evaluation {
  const stance = STANCE.test(text);
  const question = hasQuestion(text);
  return {
    id: "x.reply_chain",
    group: "x_ranking",
    value: (stance ? 0.5 : 0) + (question ? 0.5 : 0),
    reason: `${stance ? "Takes a side" : "Takes no clear side"} and ${question ? "asks something" : "asks nothing"}.`,
    fix: "State a view a reader could disagree with (\"I think\", \"It is better to\") and ask about it.",
  };
}

function replyPrompt({ text, sentences, persona }: SignalContext): Evaluation {
  const closing = sentences.at(-1) ?? "";
  const invites =
    closing.endsWith("?") ||
    INVITATION.test(closing) ||
    (persona?.closers ?? []).some((closer) => closing.toLowerCase().startsWith(closer));
  const value = invites ? 1 : hasQuestion(text) ? 0.5 : 0;
  const reasons: Record<number, string> = {
    1: "Ends on a question or an invitation.",
    0.5: "Asks a question, but not at the end.",
    0: "Gives the reader nothing to answer.",
  };
  return {
    id: "x.reply_prompt",
    group: "x_ranking",
    value,
    reason: reasons[value]!,
    fix: "End on one real question the reader can answer from their own business.",
  };
}

function share({ text, sentences }: SignalContext): Evaluation {
  const quotable = sentences.some((sentence) => {
    const length = wordsOf(sentence).length;
    return length >= 5 && length <= 16 && sentence.endsWith(".") && CLAIM.test(sentence);
  });
  const contrast = CONTRAST.test(text);
  return {
    id: "x.share",
    group: "x_ranking",
    value: (quotable ? 0.6 : 0) + (contrast ? 0.4 : 0),
    reason: `${quotable ? "Has" : "Has no"} short line that stands alone, ${contrast ? "with" : "without"} a contrast.`,
    fix: "Add one short line that states the lesson and its turn, such as \"X is cheap. Y is the real cost.\"",
  };
}

function save({ lines, sentences }: SignalContext): Evaluation {
  const listed = lines.filter((line) => LIST_ITEM.test(line)).length >= 2;
  const cues = sentences.filter(
    (sentence) =>
      !sentence.endsWith("?") &&
      !INVITATION.test(sentence) &&
      (ACTION.test(sentence) || ACTION_CUE.test(sentence)),
  ).length;
  const value = listed || cues >= 2 ? 1 : cues === 1 ? 0.7 : 0;
  return {
    id: "x.save",
    group: "x_ranking",
    value,
    reason: value > 0 ? "Gives the reader something to do or keep." : "Gives the reader nothing to keep.",
    fix: "Add a step the reader can use tomorrow, or a short numbered checklist.",
  };
}

function dwellHook({ lines, paragraphs }: SignalContext): Evaluation {
  const first = lines.find((line) => !GREETING.test(line)) ?? "";
  const opening = sentencesOf(first)[0] ?? first;
  const short = opening.length <= 90 ? 0.4 : opening.length <= 140 ? 0.2 : 0;
  const concrete = CONCRETE_HOOK.test(opening) ? 0.3 : 0;
  const plain = opening !== "" && !GENERIC_OPENER.test(opening) ? 0.3 : 0;
  // Blank lines or single line breaks both break up a long post.
  const scannable = paragraphs.every(isScannable) || (lines.length > 1 && lines.every(isScannable));
  const hook = short + concrete + plain;
  return {
    id: "x.dwell_hook",
    group: "x_ranking",
    value: 0.7 * hook + (scannable ? 0.3 : 0),
    reason: `${hook >= 0.99 ? "Strong" : "Weak"} first line; ${scannable ? "easy" : "hard"} to scan.`,
    fix: "Open with a short, concrete first line (a price, a number or a flat claim) and keep paragraphs to 3 sentences.",
  };
}

function externalLink({ links, platform, input }: SignalContext): Evaluation {
  const penalised = links.length > 0 && platform.penalisesLinks;
  return {
    id: "x.external_link",
    group: "x_ranking",
    value: penalised ? 1 : 0,
    reason: penalised ? `A link sits in the ${input.platform} post itself.` : "No costly link.",
    fix: "Take the link out of the post; put it in the first reply or the bio.",
  };
}

function hashtagStuffing({ hashtags, words }: SignalContext): Evaluation {
  const count = hashtags.length;
  const stuffed = count > 3 || (count === 3 && words.length < 15);
  return {
    id: "x.hashtag_stuffing",
    group: "x_ranking",
    value: stuffed ? 1 : 0,
    reason: stuffed ? `${count} hashtags on ${words.length} words.` : "No hashtag stuffing.",
    fix: "Cut the hashtags to one.",
  };
}

/** Three or more capitalised words in a row, at least two of them not acronyms. */
function shouts(text: string): boolean {
  let run: string[] = [];
  for (const word of [...wordsOf(text), ""]) {
    if (/^\p{Lu}{2,}$/u.test(word)) {
      run.push(word);
      continue;
    }
    if (run.length >= 3 && run.filter((entry) => !ACRONYMS.has(entry)).length >= 2) return true;
    run = [];
  }
  return false;
}

function engagementBait({ text, rubric }: SignalContext): Evaluation {
  const found = rubric.engagementBait.map((pattern) => pattern.exec(text)?.[0]).filter(Boolean);
  const shouting = shouts(text);
  const problems = [...found.map((match) => `"${match}"`), ...(shouting ? ["all-caps shouting"] : [])];
  return {
    id: "x.engagement_bait",
    group: "x_ranking",
    value: problems.length > 0 ? 1 : 0,
    reason: problems.length > 0 ? `Engagement bait: ${problems.join(", ")}.` : "No engagement bait.",
    fix: `Remove ${problems.join(", ")}; ask a real question instead.`,
  };
}

export function xRankingSignals(context: SignalContext): Evaluation[] {
  if (context.input.platform !== "x") return [];
  return [replyChain, replyPrompt, share, save, dwellHook, externalLink, hashtagStuffing, engagementBait].map(
    (signal) => signal(context),
  );
}
