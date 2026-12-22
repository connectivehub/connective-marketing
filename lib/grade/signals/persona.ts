// A persona's written register. For TK Ong this follows the Text section of
// skills/produce/tk-ong/language.md.

import { ACRONYMS, numbersIn, wordsOf, type Evaluation, type SignalContext } from "./shared.ts";

const CONTRACTION =
  /\b(?:\p{L}+(?:n['’]t|['’](?:re|ve|ll|m|d))|(?:it|that|he|she|there|here|what|let|who|where|how)['’]s)(?![\p{L}])/giu;
const EMOJI = /(?![©®™])\p{Extended_Pictographic}/u;
const HASHTAG_LINE = /^(?:#[\p{L}\p{N}_]+\s*)+$/u;
const CLOSER_MAX_WORDS = 12;

function mechanicsProblem({ text, words, persona }: SignalContext): string | undefined {
  if (/\.{3}|…/.test(text)) return "an ellipsis";
  if (/\?\?|!!/.test(text)) return "doubled punctuation";
  const capitals = words.find((word) => /^\p{Lu}{3,}$/u.test(word) && !ACRONYMS.has(word));
  if (capitals) return `"${capitals}" in all capitals`;
  const slang = persona!.caricature.map((pattern) => pattern.exec(text)?.[0].trim()).find(Boolean);
  return slang ? `"${slang}"` : undefined;
}

export function personaSignals(context: SignalContext): Evaluation[] {
  const { persona, input, text, lines, sentences, hashtags } = context;
  if (!persona?.register) return [];

  const reading = (id: Evaluation["id"], value: number, reason: string, fix: string): Evaluation => ({
    id,
    group: "persona",
    value,
    reason,
    fix,
  });

  const contractions = text.match(CONTRACTION) ?? [];
  // Instagram may carry its hashtags on their own lines at the very end.
  let closingTags = 0;
  for (let index = lines.length - 1; index >= 0 && HASHTAG_LINE.test(lines[index]!); index -= 1) {
    closingTags += lines[index]!.split(/\s+/).length;
  }
  const allowedTags = input.platform === "instagram" ? closingTags : 0;
  const decorated = EMOJI.test(text) || hashtags.length > allowedTags;
  const mechanics = mechanicsProblem(context);
  const { figures, worded } = numbersIn(text);

  const closing = sentences.at(-1) ?? "";
  const brief = wordsOf(closing).length <= CLOSER_MAX_WORDS;
  const asks = closing.endsWith("?") || persona.closers.some((closer) => closing.toLowerCase().startsWith(closer));
  const closer = asks && brief ? 1 : asks || brief ? 0.5 : 0;

  return [
    reading(
      "persona.no_contractions",
      contractions.length === 0 ? 1 : 0,
      contractions.length === 0 ? "No contractions." : `Contractions: ${contractions.join(", ")}.`,
      `Write out in full: ${contractions.join(", ")}.`,
    ),
    reading(
      "persona.no_exclamation",
      text.includes("!") ? 0 : 1,
      text.includes("!") ? "Uses an exclamation mark." : "No exclamation marks.",
      "Replace each exclamation mark with a full stop.",
    ),
    reading(
      "persona.no_emoji_or_hashtags",
      decorated ? 0 : 1,
      decorated ? "Emoji or hashtags in the body." : "No emoji or hashtags in the body.",
      "Remove the emoji and the hashtags from the body.",
    ),
    reading(
      "persona.plain_mechanics",
      mechanics ? 0 : 1,
      mechanics ? `Breaks the plain style: ${mechanics}.` : "Plain style.",
      `Remove ${mechanics}.`,
    ),
    reading(
      "persona.concrete_number",
      figures + worded > 0 ? 1 : 0,
      figures + worded > 0 ? "Gives a number." : "Gives no number or price.",
      "Give one concrete number or price.",
    ),
    reading(
      "persona.closer",
      closer,
      closer === 1 ? "Closes on a short question." : "Does not close on a short question.",
      "Close with a short line such as \"Do you agree?\", \"Share your views.\" or \"Good or not?\"",
    ),
  ];
}
