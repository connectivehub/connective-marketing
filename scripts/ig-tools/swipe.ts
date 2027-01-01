// Ranks collected Reels by how far each beat its own account.
//
//   node scripts/ig-tools/swipe.ts <reels.tsv> [--min 10] [--out swipe.md] [--json]
//
// The file is tab-separated, one Reel a row, under a first row naming the columns:
// account, followers, median, views, hook, and link if you have it. `median` is that account's
// usual recent views. `--min` keeps only the posts that beat it that many times.
// Keep the file and --out in the private half: this repo is public.
//
// Needs Node 22.18 or later and nothing installed. Exit code: 0 done, 2 wrong call or no usable rows.

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { outliers, rankReels, readReels, showSwipe, swipeMarkdown } from "../../lib/ig-tools/swipe.ts";
import { readInput, refuse } from "./input.ts";

const USAGE = "usage: node scripts/ig-tools/swipe.ts <reels.tsv|-> [--min <times>] [--out <swipe.md>] [--json]";

let args;
try {
  args = parseArgs({ allowPositionals: true, options: { out: { type: "string" }, json: { type: "boolean" }, min: { type: "string" } } });
} catch {
  refuse(USAGE);
}
const { values, positionals } = args;
const { reels, skipped } = readReels(readInput(positionals, USAGE));
for (const line of skipped) console.error(`skipped  ${line}`);
if (reels.length === 0) refuse("no usable rows: each needs views and a hook, tab-separated");
const min = values.min === undefined ? undefined : Number(values.min);
if (min !== undefined && !(min > 0)) refuse(USAGE);
const kept = min === undefined ? reels : outliers(reels, min);
if (kept.length === 0) refuse(`none of the ${reels.length} rows beat its account's median ${min} times`);
const file = rankReels(kept);
console.log(values.json ? JSON.stringify(file, null, 2) : showSwipe(file));
if (values.out) {
  mkdirSync(path.dirname(path.resolve(values.out)), { recursive: true });
  writeFileSync(values.out, swipeMarkdown(file));
  console.error(`wrote ${values.out}`);
}
