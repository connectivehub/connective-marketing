// npm run opinions:search -- "should I pay for this tool" [--pillar market] [--topic pricing]
// [--tool Notion] [--status current] [--from 2026-01-01] [--to 2026-12-31] [--limit 5]
// Answers with the positions behind the question, and the takes behind them.

import { createLocalEmbedder } from "../../lib/opinions/embed/local.ts";
import { loadSearchCandidates, rankPositions, type SearchFilter } from "../../lib/opinions/search.ts";
import { createOpinionStore } from "../../lib/opinions/store.ts";

const argv = process.argv.slice(2);
const flags: Record<string, string> = {};
const words: string[] = [];
for (const [index, arg] of argv.entries()) {
  if (arg.startsWith("--")) flags[arg.slice(2)] = argv[index + 1] ?? "";
  else if (!(argv[index - 1] ?? "").startsWith("--")) words.push(arg);
}

const query = words.join(" ").trim();
if (query === "") {
  console.error('Usage: npm run opinions:search -- "should I pay for this tool" [--topic pricing]');
  process.exit(2);
}

const filter: SearchFilter = {
  ...(flags.pillar ? { pillar: flags.pillar } : {}),
  ...(flags.topic ? { topic: flags.topic } : {}),
  ...(flags.tool ? { tool: flags.tool } : {}),
  ...(flags.status ? { status: flags.status } : {}),
  ...(flags.from ? { from: flags.from } : {}),
  ...(flags.to ? { to: flags.to } : {}),
};
const limit = Number(flags.limit ?? 5);

const embedder = createLocalEmbedder();
const store = createOpinionStore();
const { candidates } = await loadSearchCandidates(store, embedder.model);
if (candidates.length === 0) {
  console.error("There are no positions yet: import takes and group them first.");
  store.close();
  process.exit(1);
}
const [queryVector] = await embedder.embed([query], "query");
const hits = rankPositions(query, queryVector, candidates, { filter, limit });

console.log(`${hits.length} of ${candidates.length} positions fit "${query}":\n`);
for (const [index, hit] of hits.entries()) {
  const position = hit.position;
  console.log(`${index + 1}. ${position.view}  [${hit.score.toFixed(3)}]`);
  console.log(
    `   ${position.id} · ${position.status}${position.pillar ? ` · ${position.pillar}` : ""} · ${position.topic}${position.tool ? ` · ${position.tool}` : ""} · held ${position.first_held} to ${position.last_said}`,
  );
  for (const take of hit.takes) console.log(`   - ${take.date} ${take.source_ref}: ${take.words}`);
  console.log();
}
store.close();
