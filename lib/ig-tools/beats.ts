// Turns a Reel script into a timed beat sheet before anybody records it. Ported from
// skills/ig-reel/beats.py in instagram-agent-skill (MIT): see scripts/ig-tools/NOTICE.
// The timings come from a word count at a speaking rate, so they plan an edit and don't
// replace timing a take.

import { stripInvisible } from "../guardrails/text.ts";

/** "About 2.5 a second", from skills/produce/infographic-reels. */
export const DEFAULT_WPM = 150;
const HOOK_SECONDS = 3;
const MAX_BEAT_SECONDS = 4;
/** Beats in a row with no number and no name before it's worth saying. */
const ABSTRACT_RUN = 3;

const WORD = /[A-Za-z0-9$%'’-]+/g;
const SENTENCE = /[^.!?]+[.!?]*/g;
/**
 * A figure, a price, or a capitalised word, which is usually a name. A word that opens a line
 * or a sentence is capitalised whatever it is, so it doesn't count.
 */
export const CONCRETE = /\$\s?\d|\b\d[\d,.]*\b|(?<!(?:^|[.!?]["'”’)]?\s)["'“‘(]?)\b[A-Z][a-z]{2,}\b/m;
const STOPWORDS = new Set(
  ("the a an and or but if of to in on for with that this it is are was were be been you your i my me we " +
    "our they them he she so just not no do did does have has had will can at as by from out up off one all").split(" "),
);

export interface Beat {
  n: number;
  start: number;
  seconds: number;
  words: number;
  text: string;
  label: "" | "HOOK" | "MID" | "END" | "HOOK/END";
  flags: string[];
}

export interface BeatSheet {
  wpm: number;
  target: number | null;
  seconds: number;
  words: number;
  beats: Beat[];
  notes: string[];
}

/** "S$18,000" is one word when it's said, so it's one word here. */
function wordsOf(text: string): string[] {
  return (text.replace(/(?<=\d),(?=\d)/g, "").match(WORD) ?? []).filter((word) => /[A-Za-z0-9]/.test(word));
}

const round = (value: number): number => Math.round(value * 100) / 100;

/** One line is one beat. A paragraph too long to be one is broken where its sentences end. */
function splitBeats(script: string, perSecond: number): string[] {
  const seconds = (text: string): number => wordsOf(text).length / perSecond;
  return script.split("\n").map((line) => line.trim()).filter(Boolean).flatMap((line) => {
    if (seconds(line) <= MAX_BEAT_SECONDS * 1.5) return [line];
    const beats: string[] = [];
    let held = "";
    for (const sentence of (line.match(SENTENCE) ?? []).map((part) => part.trim()).filter(Boolean)) {
      const joined = `${held} ${sentence}`.trim();
      if (held && seconds(joined) > MAX_BEAT_SECONDS) {
        beats.push(held);
        held = sentence;
      } else held = joined;
    }
    return held ? [...beats, held] : beats;
  });
}

/** Undefined when the script holds no words. */
export function beatSheet(script: string, options: { wpm?: number; target?: number } = {}): BeatSheet | undefined {
  const wpm = options.wpm ?? DEFAULT_WPM;
  const perSecond = wpm / 60;
  const lines = splitBeats(stripInvisible(script), perSecond).filter((line) => wordsOf(line).length > 0);
  if (lines.length === 0) return undefined;

  // Every time comes from a count of whole words, so adding beats up can't lose one.
  let spoken = 0;
  const beats: Beat[] = lines.map((text, index) => {
    const words = wordsOf(text).length;
    const beat: Beat = { n: index + 1, start: round(spoken / perSecond), seconds: round(words / perSecond), words, text, label: "", flags: [] };
    spoken += words;
    return beat;
  });
  const total = spoken / perSecond;
  const first = beats[0]!;
  const last = beats.at(-1)!;

  for (const beat of beats) if (beat.n === 1 || beat.start + beat.seconds <= HOOK_SECONDS) beat.label = "HOOK";
  last.label = last.label === "HOOK" ? "HOOK/END" : "END";
  const middle = beats.find((beat) => !beat.label && beat.start <= total / 2 && total / 2 < beat.start + beat.seconds);
  if (middle) middle.label = "MID";

  const notes: string[] = [];
  if (first.seconds > HOOK_SECONDS) {
    first.flags.push(`hook runs ${first.seconds.toFixed(1)}s, past the ${HOOK_SECONDS}s mark`);
    notes.push(`Beat 1 takes ${first.seconds.toFixed(1)}s to say. Cut it to ${Math.floor(HOOK_SECONDS * perSecond)} words or fewer.`);
  }
  if (!CONCRETE.test(first.text)) notes.push("Beat 1 has no number and no name in it. Give the viewer something they can check.");

  const long = beats.filter((beat) => beat.seconds > MAX_BEAT_SECONDS);
  for (const beat of long) beat.flags.push(`${beat.seconds.toFixed(1)}s on one beat`);
  if (long.length > 0) {
    notes.push(`Past ${MAX_BEAT_SECONDS}s: beat ${long.map(({ n }) => n).join(", ")}. Split the line, or change what's on screen while it's said.`);
  }

  let run = 0;
  for (const beat of beats) {
    run = CONCRETE.test(beat.text) ? 0 : run + 1;
    if (run === ABSTRACT_RUN) {
      notes.push(`Beats ${beat.n - ABSTRACT_RUN + 1}-${beat.n} have nothing concrete in them. Put a number, a name or a price in one of them.`);
    }
  }

  // Does the last line hand the viewer back to the first one?
  if (beats.length > 1) {
    // "meter's" hands the viewer back to "meter".
    const meaningful = (text: string): string[] =>
      wordsOf(text).map((word) => word.toLowerCase().replace(/['’]s$/, "")).filter((word) => !STOPWORDS.has(word));
    const opening = new Set(meaningful(first.text));
    const echoed = [...new Set(meaningful(last.text))].filter((word) => opening.has(word)).sort();
    notes.push(
      echoed.length > 0
        ? `Loop: the last beat repeats "${echoed.slice(0, 3).join(", ").replace(/(\d)(?=(\d{3})+\b)/g, "$1,")}" from beat 1.`
        : "No loop: the last beat shares no word with beat 1. Echo one.",
    );
  }

  if (options.target !== undefined) {
    const { target } = options;
    const over = total - target;
    const words = Math.floor(Math.abs(spoken - (target * wpm) / 60));
    if (Math.abs(over) <= target * 0.1) notes.push(`On target: ${total.toFixed(1)}s against ${target}s.`);
    else if (over > 0) notes.push(`${over.toFixed(1)}s over the ${target}s target. Cut about ${words} words.`);
    else notes.push(`${(-over).toFixed(1)}s under the ${target}s target. Add up to ${words} words, or keep it short.`);
  }

  return { wpm, target: options.target ?? null, seconds: round(total), words: spoken, beats, notes };
}

const timecode = (seconds: number): string => {
  const tenths = Math.round(seconds * 10);
  return `${Math.floor(tenths / 600)}:${((tenths % 600) / 10).toFixed(1).padStart(4, "0")}`;
};

export function showBeats(sheet: BeatSheet): string {
  const head = `BEAT SHEET · ${sheet.words} words · ~${sheet.seconds.toFixed(1)}s at ${sheet.wpm} wpm${sheet.target === null ? "" : ` · target ${sheet.target}s`}`;
  const rule = Math.max(head.length, 72);
  return [
    head,
    "=".repeat(rule),
    ...sheet.beats.flatMap((beat) => [
      `  ${timecode(beat.start)}  ${beat.seconds.toFixed(1).padStart(4)}s  ${beat.label.padEnd(9)}${beat.text}`,
      ...beat.flags.map((flag) => `${" ".repeat(26)}^ ${flag}`),
    ]),
    "-".repeat(rule),
    ...sheet.notes.map((note) => `  - ${note}`),
  ].join("\n");
}
