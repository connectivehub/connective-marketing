// The three tools. stdio, HTTP and the CLI all answer through callTool, which is what keeps
// their results identical.

import { loadGuardrailConfig, type GuardrailConfig } from "../../lib/guardrails/index.ts";
import { gradeContent } from "../../lib/grade/index.ts";
import { GRADE_INPUT_SCHEMA, GradeInputError, isRecord, parseGradeInput } from "../../lib/grade/input.ts";
import { addTasteVerdict } from "../../lib/grade/layer2.ts";
import { findRubric, listRubrics } from "../../lib/grade/rubrics/index.ts";
import type { GradeResult } from "../../lib/grade/types.ts";

export const BATCH_LIMIT = 200;

export const TOOLS = [
  {
    name: "grade_content",
    description:
      "Grade one draft post. Returns a 0-100 score, hard fails, per-signal breakdown and concrete fixes. Deterministic unless layer2 is set.",
    inputSchema: GRADE_INPUT_SCHEMA,
  },
  {
    name: "grade_batch",
    description:
      "Grade many drafts at once. Results come back in the order given; an invalid item gets an error in its place.",
    inputSchema: {
      type: "object",
      properties: { items: { type: "array", minItems: 1, maxItems: BATCH_LIMIT, items: GRADE_INPUT_SCHEMA } },
      required: ["items"],
      additionalProperties: false,
    },
  },
  {
    name: "list_rubrics",
    description: "Names and versions of the rubrics a draft can be graded against.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
] as const;

export interface ToolContext {
  guardrails: GuardrailConfig;
}

export function contextFromEnv(env: Record<string, string | undefined>): ToolContext {
  return { guardrails: loadGuardrailConfig(env) };
}

export interface ToolError {
  error: { code: string; message: string };
}

export interface ToolOutcome {
  payload: Record<string, unknown>;
  isError: boolean;
}

function toError(error: unknown): ToolError {
  if (error instanceof GradeInputError) return { error: { code: error.code, message: error.message } };
  throw error;
}

async function gradeOne(value: unknown, context: ToolContext): Promise<GradeResult> {
  const input = parseGradeInput(value);
  const rubric = findRubric(input.rubric)!;
  const result = gradeContent(input, { guardrails: context.guardrails, rubric });
  return input.layer2 ? addTasteVerdict(input, result, rubric) : result;
}

async function run(name: string, args: unknown, context: ToolContext): Promise<object> {
  if (name === "list_rubrics") return { rubrics: listRubrics() };
  if (name === "grade_content") return gradeOne(args, context);
  if (name !== "grade_batch") throw new GradeInputError("invalid_input", "unknown tool");

  const items = isRecord(args) ? args.items : undefined;
  if (!Array.isArray(items) || items.length === 0 || items.length > BATCH_LIMIT) {
    throw new GradeInputError("invalid_input", `items must be an array of 1 to ${BATCH_LIMIT} drafts`);
  }
  // One at a time, so layer2 does not fire a burst of judge calls.
  const results: (GradeResult | ToolError)[] = [];
  for (const item of items) {
    results.push(await gradeOne(item, context).catch(toError));
  }
  return { results };
}

export async function callTool(name: string, args: unknown, context: ToolContext): Promise<ToolOutcome> {
  try {
    return { payload: { ...(await run(name, args, context)) }, isError: false };
  } catch (error) {
    return { payload: { ...toError(error) }, isError: true };
  }
}
