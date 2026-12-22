// npm run opinions:map -- [file]
// Writes the map as Markdown, to /private/opinions-map.md unless a file is named.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { LOCAL_MODEL } from "../../lib/opinions/embed/local.ts";
import { buildOpinionMap, renderOpinionMap } from "../../lib/opinions/map.ts";
import { createOpinionStore } from "../../lib/opinions/store.ts";

const target = process.argv[2] ?? "private/opinions-map.md";
const store = createOpinionStore();
const map = await buildOpinionMap(store, LOCAL_MODEL);
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, renderOpinionMap(map));

console.log(
  `Wrote ${map.entries.length} positions and ${map.needsLeon.length} pairs for Leon to ${target}.`,
);
store.close();
