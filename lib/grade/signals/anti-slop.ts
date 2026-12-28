// Wording that reads as machine-written or as feed filler. Em dashes and the T07 banned
// words are hard fails already, so they are not counted again here.

import { phraseHits, wordsOf, type Evaluation, type SignalContext } from "./shared.ts";

// Hits at which a counted penalty reaches its full weight.
const FULL_PENALTY_HITS = 3;
const STACK_LENGTH = 3;

function hasSentenceStack(sentences: readonly string[]): boolean {
  let run = 0;
  for (const sentence of sentences) {
    run = wordsOf(sentence).length === 1 ? run + 1 : 0;
    if (run === STACK_LENGTH) return true;
  }
  return false;
}

export function antiSlopSignals({ text, invisible, tokens, sentences, rubric, persona }: SignalContext): Evaluation[] {
  const { cliches, clichePatterns, broOpeners, buzzwords } = rubric.antiSlop;
  const cliched = [
    ...phraseHits(tokens, cliches),
    ...clichePatterns.map((pattern) => pattern.exec(text)?.[0]).filter((match) => match !== undefined),
  ].map((match) => `"${match}"`);
  const opener = broOpeners.map((pattern) => pattern.exec(text)?.[0].trim()).find(Boolean);
  const stacked = hasSentenceStack(sentences);
  const hollow = phraseHits(tokens, [...buzzwords, ...(persona?.buzzwords ?? [])]).map((word) => `"${word}"`);

  const reading = (id: Evaluation["id"], value: number, reason: string, fix: string): Evaluation => ({
    id,
    group: "anti_slop",
    value,
    reason,
    fix,
  });

  return [
    reading(
      "slop.cliche",
      Math.min(1, cliched.length / FULL_PENALTY_HITS),
      cliched.length > 0 ? `AI cliché: ${cliched.join(", ")}.` : "No AI cliché.",
      `Say it in plain words instead of ${cliched.join(", ")}.`,
    ),
    reading(
      "slop.bro_opener",
      opener ? 1 : 0,
      opener ? `Feed filler: "${opener}".` : "No feed filler.",
      `Cut "${opener}" and start with the fact.`,
    ),
    reading(
      "slop.sentence_stack",
      stacked ? 1 : 0,
      stacked ? "Stacks one-word sentences." : "No stacked fragments.",
      "Join the one-word sentences into one plain sentence.",
    ),
    reading(
      "slop.buzzwords",
      Math.min(1, hollow.length / FULL_PENALTY_HITS),
      hollow.length > 0 ? `Buzzwords: ${hollow.join(", ")}.` : "No buzzwords.",
      `Replace ${hollow.join(", ")} with what actually happens.`,
    ),
    reading(
      "slop.invisible",
      invisible.length > 0 ? 1 : 0,
      invisible.length > 0 ? `Invisible characters or odd spaces: ${invisible.join(", ")}.` : "No invisible characters.",
      "Take them out: `node scripts/ig-tools/strip.ts <file> --write`.",
    ),
  ];
}
