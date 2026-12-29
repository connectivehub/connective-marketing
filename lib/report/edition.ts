// Reads one edition of The Connective Take (the private folder's work/<edition>/report) into the parts that
// the PDF and the website both use. The chapter files stay the master: nothing here changes a word except
// chapter numbers, which close up when a chapter is held back.
import { existsSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";

export interface EditionPlan {
  slug: string;
  title: string;
  edition: string;
  period: string;
  /** Chapter files in reading order. A held chapter is simply not listed. */
  chapters: string[];
  /** The chapter anyone can read on the website, counted from 1 in reading order. */
  open: number;
  /** Where each chapter's photograph goes, by the first two parts of its file name. A band when it isn't said. */
  pictures?: Record<string, { place: Place; /** The heading it stands beside. At the start of the chapter when it isn't said. */ beside?: string }>;
  /** Behind the first page of each chapter: its own photograph, faded, or the cover's squares. */
  background?: "photo" | "pattern";
}
/** band: across the top, edge to edge. corner: top right, with the title beside it. margin: a tall crop at the left edge. side: right of the text, further in. */
export type Place = "band" | "corner" | "margin" | "side";
export interface Picture { file: string; place: Place; beside?: string }
export interface Chapter { n: number; title: string; line: string; view: string; body: string; picture?: Picture }
export interface Edition extends EditionPlan { subtitle: string; before: string; about: string; notice: string; parts: Chapter[] }

const NOTES = /\n---\s*\n+## Notes, not for the report[\s\S]*$/;
const EXHIBIT = /^\[Exhibit (\d+)\]$/gm;

/** A page without its file header and the working notes at its foot. */
export function readerText(raw: string): string {
  return raw.replace(/^---\n[\s\S]*?\n---\n/, "").replace(NOTES, "").trim();
}

/** One photograph per chapter, in pictures/ under the first two parts of the chapter file's name. All chapters have one, or none. */
function pictures(dir: string, { chapters: files, pictures: places = {} }: EditionPlan): (Picture | undefined)[] {
  const names = files.map((file) => basename(file).split(/[-.]/).slice(0, 2).join("-"));
  const stray = Object.keys(places).filter((name) => !names.includes(name));
  if (stray.length) throw new Error(`A picture is placed in a chapter that isn't in this edition: ${stray.join(", ")}`);
  const found = names.map((name) => join(dir, "pictures", `${name}.jpg`));
  const missing = found.filter((file) => !existsSync(file));
  if (missing.length === files.length) return files.map(() => undefined);
  if (missing.length) throw new Error(`Some chapters have a picture and these don't: ${missing.map((file) => basename(file)).join(", ")}`);
  return found.map((file, i) => ({ file, ...(places[names[i]] ?? { place: "band" }) }));
}

function chapter(raw: string, n: number): Chapter & { was: number } {
  const text = readerText(raw);
  const m = /^## Chapter (\d+): (.+)\n+\*([^*]+)\*\n+\*\*([\s\S]+?)\*\*\n+([\s\S]+)$/.exec(text);
  if (!m) throw new Error(`Chapter ${n} doesn't open with a title, one line in italics and the view in bold.`);
  return { was: Number(m[1]), n, title: m[2].trim(), line: m[3].trim(), view: m[4].trim(), body: m[5].trim() };
}

export function readEdition(dir: string): Edition {
  const read = (name: string) => readFileSync(join(dir, name), "utf8");
  const plan = JSON.parse(read("edition.json")) as EditionPlan;
  const drafts = plan.chapters.map((file, i) => chapter(read(file), i + 1));
  const now = new Map(drafts.map((c) => [c.was, c.n]));
  const renumber = (s: string) =>
    s.replace(/\b([Cc]hapter) (\d+)\b/g, (_, word: string, was: string) => {
      const n = now.get(Number(was));
      if (!n) throw new Error(`The text points to chapter ${was}, which isn't in this edition.`);
      return `${word} ${n}`;
    });
  const photos = pictures(dir, plan);
  const parts = drafts.map(({ n, title, line, view, body }, i) => ({ n, title, line, view: renumber(view), body: renumber(body), picture: photos[i] }));

  const front = readerText(read("front-pages.md"));
  const [, subtitle] = /\n\*([^*]+)\*\n/.exec(front) ?? [];
  const before = front.split("## Before you read")[1]?.trim();
  const [about, notice] = readerText(read("back-pages.md")).replace("## About this report", "").split("### Important notice");
  if (!subtitle || !before || !notice) throw new Error("The front or back pages have lost a heading.");
  return { ...plan, subtitle, before, about: about.trim(), notice: notice.trim(), parts };
}

/** Puts each drawn exhibit where its marker stands, and fails if a drawing or a marker is missing. */
export function placeExhibits(body: string, dir: string, wrap: (svg: string, n: number) => string): string {
  return body.replace(EXHIBIT, (_, n: string) => {
    const file = exhibitFile(dir, Number(n));
    return wrap(readFileSync(file, "utf8").trim(), Number(n));
  });
}

export function exhibitFile(dir: string, n: number): string {
  for (let c = 1; c <= 20; c++) {
    const file = join(dir, "exhibits", `chapter-${String(c).padStart(2, "0")}-exhibit-${n}.svg`);
    if (existsSync(file)) return file;
  }
  throw new Error(`Exhibit ${n} isn't drawn yet.`);
}
