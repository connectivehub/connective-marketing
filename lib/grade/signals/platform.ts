// How well the draft fits the platform it is written for. Hard length limits are a T07
// check; this scores the narrower habits held in the rubric's platform rules.

import { isScannable, type Evaluation, type SignalContext } from "./shared.ts";

// A first line that only greets readers. "Dear [someone]," does not count: the X format
// file offers it as a way to open a point.
const GREETING = /^(?:(?:hi|hello)\b[^.!?]{0,40}!?|dear (?:all|friends|readers),?)$/i;

/** The greeting the format asks for, or one it refuses, or undefined when it has none. */
function greetingProblem({ platform, lines }: SignalContext): { reason: string; fix: string } | undefined {
  const { greeting } = platform;
  if (greeting === undefined) return undefined;
  const first = (lines[0] ?? "").toLowerCase();
  const wanted = greeting.line.toLowerCase();
  if (greeting.mode === "required") {
    // The format files put the greeting on a line of its own.
    return first === wanted
      ? undefined
      : { reason: `Does not open with "${greeting.line}".`, fix: `Open with "${greeting.line}" on its own line.` };
  }
  if (!first.startsWith(wanted) && !GREETING.test(first)) return undefined;
  return { reason: "Opens with a greeting.", fix: `Start with the line itself; this format takes no greeting.` };
}

export function platformSignals(context: SignalContext): Evaluation[] {
  const { text, lines, paragraphs, hashtags, platform, input } = context;
  const length = [...text].length;
  const { min, max } = platform.idealChars;
  const fit = length < min ? length / min : length > max ? Math.max(0, 1 - (length - max) / max) : 1;

  const excess = Math.max(0, hashtags.length - platform.maxHashtags);

  const caption = platform.captionLines;
  // A caption is read line by line; other posts paragraph by paragraph.
  const blocks = caption ? lines : paragraphs;
  const short = blocks.filter(isScannable).length / Math.max(1, blocks.length);
  const captionFits = !caption || (lines.length >= caption.min && lines.length <= caption.max);
  const layoutScore = captionFits ? short : short / 2;
  const greetingIssue = greetingProblem(context);
  const layoutIssue = !captionFits
    ? {
        reason: `${lines.length} line(s); a ${input.platform} caption runs ${caption!.min} to ${caption!.max}.`,
        fix: `Lay the caption out in ${caption!.min} to ${caption!.max} short lines.`,
      }
    : short < 1
      ? {
          reason: "Some paragraphs are too long to scan.",
          fix: "Break the text into paragraphs of 1 to 3 sentences with a blank line between.",
        }
      : undefined;
  // A fix names only what is wrong, so a worker applying it leaves alone what already fits.
  const issues = [greetingIssue, layoutIssue].filter((issue) => issue !== undefined);

  return [
    {
      id: "platform.length",
      group: "platform",
      value: fit,
      reason: `${length} characters; ${input.platform} reads best at ${min} to ${max}.`,
      fix: length < min ? `Add about ${min - length} characters of detail.` : `Cut about ${length - max} characters.`,
    },
    {
      id: "platform.hashtags",
      group: "platform",
      value: Math.max(0, 1 - excess / 3),
      reason: `${hashtags.length} hashtag(s); ${input.platform} takes up to ${platform.maxHashtags}.`,
      fix: `Cut ${excess} hashtag(s).`,
    },
    {
      id: "platform.structure",
      group: "platform",
      value: greetingIssue === undefined ? layoutScore : layoutScore / 2,
      reason: issues.map((issue) => issue.reason).join(" ") || "Short paragraphs.",
      fix: issues.map((issue) => issue.fix).join(" "),
    },
  ];
}
