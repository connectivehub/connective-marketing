// Checks infographic Reels from their storyboards, before anything is built.
//
//   node scripts/reel.ts <storyboard.json> [more.json]    every rule, with what to fix
//   node scripts/reel.ts questions                        the rules, as questions
//   node scripts/reel.ts motion <motion.json>             the moves against the motion rules
//   npm run reel -- look <folder> [--box]                 stills of a built Reel on one page
//   npm run reel -- render <folder>                       the video and its cover
//   npm run reel -- voice <folder>                        voice.wav from Gemini, needs GEMINI_API_KEY
//
// Needs Node 22.18 or later and nothing installed. A file may hold one storyboard, or a list of them.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { checkMotion, type Score } from "../lib/reels/motion.ts";
import { checkReel, passes, RULES, type Storyboard } from "../lib/reels/check.ts";

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error("usage: node scripts/reel.ts <storyboard.json> [more.json] | questions");
  process.exit(2);
}
if (files[0] === "voice") {
  if (!files[1]) {
    console.error("usage: npm run reel -- voice <folder>");
    process.exit(2);
  }
  execFileSync(process.platform === "win32" ? "python" : "python3", [fileURLToPath(new URL("../video/reel-voice.py", import.meta.url)), files[1]], { stdio: "inherit" });
  process.exit(0);
}
if (files[0] === "motion") {
  if (!files[1]) {
    console.error("usage: node scripts/reel.ts motion <motion.json>");
    process.exit(2);
  }
  const findings = checkMotion(JSON.parse(readFileSync(files[1], "utf8")) as Score);
  for (const { scene, rule, ok, found, wants } of findings) console.log(`${ok ? "ok  " : "FAIL"}  ${scene.padEnd(24)} ${rule.padEnd(8)} ${found.padEnd(8)} wants ${wants}`);
  process.exit(findings.every(({ ok }) => ok) ? 0 : 1);
}
// Loaded only here, so the check still runs with nothing installed.
if (files[0] === "look" || files[0] === "render") {
  if (!files[1]) {
    console.error(`usage: npm run reel -- ${files[0]} <folder>`);
    process.exit(2);
  }
  const build = await import("../video/reel-build.ts");
  if (files[0] === "look") await build.look(files[1], files.includes("--box"));
  else await build.render(files[1]);
  process.exit(0);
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
