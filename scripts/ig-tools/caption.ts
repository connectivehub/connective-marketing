// Shows what the Instagram feed shows of a caption, and checks the rest.
//
//   node scripts/ig-tools/caption.ts <caption.txt> [--keywords "quote tool,invoice"] [--truncate 125] [--json]
//
// Needs Node 22.18 or later and nothing installed. Exit code: 0 ready or only warnings,
// 1 something has to be fixed, 2 wrong call or an empty caption.

import { parseArgs } from "node:util";
import { lintCaption, showCaption } from "../../lib/ig-tools/caption.ts";
import { positive, readInput, refuse } from "./input.ts";

const USAGE = 'usage: node scripts/ig-tools/caption.ts <caption.txt|-> [--keywords "a,b"] [--truncate <characters>] [--json]';

let args;
try {
  args = parseArgs({ allowPositionals: true, options: { keywords: { type: "string" }, truncate: { type: "string" }, json: { type: "boolean" } } });
} catch {
  refuse(USAGE);
}
const { values, positionals } = args;
const cut = positive(values.truncate, USAGE);
const caption = readInput(positionals, USAGE);
if (!caption.trim()) refuse("the caption is empty");
const report = lintCaption(caption, { ...(cut ? { cut } : {}), ...(values.keywords ? { keywords: values.keywords.split(",") } : {}) });
console.log(values.json ? JSON.stringify(report, null, 2) : showCaption(report));
process.exitCode = report.verdict === "FIX" ? 1 : 0;
