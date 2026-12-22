// The two tools. stdio, HTTP and the CLI all answer through callTool, which is what
// keeps their results identical.

import { CHANCE_MODEL, scoreDraft, ScoreXInputError } from "../../lib/score-x/score.ts";
import { ACTION_WEIGHTS, WEIGHTS_SOURCE } from "../../lib/score-x/weights.ts";

const DRAFT_SCHEMA = {
  type: "object",
  properties: {
    text: { type: "string", description: "The post." },
    posts: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 50, description: "A thread, in order." },
    hasMedia: { type: "boolean", description: "True when the post carries an image or video." },
  },
  additionalProperties: false,
} as const;

export const TOOLS = [
  {
    name: "score_post",
    description:
      "Score one draft post or thread the way X's home mixer would weigh it: the sum of X's own action weights times an estimate of each action's chance, the parts behind the score, and the top fixes. Deterministic, text only.",
    inputSchema: DRAFT_SCHEMA,
  },
  {
    name: "score_weights",
    description: "The action weights the scorer uses, with the repository and commit they came from, and what their chances assume.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
] as const;

export interface ToolOutcome {
  payload: Record<string, unknown>;
  isError: boolean;
}

export function callTool(name: string, args: Record<string, unknown>): ToolOutcome {
  if (name === "score_weights") {
    return {
      payload: {
        weights: ACTION_WEIGHTS,
        source: WEIGHTS_SOURCE,
        chances: { estimate: true, note: "Our guesses at each action's chance, not figures from X.", model: CHANCE_MODEL },
      },
      isError: false,
    };
  }
  if (name === "score_post") {
    try {
      return { payload: scoreDraft(args) as unknown as Record<string, unknown>, isError: false };
    } catch (error) {
      if (error instanceof ScoreXInputError) {
        return { payload: { error: { code: error.code, message: error.message } }, isError: true };
      }
      throw error;
    }
  }
  return { payload: { error: { code: "unknown_tool", message: `no tool named ${name}` } }, isError: true };
}
