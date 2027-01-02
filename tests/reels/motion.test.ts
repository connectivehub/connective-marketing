import { describe, expect, it } from "vitest";
import { checkMotion, PACES, sceneSeconds, wordStarts, type MotionScene } from "../../lib/reels/motion.ts";
import example from "../../video/example/motion.json" with { type: "json" };
import { colours, recolour } from "../../video/src/reel/lottie.ts";
import tick from "../../video/src/reel/lottie/tick.json" with { type: "json" };
import { track } from "../../video/src/reel/gsap.ts";

const scene = (more: Partial<MotionScene> = {}): MotionScene => ({
  name: "one",
  seconds: 2,
  words: ["A", "parcel"],
  acts: ["drop", "flip", "draw", "pop", "spin"].map((kind, i) => ({ word: i % 2, kind, parts: [`a${i}`, `b${i}`, `c${i}`] })),
  keys: [["a", "b", "c"], ["a", "b", "c"], ["a", "b", "c"]],
  solid: true,
  ...more,
});
const failed = (more: Partial<MotionScene>, pace: keyof typeof PACES = "quick") => checkMotion({ pace, scenes: [scene(more)] }).filter(({ ok }) => !ok).map(({ rule }) => rule);

describe("the motion rules", () => {
  it("pass a scene that keeps them, and the example in the repo", () => {
    expect(failed({})).toEqual([]);
    expect(checkMotion(example as Parameters<typeof checkMotion>[0]).filter(({ ok }) => !ok)).toEqual([]);
  });
  it("catch the same kind of move twice, a word where little happens, and too few parts", () => {
    expect(failed({ acts: [...scene().acts, { word: 0, kind: "drop", parts: ["z"] }] })).toEqual(["repeats"]);
    expect(failed({ words: ["A", "parcel", "lands"], seconds: 2 })).toContain("words");
    expect(failed({ acts: scene().acts.map((act) => ({ ...act, parts: ["same"] })) })).toEqual(["parts"]);
  });
  it("ask for less in a long scene at the steady pace than at the quick one", () => {
    expect(failed({ seconds: 3.9 }, "quick")).toEqual(["keys", "kinds"]);
    expect(failed({ seconds: 3.9 }, "steady")).toEqual([]);
  });
  it("say when a scene ends before its last word can rest, and when too little is solid", () => {
    expect(failed({ seconds: 1.2 }, "steady")).toEqual(["time"]);
    expect(failed({ solid: false })).toEqual(["solid"]);
  });
  it("space words by pace", () => {
    expect(wordStarts(3, "steady")).toEqual([0.06, 0.48, 0.9]);
    expect(sceneSeconds(5, "steady")).toBeGreaterThan(sceneSeconds(5, "quick"));
  });
});

describe("a GSAP track", () => {
  const make = () =>
    track({ x: 0, y: 5 }, (tl, s) => {
      tl.to(s, { x: 10, duration: 0.5, ease: "back.out(1.7)" }, 0).to(s, { x: 4, duration: 0.5, ease: "elastic.out(1,0.4)" }, 0.6).to(s, { y: 0, duration: 1 }, 0.2);
    });
  it("gives a frame the same numbers alone, played up to, or gone back to", () => {
    const played = make();
    // GSAP hangs its own notes on the object, so only the numbers are compared.
    const on = (run: ReturnType<typeof make>, frame: number) => (({ x, y }) => ({ x, y }))(run.at(frame));
    const frames = Array.from({ length: 40 }, (_, frame) => on(played, frame));
    for (const frame of [0, 7, 19, 25, 39]) {
      expect(on(make(), frame)).toEqual(frames[frame]);
      expect(on(played, frame)).toEqual(frames[frame]);
    }
    expect(frames[0]).toEqual({ x: 0, y: 5 });
  });
});

describe("a Lottie file", () => {
  it("is recoloured without changing the original", () => {
    const before = JSON.stringify(tick);
    expect(colours(tick)).toContain("#091426");
    expect(colours(recolour(tick, { "#091426": "#ff6b35" }))).not.toContain("#091426");
    expect(colours(recolour(tick, { "#091426": "#ff6b35" }))).toContain("#ff6b35");
    expect(JSON.stringify(tick)).toBe(before);
  });
});
