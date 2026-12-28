// The T07 guardrails as hard fails. The checks themselves stay in lib/guardrails; this
// module only feeds them a draft and says how to clear each failure.

import { PLATFORM_CHAR_LIMITS } from "../../guardrails/config.ts";
import {
  runGuardrails,
  type CheckName,
  type CheckResult,
  type GuardrailConfig,
} from "../../guardrails/index.ts";
import type { SignalContext, Violation } from "./shared.ts";

const quoted = (reason: string): string => /"(.+)"/.exec(reason)?.[1] ?? "";

const INSTRUCTIONS: Record<CheckName, (result: CheckResult, context: SignalContext) => string> = {
  client_name: () => "Remove the client's name; describe the business by its trade instead.",
  banned_word: (result) => `Replace the banned word "${quoted(result.reason)}" with plain wording.`,
  em_dash: () => "Replace every em dash with a comma, a full stop or a colon.",
  platform_length: (_, { draft, input }) => {
    const limit = PLATFORM_CHAR_LIMITS[input.platform] ?? 0;
    return `Cut at least ${[...draft.body].length - limit} characters to fit the ${input.platform} limit of ${limit}.`;
  },
  never_says: (result) => `Remove "${quoted(result.reason)}"; this character never says it.`,
  ai_label: () => "Set the AI label on the draft before it can be published.",
  tk_ong_bio: () => "Say who makes the page, such as \"By Connective Labs\", and nothing about the character being real or made up.",
  tk_ong_claims: () => "Remove the claim of a real qualification, client or result.",
  story_claims: () => "Take out the words that say the story is real or made up.",
  policy_source: () => "Put the source URL for the claim in `links`, or remove the claim.",
  election_period: () =>
    "Hold this policy post until the election period ends, or take the policy content out. A person must review it.",
};

export function violationsFrom(results: readonly CheckResult[], context: SignalContext): Violation[] {
  return results
    .filter((result) => !result.pass)
    .map((result) => ({
      check: result.check,
      reason: result.reason,
      instruction: INSTRUCTIONS[result.check](result, context),
    }));
}

export function guardrailViolations(context: SignalContext, config: GuardrailConfig): Violation[] {
  const { input, persona, draft, policy } = context;
  const report = runGuardrails(
    {
      draft,
      ...(persona ? { bible: { never_says: persona.neverSays } } : {}),
      ...(input.bio !== undefined ? { tkOngBio: input.bio } : {}),
      // With no date the period cannot be judged here; the compliance signals refuse it.
      postDate: input.postDate ?? "",
      isPolicyPost: policy,
    },
    config,
  );
  return violationsFrom(report.results, context);
}
