import { describe, expect, it } from "vitest";
import { effects } from "../../lib/reels/sound.ts";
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
});
