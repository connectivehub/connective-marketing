// The small line that sources a figure on one beat of a Reel.
import type { Storyboard } from "./check.ts";

const numbers = (text: string): string[] => (text.match(/\d[\d,.]*/g) ?? []).map((n) => n.replace(/,/g, "").replace(/\.$/, ""));

export function tagFor({ beats, figures = [] }: Storyboard, index: number): string {
  const inBeat = beats.map((beat) => numbers([beat.say ?? "", ...(beat.words ?? [])].join(" ")));
  const shows = (text: string, here: string[]): boolean => numbers(text).some((n) => here.includes(n));
  // A figure that can't be matched to any beat keeps its source up throughout, so none goes unsourced.
  const sources = figures.filter(({ text }) => shows(text, inBeat[index]!) || !inBeat.some((here) => shows(text, here))).map(({ source }) => source);
  return sources.length ? `Source: ${[...new Set(sources)].join("; ")}` : "";
}
