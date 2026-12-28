// The timing every Reel shares. Everything runs off the frame number, so two renders match.
import { Easing, interpolate } from "remotion";

const held = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 0 to 1, slowing as it arrives. */
export const ease = (frame: number, from: number, length = 10): number =>
  interpolate(frame, [from, from + length], [0, 1], { ...held, easing: Easing.out(Easing.cubic) });

/** 0 to 1 with a small overshoot: a thing landing with weight. */
export const land = (frame: number, from: number, length = 10): number =>
  interpolate(frame, [from, from + length], [0, 1], { ...held, easing: Easing.out(Easing.back(1.7)) });

export const mix = (t: number, from: number, to: number): number => from + (to - from) * t;

/** Two or three words at a time, never running from one clause into the next. */
export const chunks = (line: string): string[] =>
  line.split(/(?<=[.,:?!])\s+/).flatMap((clause) => {
    const words = clause.split(/\s+/).filter(Boolean);
    const out: string[] = [];
    while (words.length > 0) out.push(words.splice(0, words.length === 4 ? 2 : 3).join(" "));
    return out;
  });
