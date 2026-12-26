// npx tsx scripts/render-exhibit.ts <exhibit.json> [out-folder]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { draw, type Exhibit } from "../lib/exhibits/exhibit.ts";
import { docCode, drawStory, scene, STORIES, type Story } from "../lib/exhibits/story.ts";

const [file, out = "."] = process.argv.slice(2);
if (!file) throw new Error("Give the exhibit file to draw.");
const read = JSON.parse(readFileSync(file, "utf8")) as Exhibit | Story | (Exhibit | Story)[];
const isStory = (e: Exhibit | Story): e is Story => (STORIES as readonly string[]).includes(e.kind);
mkdirSync(out, { recursive: true });
for (const e of Array.isArray(read) ? read : [read]) {
  const name = `${basename(file, ".json")}-${e.number}`;
  const to = join(out, `${name}.svg`);
  writeFileSync(to, isStory(e) ? drawStory(e) : await draw(e));
  // The same picture as a chart for a Claude Doc.
  if (isStory(e)) writeFileSync(join(out, `${name}.doc.txt`), docCode(name, scene(e)));
  console.log(to);
}
