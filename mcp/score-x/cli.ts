// score-x on the command line.
//
//   npm run --silent score:cli -- [draft.json]
//   npm run --silent score:cli -- --weights
//
// The JSON comes from the file, or from stdin when no file is given: either a
// string, or { "text": ... } / { "posts": [...] } with an optional hasMedia. The
// result JSON goes to stdout.
//
// Exit code: 0 scored, 2 invalid input or usage.

import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { callTool, type ToolOutcome } from "./tools.ts";

const USAGE = "usage: score-x [draft.json] | --weights";

const refused = (code: string, message: string): ToolOutcome => ({
  payload: { error: { code, message } },
  isError: true,
});

async function main(): Promise<ToolOutcome> {
  let parsed;
  try {
    parsed = parseArgs({ allowPositionals: true, options: { weights: { type: "boolean" } } });
  } catch {
    return refused("usage", USAGE);
  }
  const { values, positionals } = parsed;
  if (values.weights) return callTool("score_weights", {});

  const file = positionals[0];
  if (positionals.length > 1 || (file === undefined && process.stdin.isTTY)) return refused("usage", USAGE);

  let raw: string;
  try {
    raw = readFileSync(file === undefined || file === "-" ? 0 : file, "utf8");
  } catch {
    return refused("unreadable_input", "the input could not be read");
  }
  let json: unknown;
  try {
    json = JSON.parse(raw.replace(/^\uFEFF/, ""));
  } catch {
    return refused("invalid_json", "the input is not valid JSON");
  }
  return callTool("score_post", typeof json === "string" ? { text: json } : (json as Record<string, unknown>));
}

const outcome = await main();
process.stdout.write(`${JSON.stringify(outcome.payload, null, 2)}\n`);
// process.exit would drop whatever of a long answer a pipe has not yet taken.
process.exitCode = outcome.isError ? 2 : 0;
