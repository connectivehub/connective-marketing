import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { docCode, drawStory, scene, wrong, type Boxes, type Hundred, type Records, type Story, type Strip } from "../../lib/exhibits/story.ts";

const dir = "skills/craft/charts/examples/story/";
const read = (f: string) => JSON.parse(readFileSync(dir + f, "utf8")) as Story;

describe("exhibits that explain themselves", () => {
  it.each(readdirSync(dir))("draws the example %s inside its frame", (f) => {
    const e = read(f);
    expect(wrong(e)).toEqual([]);
    const s = scene(e);
    for (const m of s.marks) {
      expect(m.x).toBeGreaterThanOrEqual(0);
      expect(m.x + m.w).toBeLessThanOrEqual(440.5);
      expect(m.y + m.h).toBeLessThanOrEqual(s.height);
    }
    for (const w of s.words) expect(w.s).toBeGreaterThanOrEqual(16);
    expect(drawStory(e)).toContain("Source:");
    expect(docCode("x", s)).toContain("claude.Visualize");
  });
  it("draws a strip to scale, so an unchanged part keeps its width", () => {
    const [p1, b1, p2, b2] = scene(read("strip.json")).marks;
    expect(p1!.w).toBeCloseTo(p2!.w, 5);
    expect(b1!.w / b2!.w).toBeCloseTo(4, 5);
  });
  it("draws exactly one square for each of the hundred", () => {
    expect(scene(read("hundred.json")).marks).toHaveLength(100);
    const e = read("hundred.json") as Hundred;
    expect(wrong({ ...e, groups: e.groups.slice(1) })).toEqual([expect.stringContaining("add up to 100")]);
  });
  it("refuses a strip that never says what to look at", () => {
    const e = read("strip.json") as Strip;
    expect(wrong({ ...e, rows: e.rows.map(({ say, ...r }) => r) })).toEqual([expect.stringContaining("Say what to look at")]);
  });
  it("refuses a name that doesn't fit its block, instead of dropping it", () => {
    const e = read("strip.json") as Strip;
    e.rows[1]!.parts[1]!.name = "Baking and cooling and glazing";
    expect(() => scene(e)).toThrow(/doesn't fit its block/);
  });
  it("puts the box that matters at the top right", () => {
    const e = read("boxes.json") as Boxes;
    const m = scene(e).marks, main = m.find((b) => b.name === e.topRight.do)!;
    for (const b of m) {
      expect(main.x).toBeGreaterThanOrEqual(b.x);
      expect(main.y).toBeLessThanOrEqual(b.y);
    }
  });
  it("wants one right record and one wrong one that gets used", () => {
    const e = read("records.json") as Records;
    expect(wrong({ ...e, rows: e.rows.filter((r) => r.tone !== "right") })).toEqual([expect.stringContaining("One record is right")]);
  });
});
