// npm run eval:opinions
// Prints the one number, its three parts, the baseline and the holdout, and
// exits with an error below the finish line in docs/handoff/CAPY-OPINION-MAP.md.
// It reads only the fixtures, so it needs no database and no model.

import { readFileSync } from "node:fs";
import { checkFinishLine, scoreOpinions, type SampleSet } from "../../lib/opinions/score.ts";

const dir = new URL("../../tests/opinions/fixtures/", import.meta.url);
const read = <T>(name: string): T => JSON.parse(readFileSync(new URL(name, dir), "utf8")) as T;

const sample: SampleSet = {
  takes: read("takes.json"),
  key: read("key.json"),
  questions: read("questions.json"),
  split: read("split.json"),
  vectors: read("vectors.json"),
};

const all = scoreOpinions(sample, "all");
const main = scoreOpinions(sample, "main");
const holdout = scoreOpinions(sample, "holdout");
const finish = checkFinishLine(all, main, holdout);

const line = (label: string, report: typeof all) =>
  `${label.padEnd(8)} ${String(report.score).padStart(5)}  search ${report.parts.search.toFixed(1).padStart(5)}/50  grouping ${report.parts.grouping.toFixed(1).padStart(5)}/35  changed minds ${report.parts.changedMinds.toFixed(1).padStart(5)}/15  review list ${report.reviewPairs}`;

console.log(`\nOpinion map score, ${all.questionsScored} questions on the whole sample\n`);
console.log(line("all", all));
console.log(line("main", main));
console.log(line("holdout", holdout));
console.log(
  `\nbaseline ${all.baseline} (search ${all.baselineParts.search.toFixed(1)}, grouping ${all.baselineParts.grouping.toFixed(1)}, changed minds ${all.baselineParts.changedMinds.toFixed(1)}), margin ${all.margin}\n`,
);
for (const check of finish.lines) console.log(`${check.passed ? "pass" : "FAIL"}  ${check.check}: ${check.detail}`);
console.log(`\n${finish.passed ? "The finish line is met." : "The finish line is not met."}\n`);

process.exit(finish.passed ? 0 : 1);
