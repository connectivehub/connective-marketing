// Draws a report exhibit in the house style: Vega-Lite makes the plot, and a
// plain frame adds the finding, the measure, the note and the source.
import * as vega from "vega";
import * as vl from "vega-lite";

export type Tone = "lead" | "leadLight" | "team" | "teamLight" | "quiet" | "alert";
export interface Frame {
  number: number;
  title: string;
  measure: string;
  unit: string;
  note?: string;
  source: string;
}
export interface Columns extends Frame {
  kind: "columns";
  series: { name: string; tone: Tone; aside?: string }[];
  columns: { label: string; values: number[] }[];
  limit?: { value: number; label: string };
  change?: { from: number; to: number; label: string };
  rows?: { label: string; values: string[]; strong?: boolean }[];
}
export interface Bars extends Frame {
  kind: "bars";
  items: { label: string; value: number }[];
  highlight?: string;
  suffix?: string;
}
export interface Waterfall extends Frame {
  kind: "waterfall";
  steps: { label: string; value: number; total?: boolean }[];
  highlight?: string;
}
export interface Quadrant extends Frame {
  kind: "quadrant";
  x: { name: string; low: string; high: string };
  y: { name: string; low: string; high: string };
  corners: { topLeft: string; topRight: string; bottomLeft: string; bottomRight: string };
  points: { name: string; x: number; y: number }[];
  highlight?: string;
}
export type Exhibit = Columns | Bars | Waterfall | Quadrant;

export const TONES: Record<Tone, { fill: string; ink: string }> = {
  lead: { fill: "#0B2545", ink: "#FFFFFF" },
  leadLight: { fill: "#5B84B1", ink: "#FFFFFF" },
  team: { fill: "#6F7B89", ink: "#FFFFFF" },
  teamLight: { fill: "#C9D1DA", ink: "#0B1626" },
  quiet: { fill: "#E4E9EF", ink: "#0B2545" },
  alert: { fill: "#FF6B35", ink: "#0B1626" },
};
const INK = "#0B1626";
const SOFT = "#5D6878";
const LINE = "#B8C1CC";
export const WIDTH = 440;
const PAD = 8;
const SIZE = 16;

