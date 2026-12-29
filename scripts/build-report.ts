// npx tsx scripts/build-report.ts <private folder>/work/<edition>/report <website repo>
// One command makes everything a new edition needs and puts each file where the website reads it:
//   src/content/reports/<slug>.pdf    the report, which only the email form hands out
//   src/content/reports/<slug>.json   its title, dates and chapter list
//   src/content/reports/<slug>.md     the one chapter anyone can read
//   public/images/reports/<slug>.png  the cover, and public/images/og/<slug>.png, the sharing picture
// Any other folder works too. Set CHROMIUM_PATH when Playwright has no browser of its own.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { marked } from "marked";
import { chromium, type Page } from "playwright";
import { placeExhibits, readEdition, type Edition } from "../lib/report/edition.ts";

const [dir, out] = process.argv.slice(2);
if (!dir || !out) throw new Error("Give the report folder and a folder to write to.");
const [content, covers, og] = ["src/content/reports", "public/images/reports", "public/images/og"].map((d) => join(out, d));
for (const d of [content, covers, og]) mkdirSync(d, { recursive: true });

const require = createRequire(import.meta.url);
const data = (file: string, type: string) => `data:${type};base64,${readFileSync(file).toString("base64")}`;
const font = (family: string, file: string, range: string) =>
  `@font-face{font-family:"${family}";src:url(${data(require.resolve(file), "font/woff2")}) format("woff2");font-weight:400 700;${range}}`;
const LATIN = "unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+2000-206F,U+20AC,U+2122,U+2212";
const css = [
  font("Instrument Sans", "@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2", LATIN),
  font("Inter Tight", "@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2", LATIN),
  readFileSync("templates/report/report.css", "utf8"),
].join("\n");
const logo = data("templates/report/logo.png", "image/png");
// Beside "Who we are", where the report invites the reader to talk to us.
const face = join(dir, "pictures", "leon.jpg");
const portrait = existsSync(face)
  ? `<figure class="portrait"><img src="${data(face, "image/jpeg")}" alt="Leon Lee"><figcaption>Leon Lee, founder</figcaption></figure>`
  : "";

const md = (s: string) =>
  // A cell that only points to a chapter stays on one line.
  (marked.parse(s, { async: false }) as string).replace(/<td>(Chapter \d+)<\/td>/g, '<td class="short">$1</td>');
