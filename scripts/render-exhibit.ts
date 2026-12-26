// npx tsx scripts/render-exhibit.ts <exhibit.json> [out-folder]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { draw, type Exhibit } from "../lib/exhibits/exhibit.ts";

const [file, out = "."] = process.argv.slice(2);
if (!file) throw new Error("Give the exhibit file to draw.");
const read = JSON.parse(readFileSync(file, "utf8")) as Exhibit | Exhibit[];
mkdirSync(out, { recursive: true });
for (const e of Array.isArray(read) ? read : [read]) {
  const to = join(out, `${basename(file, ".json")}-${e.number}.svg`);
  writeFileSync(to, await draw(e));
  console.log(to);
}
