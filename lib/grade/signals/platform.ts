// How well the draft fits the platform it is written for. Hard length limits are a T07
// check; this scores the narrower habits held in the rubric's platform rules.

import { isScannable, type Evaluation, type SignalContext } from "./shared.ts";

export function platformSignals({ text, lines, paragraphs, hashtags, platform, input }: SignalContext): Evaluation[] {
  const length = [...text].length;
  const { min, max } = platform.idealChars;
  const fit = length < min ? length / min : length > max ? Math.max(0, 1 - (length - max) / max) : 1;

  const excess = Math.max(0, hashtags.length - platform.maxHashtags);

  const caption = platform.captionLines;
  // A caption is read line by line; other posts paragraph by paragraph.
  const blocks = caption ? lines : paragraphs;
  const short = blocks.filter(isScannable).length / Math.max(1, blocks.length);
  const captionFits = !caption || (lines.length >= caption.min && lines.length <= caption.max);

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
      value: captionFits ? short : short / 2,
      reason: !captionFits
        ? `${lines.length} line(s); a ${input.platform} caption runs ${caption!.min} to ${caption!.max}.`
        : short === 1
          ? "Short paragraphs."
          : "Some paragraphs are too long to scan.",
      fix: !captionFits
        ? `Lay the caption out in ${caption!.min} to ${caption!.max} short lines.`
        : "Break the text into paragraphs of 1 to 3 sentences with a blank line between.",
    },
  ];
}
