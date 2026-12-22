// grade-content on the command line.
//
//   npm run --silent grade:cli -- [draft.json] [--layer2] [--rubric <name>]
//   npm run --silent grade:cli -- --list-rubrics
//
// The JSON comes from the file, or from stdin when no file is given. One object is graded
// like grade_content; an array, or { "items": [...] }, like grade_batch. The result JSON
// goes to stdout.
//
// Exit code: 0 every draft passed, 1 at least one hard fail, 2 invalid input or usage.

import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { isRecord } from "../../lib/grade/input.ts";
import { callTool, contextFromEnv, type ToolOutcome } from "./tools.ts";

const USAGE = "usage: grade-content [draft.json] [--layer2] [--rubric <name>] | --list-rubrics";

const refused = (code: string, message: string): ToolOutcome => ({
  payload: { error: { code, message } },
  isError: true,
});

async function grade(): Promise<ToolOutcome> {
  let args;
  try {
    args = parseArgs({
      allowPositionals: true,
      options: {
        layer2: { type: "boolean" },
        rubric: { type: "string" },
        "list-rubrics": { type: "boolean" },
      },
    });
  } catch {
    return refused("usage", USAGE);
  }
  const { values, positionals } = args;
  const context = contextFromEnv(process.env);
  if (values["list-rubrics"]) return callTool("list_rubrics", {}, context);

  const file = positionals[0];
  // Reading stdin from a terminal would sit there looking hung.
  if (positionals.length > 1 || (file === undefined && process.stdin.isTTY)) return refused("usage", USAGE);

  let raw: string;
  try {
    raw = readFileSync(file === undefined || file === "-" ? 0 : file, "utf8");
  } catch {
    return refused("unreadable_input", "the input could not be read");
  }
  let json: unknown;
  try {
    // Windows editors and PowerShell pipes often prefix a byte-order mark.
    json = JSON.parse(raw.replace(/^\uFEFF/, ""));
  } catch {
    return refused("invalid_json", "the input is not valid JSON");
  }

  const withFlags = (item: unknown): unknown =>
    isRecord(item)
      ? { ...item, ...(values.layer2 ? { layer2: true } : {}), ...(values.rubric ? { rubric: values.rubric } : {}) }
      : item;
  const items = Array.isArray(json) ? json : isRecord(json) && Array.isArray(json.items) ? json.items : undefined;
  return items === undefined
    ? callTool("grade_content", withFlags(json), context)
    : callTool("grade_batch", { items: items.map(withFlags) }, context);
}

function exitCode({ payload, isError }: ToolOutcome): number {
  if (isError) return 2;
  const results = (Array.isArray(payload.results) ? payload.results : [payload]) as Record<string, any>[];
  if (results.some((result) => result.error !== undefined)) return 2;
  return results.some((result) => result.layer1?.passed === false) ? 1 : 0;
}

let outcome: ToolOutcome;
try {
  outcome = await grade();
} catch (error) {
  // A half-set election period, say: a configuration fault, not the draft's.
  outcome = refused("config", error instanceof Error ? error.message : "grading failed");
}
process.stdout.write(`${JSON.stringify(outcome.payload, null, 2)}\n`);
process.exitCode = exitCode(outcome);
