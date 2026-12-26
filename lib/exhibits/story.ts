// Draws the exhibits that a reader meets in the middle of a sentence. Each one
// is a picture of the comparison itself, with one plain line saying what to see.
import { TONES, WIDTH, wrap, type Tone } from "./exhibit.ts";

interface Frame { number: number; title: string; measure: string; key?: { name: string; tone: Tone }[]; note?: string; source: string }
/** One bar per row, cut into parts. For "what is this made of, and which part moved?" */
export interface Strip extends Frame { kind: "strip"; rows: { label: string; total?: string; parts: { name: string; value: number; tone: Tone }[]; say?: string }[] }
/** A hundred squares. For a share of people or firms. */
export interface Hundred extends Frame { kind: "hundred"; groups: { count: number; tone: Tone; say: string }[] }
/** One square per thing, with a wall that some of them can't get past. */
export interface Count extends Frame { kind: "count"; wall: { at: number; say: string }; rows: { label: string; count: number; say: string }[] }
/** Bars against one line that everybody already knows, such as a two-year lease. */
export interface Against extends Frame { kind: "against"; line: { value: number; say: string }; items: { label: string; value: number }[] }
/** Two moments, one line for each thing. For "who changed and who didn't?" */
export interface Slope extends Frame { kind: "slope"; from: string; to: string; lines: { name: string; from: number; to: number; main?: boolean; say?: string }[] }
/** Four boxes on two rising scales. What matters most sits top right, where people look for it. */
export interface Boxes extends Frame { kind: "boxes"; across: string; up: string; topRight: { do: string; things: string[]; say: string }; topLeft: Quiet; bottomLeft: Quiet; bottomRight: Quiet }
interface Quiet { do: string; thing: string }
/** Each bar is part of the one above it. For "how many get all the way?" */
export interface Funnel extends Frame { kind: "funnel"; rows: { label: string; value: number }[] }
/** Bars along a calendar, with numbered things to do. For "when does this end, and what do I do before?" */
export interface Plan extends Frame { kind: "plan"; ticks: { at: number; say: string }[]; rows: { label: string; bars: { from: number; to: number; say: string; main?: boolean }[] }[]; steps: { at: number; when: string; say: string }[] }
/** Work goes in on the left, through one person, and out on the right. */
export interface Desk extends Frame { kind: "desk"; into: { count: number; who: string; say: string }; person: { who: string; say: string }; out: { count: number; who: string; say: string }; left: string }
/** What each record says today, and which one is right. */
export interface Records extends Frame { kind: "records"; heads: [string, string, string]; rows: { where: string; when: string; value: string; tone?: "right" | "wrong"; tag?: string }[]; say: string }
/** The same people drawn twice: who reports to whom, and who asks whom. */
export interface Web extends Frame { kind: "web"; people: string[]; top: string; centre: string; labels: [string, string]; says: [string, string] }
export type Story = Strip | Hundred | Count | Against | Slope | Boxes | Funnel | Plan | Desk | Records | Web;
export const STORIES = ["strip", "hundred", "count", "against", "slope", "boxes", "funnel", "plan", "desk", "records", "web"] as const;

export interface Mark { x: number; y: number; w: number; h: number; fill: string; name: string; value: number; r?: number; line?: string }
export interface Word { x: number; y: number; t: string; a: "start" | "middle" | "end"; b: boolean; c: string; s: number; r?: number }
export interface Rule { d: string; c: string; w: number; dash?: string }
export interface Scene { title: string; height: number; marks: Mark[]; rules: Rule[]; words: Word[] }

const INK = "#0B1626", SOFT = "#5D6878", POINT = "#C2410C", PALE = "#B8C1CC", BOX = "#EDF1F5";
const long = (t: string, size = 16, bold = false) => t.length * size * (bold ? 0.545 : 0.5);

