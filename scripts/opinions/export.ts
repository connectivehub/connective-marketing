// npm run opinions:export -- <folder>
// Writes takes.json, positions.json and links.json into a folder (private/ is
// ignored by git), so the map can leave the database at any time.

import { exportOpinions, writeOpinionExport } from "../../lib/opinions/export.ts";
import { createOpinionStore } from "../../lib/opinions/store.ts";

const folder = process.argv[2] ?? "private/opinions-export";
const store = createOpinionStore();
const exported = await exportOpinions(store);
const written = writeOpinionExport(exported, folder);

console.log(
  `Exported ${exported.takes.length} takes, ${exported.positions.length} positions and ${exported.links.length} links to ${folder}:`,
);
for (const path of written) console.log(`  ${path}`);
store.close();
