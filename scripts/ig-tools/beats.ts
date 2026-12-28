// Times a Reel script into a beat sheet. One spoken line a row, in a plain text file.
//
//   node scripts/ig-tools/beats.ts <script.txt> [--target 30] [--wpm 150] [--json]
//
// Needs Node 22.18 or later and nothing installed. Exit code: 0 done, 2 wrong call or no words.

import { parseArgs } from "node:util";
import { beatSheet, showBeats } from "../../lib/ig-tools/beats.ts";
import { positive, readInput, refuse } from "./input.ts";

const USAGE = "usage: node scripts/ig-tools/beats.ts <script.txt|-> [--target <seconds>] [--wpm <rate>] [--json]";

let args;
try {
  args = parseArgs({ allowPositionals: true, options: { target: { type: "string" }, wpm: { type: "string" }, json: { type: "boolean" } } });
} catch {
  refuse(USAGE);
}
const { values, positionals } = args;
const target = positive(values.target, USAGE);
const wpm = positive(values.wpm, USAGE);
const sheet = beatSheet(readInput(positionals, USAGE), { ...(target ? { target } : {}), ...(wpm ? { wpm } : {}) });
if (!sheet) refuse("the script has no words");
console.log(values.json ? JSON.stringify(sheet, null, 2) : showBeats(sheet));
