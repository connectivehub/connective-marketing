// Makes the vectors the scoring reads: one for every take and every question in
// the sample set, saved to tests/opinions/fixtures/vectors.json. Run it once,
// after a change of model, with `npx tsx scripts/opinions/embed-fixtures.ts`.
// It is the only step that downloads the model; scoring and tests never do.

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createLocalEmbedder } from "../../lib/opinions/embed/local.ts";

interface Question {
  id: string;
  position: string;
  words: string;
}

interface Take {
  id: string;
  words: string;
}

const fixtures = new URL("../../tests/opinions/fixtures/", import.meta.url);
const takes = JSON.parse(readFileSync(new URL("takes.json", fixtures), "utf8")) as Take[];
const questions = JSON.parse(readFileSync(new URL("questions.json", fixtures), "utf8")) as Question[];

const embedder = createLocalEmbedder();
const round = (vector: number[]) => vector.map((value) => Number(value.toFixed(5)));

const takesWithDate = takes.map((take, index) => ({ take, index }));
takesWithDate.sort((left, right) => left.take.id.localeCompare(right.take.id));

const takeVectors = await embedder.embed(
  takesWithDate.map(({ take }) => take.words),
  "passage",
);
const questionVectors = await embedder.embed(
  questions.map((question) => question.words),
  "query",
);

const vectors: Record<string, unknown> = {
  model: embedder.model,
  size: embedder.size,
  rounded: 5,
  takes: Object.fromEntries(takesWithDate.map(({ take }, index) => [take.id, round(takeVectors[index])])),
  questions: Object.fromEntries(questions.map((question, index) => [question.id, round(questionVectors[index])])),
};

writeFileSync(new URL("vectors.json", fixtures), JSON.stringify(vectors) + "\n");

console.log(
  `${embedder.model} (${embedder.size} numbers): ${takes.length} takes and ${questions.length} questions -> ${fileURLToPath(new URL("vectors.json", fixtures))}`,
);
