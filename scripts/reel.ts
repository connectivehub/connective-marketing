// Checks infographic Reels from their storyboards, before anything is built.
//
//   node scripts/reel.ts <storyboard.json> [more.json]    every rule, with what to fix
//   node scripts/reel.ts questions                        the rules, as questions
//
// Needs Node 22.18 or later and nothing installed. A file may hold one storyboard, or a list of them.

import { readFileSync } from "node:fs";
import { checkReel, passes, RULES, type Storyboard } from "../lib/reels/check.ts";

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error("usage: node scripts/reel.ts <storyboard.json> [more.json] | questions");
  process.exit(2);
}
if (files[0] === "questions") {
  for (const [rule, { asks }] of Object.entries(RULES)) console.log(`${rule.padEnd(14)} ${asks}`);
  process.exit(0);
}

let failed = false;
for (const file of files) {
  const read = JSON.parse(readFileSync(file, "utf8")) as Storyboard | Storyboard[];
  for (const board of [read].flat()) {
    const results = checkReel(board);
    const good = passes(results);
    failed ||= !good;
    console.log(`\n${good ? "PASS" : "FAIL"}  ${board.id}${board.seen_to !== undefined && board.seen_to < board.seconds ? `, seen to second ${board.seen_to}` : ""}`);
    for (const { rule, answer, why } of results) if (answer !== "pass") console.log(`      ${answer.padEnd(8)} ${rule.padEnd(14)} ${why.join(". ")}`);
  }
}
process.exit(failed ? 1 : 0);