export function wrong(e: Story): string[] {
  const out: string[] = [];
  if (e.title.split(" ").length < 6) out.push("The title has to say the finding in a sentence.");
  if (wrap(e.title, WIDTH, 21, true).length > 3) out.push("The title runs past three lines.");
  if (!e.source.trim()) out.push("Name the source.");
  if (e.kind === "strip" && e.rows.length > 3) out.push("Three rows at most.");
  if (e.kind === "strip" && !e.rows.some((r) => r.say)) out.push("Say what to look at under at least one row.");
  if (e.kind === "hundred" && e.groups.reduce((n, g) => n + g.count, 0) !== 100) out.push("The groups have to add up to 100.");
  if (e.kind === "hundred" && e.groups.length > 4) out.push("Four groups at most.");
  if (e.kind === "count" && e.rows.some((r) => r.count > 16)) out.push("Sixteen squares a row at most.");
  if (e.kind === "against" && e.items.every((i) => i.value > e.line.value)) out.push("Nothing falls short of the line, so it isn't the point.");
  if (e.kind === "slope" && (e.lines.length > 3 || e.lines.filter((l) => l.main).length !== 1)) out.push("Three lines at most, and one of them is the point.");
  if (e.kind === "funnel" && e.rows.some((r, i) => i > 0 && r.value > e.rows[i - 1]!.value)) out.push("Each bar has to be part of the one above it.");
  if (e.kind === "plan" && (e.steps.length > 3 || e.rows.flatMap((r) => r.bars).filter((b) => b.main).length !== 1)) out.push("Three steps at most, and one bar is the point.");
  if (e.kind === "desk" && (e.into.count <= e.out.count || e.into.count > 16)) out.push("More has to go in than comes out, and sixteen at most.");
  if (e.kind === "records" && ["right", "wrong"].some((k) => e.rows.filter((r) => r.tone === k).length !== 1)) out.push("One record is right, and one is the wrong one that gets used.");
  if (e.kind === "web" && (e.people.length > 5 || !e.people.includes(e.top) || !e.people.includes(e.centre))) out.push("Five people at most, with the top one and the centre one among them.");
  return out;
}

