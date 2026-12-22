// npm run opinions:import -- <file.json>
// Reads a JSON list of takes, refuses the bad ones one by one with their ids,
// and says what went in. The store address comes from the opinion store, so a
// move to Turso changes nothing here.

import { readFileSync } from "node:fs";
import { loadGuardrailConfig } from "../../lib/guardrails/config.ts";
import { importTakes } from "../../lib/opinions/import.ts";
import { createOpinionStore } from "../../lib/opinions/store.ts";

const file = process.argv[2];
if (!file) {
  console.error("Usage: npm run opinions:import -- <file.json>");
  process.exit(2);
}

let entries: unknown;
try {
  entries = JSON.parse(readFileSync(file, "utf8"));
} catch (error) {
  console.error(`Could not read ${file}: ${(error as Error).message}`);
  process.exit(2);
}

const { clientBlocklist } = loadGuardrailConfig(process.env);
const store = createOpinionStore();
const result = await importTakes(entries, store, { blocklist: clientBlocklist });

console.log(`Imported ${result.imported.length} takes, ${result.unchanged} already there.`);
for (const refused of result.refused) {
  console.error(`Refused entry ${refused.index}: ${refused.reason}`);
}
console.log(`${await store.countTakes()} takes in the store.`);
store.close();
process.exit(result.refused.length === 0 ? 0 : 1);
