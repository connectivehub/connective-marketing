// Takes invisible characters and odd spaces out of a draft.
//
//   node scripts/ig-tools/strip.ts <draft.txt>            the clean text on stdout
//   node scripts/ig-tools/strip.ts <draft.txt> --write    the file itself, rewritten
//
// What was taken out is listed on stderr. --write needs a file, and is the safe way in
// Windows PowerShell, where ">" changes the encoding.
//
// Needs Node 22.18 or later and nothing installed. Exit code: 0 done, 2 wrong call.

import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { invisibleIn, stripInvisible } from "../../lib/guardrails/text.ts";
import { readInput, refuse } from "./input.ts";

const USAGE = "usage: node scripts/ig-tools/strip.ts <draft.txt|-> [--write]";

let args;
try {
  args = parseArgs({ allowPositionals: true, options: { write: { type: "boolean" } } });
} catch {
  refuse(USAGE);
}
const { values, positionals } = args;
if (values.write && (positionals[0] === undefined || positionals[0] === "-")) refuse(USAGE);
const draft = readInput(positionals, USAGE);
const found = invisibleIn(draft);
console.error(found.length > 0 ? `took out ${found.join(", ")}` : "nothing to take out");
if (values.write) writeFileSync(positionals[0]!, stripInvisible(draft));
else process.stdout.write(stripInvisible(draft));
