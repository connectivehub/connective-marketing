import { describe, expect, it } from "vitest";
import type { Storyboard } from "../../lib/reels/check.ts";
import { effects, overlayFileCues, readWavPcm, synthEffects } from "../../lib/reels/sound.ts";
import { tagFor } from "../../lib/reels/tag.ts";
import { chunks } from "../../video/src/reel/moves.ts";

describe("captions", () => {
  it("never run from one clause into the next", () => {
    expect(chunks("It found the quote. Signed and stamped.")).toEqual(["It found", "the quote.", "Signed and stamped."]);
  });
});

describe("effects", () => {
  it("make the same file twice, as long as the video", () => {
    const cues = [{ at: 0.5, kind: "slap" as const }];
    expect(effects(cues, 2).equals(effects(cues, 2))).toBe(true);
    expect(effects(cues, 2)).toHaveLength(44 + 2 * 48_000 * 2);
  });

  it("round-trips wav pcm and overlays at a timestamp", () => {
    const cues = [{ at: 0, kind: "pop" as const }];
    const bed = synthEffects([], 1);
    const clip = synthEffects([{ at: 0, kind: "clunk" as const }], 0.05);
    const mixed = overlayFileCues(bed, [{ at: 0, samples: clip }]);
    const energy = mixed.slice(100, 500).reduce((sum, s) => sum + Math.abs(s), 0);
    expect(energy).toBeGreaterThan(0);
    const { samples } = readWavPcm(effects(cues, 1));
    expect(samples.length).toBe(48_000);
  });
});

describe("the source line", () => {
  const figure = (text: string, source: string) => ({ text, source, url: "https://example.com", checked_on: "2026-12-28" });
  const beat = (words: string[]) => ({ from: 0, to: 2, see: "x", layout: "x", words });
  const board = (more: Partial<Storyboard>): Storyboard =>
    ({ id: "x", seconds: 6, hook: { line: "x", question: "x" }, answer_from: 4, sound: {}, beats: [beat(["S$20,800"]), beat(["76%"]), beat(["Example"])], ...more });

  it("shows each figure's source while that figure is up", () => {
    const two = board({ figures: [figure("S$20,800 a year", "A"), figure("76% of teams", "B")] });
    expect([0, 1, 2].map((i) => tagFor(two, i))).toEqual(["Source: A", "Source: B", ""]);
  });
  it("still says example when real and made-up figures mix", () => {
    const mixed = board({ made_up: true, figures: [figure("76%", "B")] });
    expect([1, 2].map((i) => tagFor(mixed, i))).toEqual(["Source: B", "Example"]);
  });
  it("keeps a source it can't place on every beat", () => {
    expect(tagFor(board({ figures: [figure("half", "C")] }), 2)).toBe("Source: C");
  });
});