/** Splits text into lines that fit, using a rough width per letter. */
export function wrap(text: string, width: number, size: number, bold = false): string[] {
  const fit = Math.floor(width / (size * (bold ? 0.545 : 0.5)));
  const lines: string[] = [];
  for (const word of text.split(/\s+/)) {
    const last = lines.at(-1);
    if (last !== undefined && `${last} ${word}`.length <= fit) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

/** Everything wrong with an exhibit before it's drawn. An empty list means it can go. */
export function problems(e: Exhibit): string[] {
  const out: string[] = [];
  if (!/[a-z] [a-z]/i.test(e.title) || e.title.split(" ").length < 5) out.push("The title has to say the finding in a sentence.");
  if (wrap(e.title, WIDTH, 21, true).length > 3) out.push("The title runs past three lines.");
  if (!e.measure.trim() || !e.unit.trim()) out.push("Say what is measured, and in what unit.");
  if (!e.source.trim()) out.push("Name the source.");
  if (e.kind === "columns") {
    if (e.series.length > 4) out.push("A stack has four parts at most.");
    if (e.columns.length > 6) out.push("Use bars for more than six columns.");
    if (e.columns.some((c) => c.values.length !== e.series.length)) out.push("Every column needs a value for every part.");
    if (e.series.filter((s) => s.tone === "alert").length > 1) out.push("Only one part can be orange.");
    if (e.rows?.some((r) => r.values.length !== e.columns.length)) out.push("Every row needs a value for every column.");
  }
  if (e.kind === "bars") {
    if (e.items.length > 10) out.push("Ten bars at most.");
    if (e.items.some((i) => i.value < 0)) out.push("Bars start at zero, so use a waterfall for minus values.");
  }
  if (e.kind === "waterfall") {
    if (!e.steps[0]?.total || !e.steps.at(-1)?.total) out.push("A waterfall starts and ends on a total.");
    let run = 0;
    for (const s of e.steps) {
      if (s.total && run !== 0 && Math.abs(run - s.value) > 0.001) out.push(`${s.label} doesn't match the steps before it.`);
      run = s.total ? s.value : run + s.value;
    }
  }
  if (e.kind === "quadrant") {
    if (e.points.length < 4 || e.points.length > 12) out.push("A quadrant needs 4 to 12 things to place.");
    const used = new Set(e.points.map((p) => `${p.x >= 50}${p.y >= 50}`));
    if (used.size < 3) out.push("The points sit in one or two corners, so a sorted bar would say it better.");
    if (e.points.some((p) => p.x < 0 || p.x > 100 || p.y < 0 || p.y > 100)) out.push("Scores run from 0 to 100.");
  }
  return out;
}

type Layer = Record<string, unknown>;
const text = (values: object[], x: Layer, y: Layer, mark: Layer = {}): Layer => ({
  data: { values },
  mark: { type: "text", fontSize: SIZE, color: INK, ...mark },
  encoding: { x, y, text: { field: "t" } },
});
const num = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

interface Plot { layers: Layer[]; left: number; width: number; height: number; below: number; above: number }

function columns(e: Columns): Plot {
  const left = e.rows ? 130 : 0;
  const right = 130;
  const width = WIDTH - left - right;
  const height = 230;
  const totals = e.columns.map((c) => c.values.reduce((a, b) => a + b, 0));
  const top = Math.max(...totals, e.limit?.value ?? 0);
  const step = width / e.columns.length;
  const mid = (i: number) => ({ value: step * (i + 0.5) });
  const px = (v: number) => height - (v / top) * height;
  const y = { type: "quantitative", scale: { domain: [0, top], nice: false }, axis: null };
  const parts = e.columns.flatMap((c, i) => {
    let base = 0;
    return e.series.map((s, k) => {
      const from = base;
      base += c.values[k]!;
      return { i, k, from, to: base, v: c.values[k]!, tone: s.tone };
    });
  }).filter((p) => p.v > 0);
  const bar = Math.min(step * 0.66, 84);
  const layers: Layer[] = parts.map((p) => ({
    data: { values: [{ from: p.from, to: p.to }] },
    mark: { type: "bar", width: bar, color: TONES[p.tone].fill, stroke: "#FFFFFF", strokeWidth: 1.5 },
    encoding: { x: mid(p.i), y: { field: "from", ...y }, y2: { field: "to" } },
  }));
  for (const p of parts) {
    if (px(p.from) - px(p.to) < 20) continue;
    layers.push(text([{ t: num(p.v) }], mid(p.i), { value: (px(p.from) + px(p.to)) / 2 }, { baseline: "middle", color: TONES[p.tone].ink }));
  }
  totals.forEach((t, i) => layers.push(text([{ t: num(t) }], mid(i), { value: px(t) - 8 }, { baseline: "bottom", fontWeight: 700 })));
  layers.push({ data: { values: [{}] }, mark: { type: "rule", color: INK, strokeWidth: 1 }, encoding: { x: { value: 0 }, x2: { value: width }, y: { value: height } } });

  // Name each part beside the last column that has it.
  const last = e.columns.length - 1;
  let floor = Infinity;
  e.series.forEach((s, k) => {
    const p = parts.filter((q) => q.k === k).at(-1);
    if (!p) return;
    const lines = wrap(s.name, right - 14, SIZE);
    const all = [...lines.map((t) => ({ t, strong: true })), ...(s.aside ? wrap(s.aside, right - 14, SIZE).map((t) => ({ t, strong: false })) : [])];
    const tall = all.length * 19;
    const centre = Math.min((px(p.from) + px(p.to)) / 2, floor - tall / 2 - 7);
    floor = centre - tall / 2;
    all.forEach((l, n) => layers.push(text([{ t: l.t }], { value: step * (last + 0.5) + bar / 2 + 12 }, { value: centre - tall / 2 + 9.5 + n * 19 }, { align: "left", baseline: "middle", fontWeight: l.strong ? 700 : 400, color: l.strong ? INK : SOFT })));
  });

  let above = 26;
  if (e.limit) {
    const at = px(e.limit.value);
    layers.push({ data: { values: [{}] }, mark: { type: "rule", color: INK, strokeWidth: 1.5, strokeDash: [5, 4] }, encoding: { x: { value: 0 }, x2: { value: width }, y: { value: at } } });
    wrap(e.limit.label, step * 0.98, SIZE).reverse().forEach((t, n) => layers.push(text([{ t }], { value: 0 }, { value: at - 8 - n * 19 }, { align: "left", baseline: "bottom", color: INK })));
  }
  if (e.change) {
    const { from, to, label } = e.change;
    above = 62;
    const hi = -44;
    const a = step * (from + 0.5), b = step * (to + 0.5);
    const rule = (x: number, x2: number, y1: number, y2: number) => layers.push({ data: { values: [{}] }, mark: { type: "rule", color: INK, strokeWidth: 1.2 }, encoding: { x: { value: x }, x2: { value: x2 }, y: { value: y1 }, y2: { value: y2 } } });
    rule(a, a, px(totals[from]!) - 28, hi);
    rule(a, b, hi, hi);
    rule(b, b, hi, px(totals[to]!) - 34);
    layers.push({ data: { values: [{}] }, mark: { type: "point", shape: "triangle-down", filled: true, size: 70, color: INK, opacity: 1 }, encoding: { x: { value: b }, y: { value: px(totals[to]!) - 33 } } });
    const w = label.length * 10 + 22;
    layers.push({ data: { values: [{}] }, mark: { type: "rect", cornerRadius: 14, color: "#FFFFFF", stroke: INK, strokeWidth: 1.2 }, encoding: { x: { value: (a + b) / 2 - w / 2 }, x2: { value: (a + b) / 2 + w / 2 }, y: { value: hi - 14 }, y2: { value: hi + 14 } } });
    layers.push(text([{ t: label }], { value: (a + b) / 2 }, { value: hi + 1 }, { baseline: "middle", fontWeight: 700 }));
  }

  let below = height + 8;
  const labels = e.columns.map((c) => wrap(c.label, step - 6, SIZE, true));
  labels.forEach((ls, i) => ls.forEach((t, n) => layers.push(text([{ t }], mid(i), { value: below + 12 + n * 19 }, { baseline: "middle", fontWeight: 700 }))));
  below += Math.max(...labels.map((l) => l.length)) * 19 + 10;
  for (const r of e.rows ?? []) {
    const ls = wrap(r.label, left - 8, SIZE);
    const tall = Math.max(32, ls.length * 19 + 12);
    layers.push({ data: { values: [{}] }, mark: { type: "rule", color: LINE, strokeWidth: 1 }, encoding: { x: { value: -left }, x2: { value: width }, y: { value: below } } });
    ls.forEach((t, n) => layers.push(text([{ t }], { value: -left }, { value: below + tall / 2 + (n - (ls.length - 1) / 2) * 19 }, { align: "left", baseline: "middle", fontWeight: r.strong ? 700 : 400 })));
    r.values.forEach((t, i) => layers.push(text([{ t }], mid(i), { value: below + tall / 2 }, { baseline: "middle", fontWeight: r.strong ? 700 : 400 })));
    below += tall;
  }
  return { layers, left, width, height, below, above };
}

function bars(e: Bars): Plot {
  const items = [...e.items].sort((a, b) => b.value - a.value);
  const left = 160, row = 44, height = items.length * row, width = WIDTH - left - 52;
  const top = items[0]!.value;
  const layers: Layer[] = [];
  items.forEach((it, i) => {
    const tone = TONES[!e.highlight || it.label === e.highlight ? "lead" : "teamLight"];
    const cy = row * (i + 0.5);
    layers.push({ data: { values: [{ v: it.value }] }, mark: { type: "bar", height: 26, color: tone.fill }, encoding: { x: { field: "v", type: "quantitative", scale: { domain: [0, top], nice: false }, axis: null }, y: { value: cy } } });
    layers.push(text([{ t: `${num(it.value)}${e.suffix ?? ""}` }], { value: (it.value / top) * width + 8 }, { value: cy }, { align: "left", baseline: "middle", fontWeight: 700 }));
    const ls = wrap(it.label, left - 12, SIZE);
    ls.forEach((t, n) => layers.push(text([{ t }], { value: -left }, { value: cy + (n - (ls.length - 1) / 2) * 18 }, { align: "left", baseline: "middle", fontWeight: it.label === e.highlight ? 700 : 400 })));
  });
  layers.push({ data: { values: [{}] }, mark: { type: "rule", color: INK }, encoding: { x: { value: 0 }, y: { value: 0 }, y2: { value: height } } });
  return { layers, left, width, height, below: height + 6, above: 6 };
}

function waterfall(e: Waterfall): Plot {
  const width = WIDTH, height = 230, step = width / e.steps.length, bar = step * 0.68;
  let run = 0;
  const parts = e.steps.map((s) => {
    const from = s.total ? 0 : run;
    run = s.total ? s.value : run + s.value;
    return { s, from, to: run };
  });
  const top = Math.max(...parts.map((p) => Math.max(p.from, p.to)));
  const px = (v: number) => height - (v / top) * height;
  const layers: Layer[] = [];
  parts.forEach((p, i) => {
    const x = { value: step * (i + 0.5) };
    const tone: Tone = p.s.total ? "lead" : p.s.label === e.highlight ? "alert" : "leadLight";
    layers.push({ data: { values: [{ from: p.from, to: p.to }] }, mark: { type: "bar", width: bar, color: TONES[tone].fill }, encoding: { x, y: { field: "from", type: "quantitative", scale: { domain: [0, top], nice: false }, axis: null }, y2: { field: "to" } } });
    layers.push(text([{ t: p.s.total ? num(p.s.value) : `${p.s.value > 0 ? "+" : "−"}${num(Math.abs(p.s.value))}` }], x, { value: px(Math.max(p.from, p.to)) - 7 }, { baseline: "bottom", fontWeight: 700 }));
    if (i < parts.length - 1) layers.push({ data: { values: [{}] }, mark: { type: "rule", color: SOFT, strokeWidth: 1 }, encoding: { x: { value: step * (i + 0.5) + bar / 2 }, x2: { value: step * (i + 1.5) - bar / 2 }, y: { value: px(p.to) } } });
  });
  const labels = e.steps.map((s) => wrap(s.label, step - 2, SIZE));
  labels.forEach((ls, i) => ls.forEach((t, n) => layers.push(text([{ t }], { value: step * (i + 0.5) }, { value: height + 20 + n * 18 }, { baseline: "middle", fontWeight: e.steps[i]!.total ? 700 : 400 }))));
  layers.push({ data: { values: [{}] }, mark: { type: "rule", color: INK }, encoding: { x: { value: 0 }, x2: { value: width }, y: { value: height } } });
  return { layers, left: 0, width, height, below: height + 14 + Math.max(...labels.map((l) => l.length)) * 18, above: 24 };
}

function quadrant(e: Quadrant): Plot {
  const left = 28, width = WIDTH - left, height = 380;
  const layers: Layer[] = [];
  const corner = (x: number, y: number, label: string, main = false) => {
    layers.push({ data: { values: [{}] }, mark: { type: "rect", color: main ? "#DCE6F1" : "#F4F6F9", stroke: "#FFFFFF", strokeWidth: 3 }, encoding: { x: { value: x }, x2: { value: x + width / 2 }, y: { value: y }, y2: { value: y + height / 2 } } });
    wrap(label, width / 2 - 20, SIZE, true).forEach((t, n) => layers.push(text([{ t }], { value: x + 10 }, { value: y + 20 + n * 19 }, { align: "left", baseline: "middle", fontWeight: 700, color: main ? INK : SOFT })));
  };
  corner(0, 0, e.corners.topLeft);
  corner(width / 2, 0, e.corners.topRight, true);
  corner(0, height / 2, e.corners.bottomLeft);
  corner(width / 2, height / 2, e.corners.bottomRight);
  for (const p of e.points) {
    const on = p.name === e.highlight;
    const x = (p.x / 100) * width, y = height - (p.y / 100) * height;
    layers.push({ data: { values: [{}] }, mark: { type: "point", filled: true, opacity: 1, size: 130, color: TONES[on ? "alert" : "lead"].fill }, encoding: { x: { value: x }, y: { value: y } } });
    // Keep each name inside its own corner: right of the dot, else left, else under it.
    const wide = 14 + p.name.length * (on ? 9 : 8.4);
    const from = x < width / 2 ? 0 : width / 2, to = from + width / 2;
    const side = x + wide <= to ? 1 : x - wide >= from ? -1 : 0;
    layers.push(text([{ t: p.name }], { value: x + side * 11 }, { value: side ? y : y + 19 }, { align: side > 0 ? "left" : side < 0 ? "right" : "center", baseline: "middle", fontWeight: on ? 700 : 400 }));
  }
  const axis = height + 18;
  layers.push(text([{ t: e.x.low }], { value: 0 }, { value: axis }, { align: "left", baseline: "middle", color: SOFT }));
  layers.push(text([{ t: e.x.name }], { value: width / 2 }, { value: axis }, { baseline: "middle", fontWeight: 700 }));
  layers.push(text([{ t: e.x.high }], { value: width }, { value: axis }, { align: "right", baseline: "middle", color: SOFT }));
  layers.push(text([{ t: e.y.low }], { value: -14 }, { value: height }, { angle: -90, align: "left", baseline: "middle", color: SOFT }));
  layers.push(text([{ t: e.y.name }], { value: -14 }, { value: height / 2 }, { angle: -90, baseline: "middle", fontWeight: 700 }));
  layers.push(text([{ t: e.y.high }], { value: -14 }, { value: 0 }, { angle: -90, align: "right", baseline: "middle", color: SOFT }));
  return { layers, left, width, height, below: height + 32, above: 4 };
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Draws the exhibit as one SVG string. Throws if anything in `problems` is wrong. */
export async function draw(e: Exhibit): Promise<string> {
  const wrong = problems(e);
  if (wrong.length) throw new Error(`Exhibit ${e.number}: ${wrong.join(" ")}`);
  const plot = e.kind === "columns" ? columns(e) : e.kind === "bars" ? bars(e) : e.kind === "waterfall" ? waterfall(e) : quadrant(e);
  const spec = {
    $schema: "https://vega.github.io/schema/vega-lite/v6.json",
    width: plot.width, height: plot.height, padding: 0, autosize: { type: "none" },
    config: { view: { stroke: null }, font: "Inter, Arial, sans-serif" },
    layer: plot.layers,
  };
  const view = new vega.View(vega.parse(vl.compile(spec as never).spec), { renderer: "none" });
  const svg = await view.toSVG();
  view.finalize();
  // Keep the shapes and words, and drop the wrapper and the labels a reader can't use.
  const inner = svg
    .replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "")
    .replace(/^<rect[^>]*fill="white"[^>]*\/?>(<\/rect>)?/, "")
    .replace(/<path class="background"[^>]*\/?>(<\/path>)?/g, "")
    .replace(/ (?:aria-[a-z]+|role|class)="[^"]*"/g, "")
    .replace(/\d+\.\d{3,}/g, (n) => String(Math.round(Number(n) * 100) / 100));

  const out: string[] = [];
  let y = 0;
  const line = (t: string, size: number, dy: number, weight = 400, fill = INK) => {
    y += dy;
    out.push(`<text x="0" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}">${esc(t)}</text>`);
  };
  out.push(`<rect x="0" y="0" width="${WIDTH}" height="3" fill="${INK}"/>`);
  line(`Exhibit ${e.number}`, SIZE, 26, 700, "#C2410C");
  wrap(e.title, WIDTH, 21, true).forEach((t, n) => line(t, 21, n ? 27 : 30, 700));
  const measure = wrap(`${e.measure}, ${e.unit}`, WIDTH, SIZE);
  measure.forEach((t, n) => line(t, SIZE, n ? 20 : 28, 400, SOFT));
  y += 14 + plot.above;
  out.push(`<g transform="translate(${plot.left},${y})">${inner}</g>`);
  y += plot.below + 8;
  out.push(`<rect x="0" y="${y}" width="${WIDTH}" height="1" fill="${LINE}"/>`);
  y += 6;
  for (const t of [...(e.note ? wrap(`Note: ${e.note}`, WIDTH, SIZE) : []), ...wrap(`Source: ${e.source}`, WIDTH, SIZE)]) line(t, SIZE, 20, 400, SOFT);
  const height = Math.ceil(y + 10);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-PAD} 0 ${WIDTH + 2 * PAD} ${height}" width="${WIDTH + 2 * PAD}" height="${height}" font-family="Inter, Arial, sans-serif" role="img" aria-label="${esc(e.title)}"><rect x="${-PAD}" width="${WIDTH + 2 * PAD}" height="${height}" fill="#FFFFFF"/>${out.join("")}</svg>`;
}