export function scene(e: Story): Scene {
  const bad = wrong(e);
  if (bad.length) throw new Error(`Exhibit ${e.number}: ${bad.join(" ")}`);
  const marks: Mark[] = [], rules: Rule[] = [], words: Word[] = [];
  let y = 0;
  const say = (t: string, x: number, at: number, o: Partial<Word> = {}) => words.push({ x, y: at, t, a: "start", b: false, c: INK, s: 16, ...o });
  const lines = (t: string, x: number, width: number, o: Partial<Word> = {}, step = 20) => {
    for (const l of wrap(t, width, o.s ?? 16, o.b)) { say(l, x, y, o); y += step; }
  };
  rules.push({ d: `M0,1.5h${WIDTH}`, c: INK, w: 3 });
  say(`Exhibit ${e.number}`, 0, 26, { b: true, c: POINT });
  y = 56;
  lines(e.title, 0, WIDTH, { b: true, s: 21 }, 27);
  y += 1;
  lines(e.measure, 0, WIDTH, { c: SOFT });
  if (e.key) {
    y += 6;
    let x = 0;
    for (const k of e.key) {
      marks.push({ x, y: y - 12, w: 14, h: 14, fill: TONES[k.tone].fill, name: k.name, value: 0 });
      say(k.name, x + 20, y);
      x += 20 + long(k.name) + 26;
    }
    y += 20;
  }
  y += 10;

  if (e.kind === "strip") {
    const most = Math.max(...e.rows.map((r) => r.parts.reduce((n, p) => n + p.value, 0)));
    for (const r of e.rows) {
      say(r.label, 0, y + 4, { b: true });
      if (r.total) say(r.total, WIDTH, y + 4, { a: "end", b: true });
      y += 14;
      let x = 0;
      for (const p of r.parts) {
        const w = (p.value / most) * WIDTH;
        marks.push({ x, y, w, h: 48, fill: TONES[p.tone].fill, name: `${r.label}, ${p.name}`, value: p.value });
        const inside = p.name ? wrap(p.name, w - 10, 16) : [];
        if (p.name && (inside.length > 2 || inside.some((l) => long(l) > w - 6))) throw new Error(`Exhibit ${e.number}: "${p.name}" doesn't fit its block. Shorten it, or leave the name empty and say it under the bar.`);
        if (inside.length && inside.length <= 2 && inside.every((l) => long(l) <= w - 6))
          inside.forEach((l, n) => say(l, x + w / 2, y + (inside.length === 1 ? 30 : 20 + n * 19), { a: "middle", c: TONES[p.tone].ink }));
        x += w;
      }
      y += 48 + 22;
      const last = r === e.rows.at(-1);
      if (r.say) lines(r.say, 0, WIDTH, last ? { c: POINT, b: true } : {});
      y += 16;
    }
    y -= 24;
  }

  if (e.kind === "hundred") {
    const cell = 22, top = y - 6;
    let i = 0;
    for (const g of e.groups) {
      const first = i;
      for (let n = 0; n < g.count; n++, i++)
        marks.push({ x: (i % 10) * cell, y: top + Math.floor(i / 10) * cell, w: cell - 3, h: cell - 3, fill: TONES[g.tone].fill, name: g.say, value: 1 });
      const middle = top + ((first + i) / 2 / 10) * cell;
      const point = g.tone === "alert";
      const text = wrap(g.say, WIDTH - 246, 16, point);
      const after = e.groups.slice(e.groups.indexOf(g) + 1).reduce((h, o) => h + 14 + 20 * wrap(o.say, WIDTH - 246, 16, o.tone === "alert").length, 0);
      const start = Math.min(middle - (text.length * 20) / 2 + 10, top + 10 * cell - 4 - after - (text.length - 1) * 20 - 8);
      say(String(g.count), 236, start + 6, { b: true, s: 21, c: point ? POINT : INK });
      text.forEach((l, n) => say(l, 270, start + 5 + n * 20, { b: point, c: point ? POINT : INK }));
    }
    y = top + 10 * cell + 4;
  }

  if (e.kind === "count") {
    const cell = Math.min(34, Math.floor(WIDTH / Math.max(...e.rows.map((r) => r.count))));
    const wall = e.wall.at * cell - 2;
    const from = y + 14;
    say(e.wall.say, wall + 6 + long(e.wall.say, 16, true) > WIDTH ? WIDTH : wall, y + 4, { b: true, a: wall + 6 + long(e.wall.say, 16, true) > WIDTH ? "end" : "middle" });
    y += 34;
    for (const r of e.rows) {
      say(r.label, 0, y, { b: true });
      y += 10;
      for (let n = 0; n < r.count; n++)
        marks.push({ x: n * cell + (n >= e.wall.at ? 3 : 0), y, w: cell - 5, h: cell - 5, fill: TONES[n < e.wall.at ? "lead" : "alert"].fill, name: r.label, value: 1 });
      y += cell + 15;
      const over = r.count > e.wall.at;
      lines(r.say, 0, WIDTH, { c: over ? POINT : INK, b: over });
      y += 16;
    }
    y -= 22;
    rules.push({ d: `M${wall},${from}V${y - 18}`, c: INK, w: 1.5, dash: "5 4" });
  }

  if (e.kind === "against") {
    const left = 118, most = Math.max(e.line.value, ...e.items.map((i) => i.value));
    const px = (v: number) => (v / most) * (WIDTH - left - 34);
    const at = left + px(e.line.value), top = y + 12;
    say(e.line.say, at, y + 4, { a: "middle", b: true, c: POINT });
    y += 26;
    for (const i of e.items) {
      const past = i.value >= e.line.value;
      marks.push({ x: left, y, w: px(i.value), h: 26, fill: TONES[past ? "teamLight" : "lead"].fill, name: i.label, value: i.value });
      say(i.label, 0, y + 19);
      say(String(i.value), left + px(i.value) - 8, y + 19, { a: "end", b: true, c: past ? INK : "#FFFFFF" });
      y += 38;
    }
    rules.push({ d: `M${at},${top}V${y - 2}`, c: POINT, w: 2, dash: "6 4" });
    y += 2;
  }

  if (e.kind === "slope") {
    const a = 70, b = 285, top = y + 34, tall = 170;
    const all = e.lines.flatMap((l) => [l.from, l.to]);
    const high = Math.max(...all), low = Math.min(...all, high - 40); // A small change has to look small.
    const py = (v: number) => top + ((high - v) / (high - low)) * tall;
    wrap(e.from, 150, 16).forEach((l, n) => say(l, a, y + 2 + n * 18, { a: "middle", c: SOFT }));
    wrap(e.to, 170, 16).forEach((l, n) => say(l, b, y + 2 + n * 18, { a: "middle", c: SOFT }));
    const seen = new Set<number>();
    for (const l of [...e.lines].sort((p, q) => Number(!!p.main) - Number(!!q.main))) {
      const c = l.main ? TONES.alert.fill : TONES.team.fill, ink = l.main ? POINT : INK;
      rules.push({ d: `M${a},${py(l.from)}L${b},${py(l.to)}`, c, w: l.main ? 5 : 3 });
      marks.push({ x: b - 5, y: py(l.to) - 5, w: 10, h: 10, fill: c, name: `${l.name}, ${e.to}`, value: l.to });
      marks.push({ x: a - 5, y: py(l.from) - 5, w: 10, h: 10, fill: c, name: `${l.name}, ${e.from}`, value: l.from });
      if (!seen.has(l.from)) say(String(l.from), a - 14, py(l.from) + 7, { a: "end", b: true, s: 21 });
      seen.add(l.from);
      say(String(l.to), b + 14, py(l.to) + 7, { b: true, s: 21, c: ink });
      wrap(l.name, 100, 16, true).forEach((t, n) => say(t, b + 50, py(l.to) + 6 + n * 19, { b: true, c: ink }));
      const rows = wrap(l.name, 100, 16, true).length;
      if (l.say) wrap(l.say, 105, 16).forEach((t, n) => say(t, b + 50, py(l.to) + 6 + (rows + n) * 19, { c: ink }));
    }
    y = py(Math.min(...e.lines.flatMap((l) => [l.from, l.to]))) + 48;
  }

  const arrow = (x: number, y1: number, x2: number, y2: number, c = SOFT, w = 2) => {
    const a = Math.atan2(y2 - y1, x2 - x), p = (d: number) => `L${x2 - 9 * Math.cos(a + d)},${y2 - 9 * Math.sin(a + d)}`;
    rules.push({ d: `M${x},${y1}L${x2},${y2}`, c, w }, { d: `M${x2},${y2}${p(0.5)}M${x2},${y2}${p(-0.5)}`, c, w });
  };
  const block = (x: number, at: number, w: number, h: number, name: string, o: Partial<Mark> = {}) => marks.push({ x, y: at, w, h, fill: BOX, name, value: 1, r: 4, ...o });

  if (e.kind === "boxes") {
    const left = 34, small = 170, big = WIDTH - left - small, top = y, high = 172, low = 84;
    const quiet = (q: Quiet, x: number, at: number, w: number, h: number) => {
      block(x, at, w - 6, h - 6, q.do);
      say(q.do, x + 12, at + 26, { b: true });
      wrap(q.thing, w - 26, 16).forEach((l, n) => say(l, x + 12, at + 48 + n * 20));
    };
    quiet(e.topLeft, left, top, small, high);
    quiet(e.bottomLeft, left, top + high, small, low);
    quiet(e.bottomRight, left + small, top + high, big + 6, low);
    block(left + small, top, big, high - 6, e.topRight.do, { fill: TONES.alert.fill, value: e.topRight.things.length });
    say(e.topRight.do, left + small + 14, top + 32, { b: true, s: 21 });
    e.topRight.things.forEach((l, n) => say(l, left + small + 14, top + 60 + n * 22));
    wrap(e.topRight.say, big - 26, 16, true).forEach((l, n) => say(l, left + small + 14, top + 72 + (e.topRight.things.length + n) * 21, { b: true }));
    y = top + high + low;
    arrow(16, y - 6, 16, top, INK);
    say(e.up, 7, top + (high + low) / 2, { a: "middle", b: true, r: -90 });
    arrow(left, y + 8, WIDTH, y + 8, INK);
    say(e.across, left + (WIDTH - left) / 2, y + 30, { a: "middle", b: true });
    y += 42;
  }

  if (e.kind === "funnel") {
    const most = e.rows[0]!.value;
    e.rows.forEach((r, i) => {
      const last = i === e.rows.length - 1, w = (r.value / most) * (WIDTH - 52);
      say(r.label, 0, y + 4, { b: last, c: last ? POINT : INK });
      marks.push({ x: 0, y: y + 13, w, h: 30, fill: TONES[last ? "alert" : i ? "lead" : "teamLight"].fill, name: r.label, value: r.value });
      say(String(r.value), w + 10, y + 36, { b: true, s: 21, c: last ? POINT : INK });
      y += 70;
    });
    y -= 16;
  }

  if (e.kind === "plan") {
    const all = e.rows.flatMap((r) => r.bars), most = Math.max(...all.map((b) => b.to)), px = (v: number) => (v / most) * WIDTH;
    const pin = (n: number, x: number, at: number, name: string) => {
      block(x - 13, at, 26, 26, name, { fill: INK, r: 13 });
      say(String(n), x, at + 19, { a: "middle", b: true, c: "#FFFFFF" });
    };
    const pins = e.steps.map((k) => Math.max(13, Math.min(WIDTH - 13, px(k.at))));
    e.steps.forEach((k, i) => pin(i + 1, pins[i]!, y - 8, `${k.when}, on the calendar`));
    const top = y + 18;
    y += 26;
    for (const r of e.rows) {
      say(r.label, 0, y + 20, { b: true });
      y += 28;
      for (const b of r.bars) {
        const w = px(b.to) - px(b.from);
        if (long(b.say) > w - 12) throw new Error(`Exhibit ${e.number}: "${b.say}" doesn't fit its block.`);
        block(px(b.from), y, w, 36, b.say, { fill: TONES[b.main ? "alert" : "leadLight"].fill, value: b.to - b.from, r: 0 });
        say(b.say, px(b.from) + 10, y + 24, { b: !!b.main });
      }
      y += 42;
    }
    y += 6;
    pins.forEach((x) => { if (x > 13) rules.push({ d: `M${x},${top}V${y - 8}`, c: INK, w: 1.5, dash: "4 4" }); });
    for (const k of e.ticks) say(k.say, px(k.at), y + 8, { c: SOFT, a: k.at === 0 ? "start" : k.at === most ? "end" : "middle" });
    y += 46;
    e.steps.forEach((k, i) => {
      pin(i + 1, 13, y - 18, `${k.when}: ${k.say}`);
      say(k.when, 38, y, { b: true });
      y += 21;
      lines(k.say, 38, WIDTH - 38);
      y += 12;
    });
    y -= 16;
  }

  if (e.kind === "desk") {
    const side = 128, cell = 26, per = 4, mid = side + 34, wide = WIDTH - 2 * (side + 34), top = y;
    const pile = (n: number, x: number, at: number, fill: string, name: string) => {
      for (let i = 0; i < n; i++) block(x + (i % per) * cell, at + Math.floor(i / per) * (cell + 4), cell - 5, cell, name, { fill, r: 2 });
      return Math.ceil(n / per) * (cell + 4);
    };
    const heads: [string, string, number][] = [[e.into.who, e.into.say, 0], [e.person.who, e.person.say, mid], [e.out.who, e.out.say, WIDTH - side + 10]];
    for (const [who, what, x] of heads) {
      say(who, x, top + 4, { b: true });
      wrap(what, side - 4, 16).forEach((l, n) => say(l, x, top + 25 + n * 19, { c: SOFT }));
    }
    const at = top + 58, tall = Math.max(pile(e.into.count, 0, at, TONES.lead.fill, e.into.who), 104);
    pile(e.out.count, WIDTH - side + 10, at, TONES.lead.fill, e.out.who);
    const stuck = e.into.count - e.out.count;
    block(mid - 8, at - 6, wide + 16, tall + 6, e.person.who, { fill: "#FFF1EA", line: TONES.alert.fill });
    pile(stuck, mid + (wide - Math.min(stuck, per) * cell + 5) / 2, at + 10, TONES.alert.fill, "Waiting");
    wrap(e.left, wide + 4, 16, true).forEach((l, n) => say(l, mid + wide / 2, at + 34 + Math.ceil(stuck / per) * 30 + n * 19, { a: "middle", b: true, c: POINT }));
    arrow(side - 20, at + tall / 2, mid - 14, at + tall / 2, INK, 2.5);
    arrow(mid + wide + 12, at + tall / 2, WIDTH - side + 4, at + tall / 2, INK, 2.5);
    y = at + tall + 18;
  }

  if (e.kind === "records") {
    e.heads.forEach((h, i) => say(h, [0, 176, WIDTH][i]!, y + 2, { c: SOFT, a: i === 2 ? "end" : "start" }));
    y += 14;
    for (const r of e.rows) {
      const tall = r.tag ? 62 : 44;
      const ink = r.tone === "right" ? "#FFFFFF" : INK;
      if (r.tone) block(0, y, WIDTH, tall - 4, r.where, { fill: TONES[r.tone === "right" ? "lead" : "alert"].fill, value: Number(r.value) || 1 });
      else rules.push({ d: `M0,${y + tall - 4}h${WIDTH}`, c: PALE, w: 1 });
      say(r.where, 12, y + 26, { b: true, c: ink });
      say(r.when, 176, y + 26, { c: ink });
      say(r.value, WIDTH - 12, y + 28, { a: "end", b: true, s: 21, c: ink });
      if (r.tag) say(r.tag, 12, y + 47, { c: ink });
      y += tall + 2;
    }
    y += 18;
    lines(e.say, 0, WIDTH, { b: true, c: POINT });
    y -= 6;
  }

  if (e.kind === "web") {
    const w = 98, h = 32, low = e.people.filter((p) => p !== e.top), node = (p: string, x: number, at: number, main = false) => {
      block(x - w / 2, at, w, h, p, { fill: main ? TONES.alert.fill : BOX });
      say(p, x, at + 22, { a: "middle", b: main });
    };
    say(e.labels[0], 0, y + 4, { b: true });
    y += 20;
    const gap = (WIDTH - w) / (low.length - 1), row = y + h + 34;
    node(e.top, WIDTH / 2, y);
    rules.push({ d: `M${WIDTH / 2},${y + h}V${row - 17}M${w / 2},${row - 17}H${WIDTH - w / 2}`, c: SOFT, w: 1.5 });
    low.forEach((p, i) => { node(p, w / 2 + i * gap, row); rules.push({ d: `M${w / 2 + i * gap},${row - 17}V${row}`, c: SOFT, w: 1.5 }); });
    y = row + h + 24;
    lines(e.says[0], 0, WIDTH);
    y += 22;
    say(e.labels[1], 0, y + 4, { b: true });
    y += 20;
    const others = e.people.filter((p) => p !== e.centre), mid = y + 74;
    node(e.centre, WIDTH / 2, mid - h / 2, true);
    others.forEach((p, i) => {
      const x = i % 2 ? WIDTH - w / 2 : w / 2, at = i < 2 ? y : mid + 42;
      node(p, x, at);
      const sx = i % 2 ? x - w / 2 : x + w / 2, sy = at + h / 2, tx = WIDTH / 2 + (i % 2 ? 1 : -1) * (w / 2 + 5);
      arrow(sx, sy, tx, mid + (i < 2 ? -8 : 8), POINT, 2.5);
    });
    y = mid + 42 + h + 24;
    lines(e.says[1], 0, WIDTH, { b: true, c: POINT });
    y -= 6;
  }

  y += 4;
  rules.push({ d: `M0,${y}h${WIDTH}`, c: PALE, w: 1 });
  y += 24;
  if (e.note) lines(`Note: ${e.note}`, 0, WIDTH, { c: SOFT });
  lines(`Source: ${e.source}`, 0, WIDTH, { c: SOFT });
  return { title: e.title, height: Math.ceil(y - 8), marks, rules, words };
}

