import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { draw, problems, TONES, type Columns, type Exhibit, type Quadrant } from "../../lib/exhibits/exhibit.ts";

const dir = "skills/craft/charts/examples/";
const read = (f: string) => JSON.parse(readFileSync(dir + f, "utf8")) as Exhibit;
const stack: Columns = {
  kind: "columns", number: 1, title: "The oven got faster, but the queue stayed the same", measure: "Time to fill one order", unit: "minutes",
  series: [{ name: "Packing", tone: "lead" }, { name: "Baking", tone: "team" }],
  columns: [{ label: "Before", values: [20, 40] }, { label: "After", values: [20, 10] }],
  change: { from: 0, to: 1, label: "−50%" }, source: "Made-up example.",
};

describe("exhibits", () => {
  it.each(readdirSync(dir).filter((f) => f.endsWith(".json")))("draws the example %s", async (f) => {
    const e = read(f);
    expect(problems(e)).toEqual([]);
    const svg = await draw(e);
    expect(svg).toContain(`aria-label="${e.title}"`);
    expect(svg).toContain("Source:");
  });
  it("draws stacks to scale from zero, with the numbers on them", async () => {
    const svg = await draw(stack);
    const heights = [...svg.matchAll(/<path d="M[\d.]+,[\d.]+h[\d.]+v([\d.]+)h-[^"]*" fill="(#\w+)"/g)].map((m) => [Number(m[1]), m[2]]);
    const packing = heights.filter(([, c]) => c === TONES.lead.fill).map(([h]) => h);
    const baking = heights.filter(([, c]) => c === TONES.team.fill).map(([h]) => h as number);
    expect(packing[0]).toBe(packing[1]);
    expect(baking[0]! / baking[1]!).toBeCloseTo(4, 1);
    for (const t of ["60", "30", "−50%"]) expect(svg).toContain(`>${t}</text>`);
  });
  it("keeps text at 16 units or more, which is 12 pixels on a phone", async () => {
    const sizes = [...(await draw(stack)).matchAll(/font-size="(\d+)/g)].map((m) => Number(m[1]));
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(16);
  });
  it("refuses a title that isn't a finding, a missing source and a crowded stack", () => {
    const bad = { ...stack, title: "Order time", source: "", series: Array(5).fill(stack.series[0]), columns: [{ label: "Before", values: [1, 1, 1, 1, 1] }] };
    expect(problems(bad)).toHaveLength(3);
  });
  it("refuses a quadrant when everything sits in one or two corners", () => {
    const q = read("quadrant.json") as Quadrant;
    expect(problems({ ...q, points: q.points.map((p) => ({ ...p, x: 80, y: 80 })) })).toEqual([expect.stringContaining("sorted bar")]);
  });
  it("refuses a waterfall whose steps don't add up", () => {
    const w = read("waterfall.json");
    if (w.kind !== "waterfall") throw new Error("wrong example");
    expect(problems({ ...w, steps: w.steps.map((s) => (s.label === "After" ? { ...s, value: 9 } : s)) })).toHaveLength(1);
  });
});