const inline = (s: string) => marked.parseInline(s, { async: false }) as string;
// A hundred firms, and the four that run on AI. The finding of chapter 1, and the same picture on the website.
const ON = new Set([27, 41, 58, 73]);
const grid = `<div class="grid">${Array.from({ length: 100 }, (_, i) => `<i${ON.has(i) ? ' class="on"' : ""}></i>`).join("")}</div>`;
// The same squares, faint, behind the first page of a chapter.
const squares = `<svg viewBox="0 0 210 276" width="210mm" height="276mm">${Array.from({ length: 18 * 14 }, (_, i) => {
  const [x, y] = [i % 18, Math.floor(i / 18)];
  return `<rect x="${x * 11.8 + 0.6}" y="${y * 11.8 + 0.6}" width="9.2" height="9.2" rx="1" fill="${[15, 34, 107].includes(i) ? "#ffb79c" : "#ebe4d9"}"/>`;
}).join("")}</svg>`;
// The subtitle without its closing dates, which the cover already shows.
const about = (e: Edition) => `${e.subtitle.split(".")[0]}.`;
const cover = (e: Edition) =>
  `<section class="cover"><div class="mark"><img src="${logo}" alt="">Connective Labs</div><div class="period">${e.period}</div>${grid}<h1>${e.title}</h1><p>${about(e)}</p></section>`;

function html(e: Edition, pages: Map<number, number>): string {
  const contents = e.parts
    .map((c) => `<li><a href="#c${c.n}"><b>${c.n}</b><span>${inline(c.title)}</span><em style="font-style:normal">${pages.get(c.n) ?? ""}</em></a></li>`).join("");
  const chapters = e.parts.map((c) => {
    let body = md(placeExhibits(c.body, dir, (svg) => `<figure>${svg}</figure>`));
    const p = c.picture;
    let photo = p ? `<img class="photo ${p.place}" src="${data(p.file, "image/jpeg")}" alt="">` : "";
    if (p?.beside) {
      const heading = `<h3>${inline(p.beside)}</h3>`;
      if (!body.includes(heading)) throw new Error(`Chapter ${c.n} has no heading "${p.beside}" for its picture.`);
      body = body.replace(heading, () => heading + photo);
      photo = "";
    }
    const behind = e.background === "photo" && p ? `<div class="behind photo-behind" style="background-image:url(${data(p.file, "image/jpeg")})"></div>`
      : e.background === "pattern" ? `<div class="behind pattern-behind">${squares}</div>` : "";
    return `<section class="chapter" id="c${c.n}">${behind}${photo}<header><span class="n">${c.n}</span><h2>${inline(c.title)}</h2><p class="line">${inline(c.line)}</p></header><div class="view">${md(c.view)}</div>${body}</section>`;
  }).join("");
  return `<!doctype html><html lang="en-SG"><head><meta charset="utf-8"><title>${e.title}, ${e.period}</title><meta name="author" content="Connective Labs"><style>${css}</style></head><body>${cover(e)}<section class="front"><h2>Before you read</h2>${md(e.before)}<ul class="contents">${contents}</ul></section>${chapters}<section class="back"><h2>About this report</h2>${portrait}${md(e.about)}<div class="notice"><h3>Important notice</h3>${md(e.notice)}</div></section></body></html>`;
}

async function print(page: Page, e: Edition, pages: Map<number, number>, file: string) {
  await page.setContent(html(e, pages), { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.pdf({ path: file, preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
}

const e = readEdition(dir);
const pdf = join(content, `${e.slug}.pdf`);
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
try {
  const page = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
  // Twice: the first print shows which page each chapter starts on, and the second writes it in the contents.
  await print(page, e, new Map(), pdf);
  const sheets = execFileSync("pdftotext", ["-layout", pdf, "-"], { encoding: "utf8", maxBuffer: 1 << 26 }).split("\f");
  const flat = sheets.map((s) => s.replace(/\s+/g, " "));
  const starts = new Map(e.parts.map((c) => [c.n, flat.findIndex((s) => s.includes(c.line.slice(0, 40).replace(/\s+/g, " "))) + 1]));
  if ([...starts.values()].some((n) => n < 3)) throw new Error("Couldn't find where each chapter starts.");
  await print(page, e, starts, pdf);
  await page.locator(".cover").screenshot({ path: join(covers, `${e.slug}.png`) });

  const card = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await card.setContent(`<style>${css} .og{position:relative;width:1200px;height:630px;background:#091426;color:#fbf8f3;overflow:hidden}.og .mark{position:absolute;left:72px;top:64px;display:flex;gap:14px;align-items:center;font:600 30px "Instrument Sans";letter-spacing:-.03em}.og .mark img{height:36px;filter:invert(1) brightness(3)}.og h1{position:absolute;left:72px;bottom:150px;width:560px;font-size:84px;line-height:1.02;color:inherit;letter-spacing:-.03em}.og p{position:absolute;left:72px;bottom:64px;font-size:28px;color:#fbf8f3b8;margin:0}.og .grid{position:absolute;right:72px;top:75px;width:480px;display:grid;grid-template-columns:repeat(10,1fr);gap:13px}.og .grid i{aspect-ratio:1;border-radius:4px;background:#ffffff1f}.og .grid i.on{background:#ff6b35}</style><div class="og"><div class="mark"><img src="${logo}">Connective Labs</div><h1>${e.title}</h1><p>${e.period}</p>${grid}</div>`);
  await card.evaluate(() => document.fonts.ready.then(() => undefined));
  await card.locator(".og").screenshot({ path: join(og, `${e.slug}.png`) });

  const open = e.parts.find((c) => c.n === e.open);
  if (!open) throw new Error("The open chapter isn't in this edition.");
  const count = sheets.filter((s) => s.trim()).length;
  // The drawing goes in whole, so its words are drawn in the website's own typeface.
  const body = placeExhibits(open.body, dir, (svg) => `<figure>${svg.replace(/\s*\n\s*/g, " ")}</figure>`);
  writeFileSync(join(content, `${e.slug}.md`), `**${open.view}**\n\n${body}\n`);
  writeFileSync(join(content, `${e.slug}.json`), JSON.stringify({
    slug: e.slug, title: e.title, edition: e.edition, period: e.period, subtitle: about(e), opening: e.before.split("\n\n")[0], pages: count, open: e.open,
    chapters: e.parts.map(({ n, title, line }) => ({ n, title, line })),
  }, null, 2) + "\n");
  console.log(`${pdf}: ${count} pages, ${e.parts.length} chapters, and its page, cover and sharing picture.`);
} finally {
  await browser.close();
}