const n2 = (n: number) => String(Math.round(n * 100) / 100);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const path = (d: string) => d.replace(/\d+\.\d+/g, (n) => n2(Number(n)));

export function drawStory(e: Story): string {
  const s = scene(e);
  const box = `viewBox="-8 0 ${WIDTH + 16} ${s.height}" width="${WIDTH + 16}" height="${s.height}"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" ${box} font-family="Inter, Arial, sans-serif" role="img" aria-label="${esc(s.title)}"><rect x="-8" width="${WIDTH + 16}" height="${s.height}" fill="#FFFFFF"/>`
    + s.marks.map((m) => `<rect x="${n2(m.x)}" y="${n2(m.y)}" width="${n2(m.w)}" height="${n2(m.h)}" fill="${m.fill}"${m.r ? ` rx="${m.r}"` : ""} stroke="${m.line ?? "#FFFFFF"}" stroke-width="1.5"/>`).join("")
    + s.rules.map((r) => `<path d="${path(r.d)}" stroke="${r.c}" stroke-width="${r.w}" fill="none"${r.dash ? ` stroke-dasharray="${r.dash}"` : ""}/>`).join("")
    + s.words.map((w) => `<text ${w.r ? `transform="translate(${n2(w.x)},${n2(w.y)}) rotate(${w.r})"` : `x="${n2(w.x)}" y="${n2(w.y)}"`} font-size="${w.s}" font-weight="${w.b ? 700 : 400}" text-anchor="${w.a}" fill="${w.c}">${esc(w.t)}</text>`).join("")
    + "</svg>";
}

