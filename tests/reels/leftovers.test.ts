import { describe, expect, it } from "vitest";
import { framesToCompare, leftovers } from "../../lib/reels/leftovers.ts";

const frame = (draw: (x: number, y: number) => number) => Uint8Array.from({ length: 60 * 90 }, (_, i) => draw(i % 60, Math.floor(i / 60)));
const clean = frame((x) => 20 + x);

describe("leftovers", () => {
  it("finds a piece of an old line, and says where", () => {
    const stuck = frame((x, y) => (x >= 30 && x < 42 && y >= 48 && y < 54 ? 240 : 20 + x));
    expect(leftovers(stuck, clean, 60)).toEqual([{ x: 30, y: 48 }, { x: 36, y: 48 }]);
  });
  it("lets compression noise through", () => {
    expect(leftovers(frame((x, y) => 20 + x + ((x * 7 + y * 13) % 17) - 8), clean, 60)).toEqual([]);
  });
  it("won't compare two sizes", () => {
    expect(() => leftovers(clean.slice(60), clean, 60)).toThrow("pixels");
  });
  it("looks inside every beat, never on a cut", () => {
    expect(framesToCompare([{ from: 0, to: 2.6 }, { from: 2.6, to: 3.2 }], 30)).toEqual([12, 42, 72, 75, 90, 93]);
  });
});
