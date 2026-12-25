// npm run week -- <past|check|show|build|release|send> <folder>. SPEC.md explains each one.

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { loadGuardrailConfig } from "../lib/guardrails/index.ts";
import { createBufferPublisher } from "../lib/week/buffer.ts";
import { checkWeek, showWeek, type CheckOptions } from "../lib/week/check.ts";
import { freeze, readApproval, readWeek, WeekError } from "../lib/week/files.ts";
import { appendPast, pastBrief, readPast, rowsFromGo } from "../lib/week/past.ts";
import { releaseWeek, sendRelease, type SendResult } from "../lib/week/send.ts";

const save = (folder: string, name: string, value: unknown): void =>
  writeFileSync(path.join(folder, name), `${JSON.stringify(value, null, 2)}\n`);

/** Today in Singapore, YYYY-MM-DD. */
const today = (now: Date): string => new Date(now.getTime() + 8 * 3_600_000).toISOString().slice(0, 10);

function report({ sent, skipped, stopped }: SendResult): void {
  for (const post of sent) console.log(`sent     ${post.id} ${post.due_at}`);
  for (const line of skipped) console.log(`skipped  ${line}`);
  if (stopped !== undefined) throw new WeekError([`stopped at ${stopped}`]);
}

/** Holds words.txt, past.jsonl and the weeks. Never part of this repo. */
const PRIVATE_DIR = process.env.PRIVATE_DIR?.trim() ?? "";
const pastFile = PRIVATE_DIR && path.join(PRIVATE_DIR, "past.jsonl");

/** words.txt has one name or phrase on each line. Lines that start with # are notes. */
function guardrails() {
  const file = PRIVATE_DIR && path.join(PRIVATE_DIR, "words.txt");
  const words = file ? readFileSync(file, "utf8").split("\n").filter((line) => !line.startsWith("#")).join(",") : "";
  return loadGuardrailConfig({
    ...process.env,
    GUARDRAIL_CLIENT_BLOCKLIST: [process.env.GUARDRAIL_CLIENT_BLOCKLIST ?? "", words].join(","),
  });
}

async function main([command, folder, target]: string[]): Promise<void> {
  const now = new Date();
  const past = pastFile ? readPast(pastFile) : undefined;
  if (command === "past") return console.log(pastBrief(past ?? [], today(now)));
  if (!command || !folder) throw new WeekError(["usage: npm run week -- <past|check|show|build|release|send> <folder>"]);
  const options: CheckOptions = { today: today(now), guardrails: guardrails(), ...(past ? { past } : {}) };

  switch (command) {
    case "show":
      return console.log(showWeek(folder, readWeek(folder)));
    case "check":
    case "build": {
      const week = readWeek(folder);
      const problems = checkWeek(folder, week, options);
      if (problems.length > 0) throw new WeekError(problems.map(({ piece, problem }) => `${piece}: ${problem}`));
      if (options.guardrails.clientBlocklist.length === 0) {
        console.warn("note     PRIVATE_DIR isn't set, so private names and past posts weren't checked");
      }
      if (command === "check") return console.log(showWeek(folder, week));
      const { buildVideos } = await import("../video/build.ts");
      await buildVideos(folder, week);
      const batch = freeze(folder, week);
      save(folder, "batch.json", batch);
      return console.log(`frozen   ${batch.pieces.length} posts, ${batch.fingerprint.slice(0, 12)}`);
    }
    case "release": {
      if (!target) throw new WeekError(["usage: npm run week -- release <private folder> <posts folder>"]);
      if (!pastFile) throw new WeekError(["PRIVATE_DIR isn't set, so past posts can't be checked or added to"]);
      const release = releaseWeek(folder, target, { ...options, now });
      if (!release.rehearsal) {
        const dates = Object.fromEntries(release.posts.map((post) => [post.id, today(new Date(post.due_at))]));
        appendPast(pastFile, rowsFromGo(folder, readWeek(folder), readApproval(folder)!, dates));
      }
      return console.log(`released ${release.posts.length} posts${release.rehearsal ? ", as a rehearsal" : ""}`);
    }
    case "send": {
      const publisher = createBufferPublisher(process.env.BUFFER_API_KEY?.trim() ?? "");
      const result = await sendRelease(folder, publisher, { guardrails: options.guardrails, now });
      save(folder, "sent.json", result.sent);
      return report(result);
    }
    default:
      throw new WeekError([`unknown command "${command}"`]);
  }
}

main(process.argv.slice(2)).catch((error: unknown) => {
  const lines = error instanceof WeekError ? error.problems : [(error as Error).message];
  for (const line of lines) console.error(`refused  ${line}`);
  process.exitCode = 1;
});