/** The scene as chart code for a Claude Doc, with every mark tied to its number. */
export function docCode(name: string, s: Scene): string {
  const q = (v: string) => `'${v.replace(/'/g, "’")}'`;
  // A grid of equal squares is one mark per group, drawn from its first and last square.
  const grid = s.marks.length === 100;
  const groups = [...new Set(s.marks.map((m) => m.name))].map((n) => s.marks.filter((m) => m.name === n));
  const rows = grid
    ? groups.map((g) => `{n:${q(g[0]!.name)}, v:${g.length}, s:${s.marks.indexOf(g[0]!)}, f:${q(g[0]!.fill)}}`)
    : s.marks.map((m) => `{n:${q(m.name.replace(/, $/, ""))}, v:${m.value}, x:${n2(m.x)}, y:${n2(m.y)}, w:${n2(m.w)}, h:${n2(m.h)}, f:${q(m.fill)}${m.r ? `, r:${m.r}` : ""}${m.line ? `, l:${q(m.line)}` : ""}}`);
  const draw = grid
    ? `<path key={i} fill={r.f} d={Array.from({length:r.v}, (_, n) => n + r.s).map(n => \`M${"${n % 10 * 22}"},${"${"}${n2(s.marks[0]!.y)} + Math.floor(n / 10) * 22${"}"}h19v19h-19Z\`).join('')} {...datum(r, 'v')}><title>{r.n}</title></path>`
    : `<rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} rx={r.r || 0} fill={r.f} stroke={r.l || '#FFFFFF'} strokeWidth='1.5' {...datum(r, 'v')}><title>{r.n}</title></rect>`;
  const code: Record<string, string> = { [SOFT]: "g", [POINT]: "p", "#FFFFFF": "w" };
  const words = s.words.map((w) => {
    const o = (w.b ? "b" : "") + (w.a === "middle" ? "m" : w.a === "end" ? "e" : "") + (w.s === 21 ? "h" : "") + (code[w.c] ?? "") + (w.r ? "r" : "");
    return `[${n2(w.x)}, ${n2(w.y)}, ${q(w.t)}${o ? `, '${o}'` : ""}]`;
  }).join(", ");
  const rules = s.rules.map((r) => `<path d='${path(r.d)}' stroke='${r.c}' strokeWidth='${r.w}'${r.dash ? ` strokeDasharray='${r.dash}'` : ""}/>`).join("");
  return `export default () => <claude.Visualize data-claude-component='${name}' sources={{rows:{kind:'data', data:[${rows.join(", ")}]}}}>{({rows, datum}) => { const W = [${words}]; return <svg viewBox='-8 0 ${WIDTH + 16} ${s.height}' style={{maxWidth:'520px', display:'block'}} role='img' aria-label=${q(s.title)}><rect x='-8' y='0' width='${WIDTH + 16}' height='${s.height}' fill='#FFFFFF'/><g data-claude-anchor='marks'>{rows.map((r, i) => ${draw})}</g>${rules}{W.map(([x, y, t, o = ''], i) => <text key={i} data-claude-text-id={'t' + i} transform={\`translate(${"${x},${y}"})${"${o.includes('r') ? ' rotate(-90)' : ''}"}\`} fontSize={o.includes('h') ? 21 : 16} fontWeight={o.includes('b') ? 700 : 400} textAnchor={o.includes('m') ? 'middle' : o.includes('e') ? 'end' : 'start'} fill={o.includes('p') ? '${POINT}' : o.includes('g') ? '${SOFT}' : o.includes('w') ? '#FFFFFF' : '${INK}'}>{t}</text>)}</svg>; }}</claude.Visualize>;`;
}
