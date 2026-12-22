// POFMA, FICA and election-period flags, on top of what T07 already checks. These are
// deterministic flags that send a draft to a person and a lawyer, not a legal opinion.

import { checkElectionPeriod, checkPolicySource, checkTkOngBio } from "../../guardrails/checks.ts";
import { POLICY_KEYWORDS } from "../../guardrails/config.ts";
import type { GuardrailConfig } from "../../guardrails/index.ts";
import type { BlockedCategory } from "../rubrics/index.ts";
import { violationsFrom } from "./guardrails.ts";
import { phraseHits, type Evaluation, type SignalContext, type Violation } from "./shared.ts";

const BLOCKED: Record<BlockedCategory, { phrase: string; fix: string }> = {
  policy: {
    phrase: "a policy post",
    fix: "Hold it until Leon approves the policy category, or take the policy content out.",
  },
  divisive: {
    phrase: "a divisive post",
    fix: "Hold it until Leon approves the divisive category, or change it to a useful post.",
  },
};

function policyViolations(context: SignalContext, config: GuardrailConfig): Violation[] {
  const { input, draft, policy, officialClaim } = context;
  const violations: Violation[] = [];

  // T07 runs these two for TK Ong only; every identity answers to POFMA and election rules.
  if (input.identity !== "tk_ong") {
    violations.push(
      ...violationsFrom(
        [checkPolicySource(draft, policy), checkElectionPeriod(policy, input.postDate ?? "", config.electionPeriod)],
        context,
      ),
    );
  }

  if (officialClaim && (input.links ?? []).length === 0) {
    violations.push({
      check: "policy_source",
      reason:
        "Flagged for human review: the post says what an official body did or will do, with no source in links.",
      instruction: "Put the official source URL in `links`, or remove the claim.",
    });
  }

  if (policy && config.electionPeriod !== undefined && input.postDate === undefined) {
    violations.push({
      check: "election_period",
      reason: "Flagged for human review: a policy post has no postDate while an election period is set.",
      instruction: "Give `postDate`, so the post can be judged against the election period.",
    });
  }

  return violations;
}

/**
 * A category the rubric keeps out of the approval queue. Policy is what the grader already
 * detects plus the rubric's own words for it; divisive has to be declared, because no wording
 * says a take is meant to split readers.
 */
function blockedCategory(context: SignalContext): Violation[] {
  const { rubric, input, policy, tokens } = context;
  const blocked = rubric.blockedCategories ?? [];
  const isPolicy = policy || phraseHits(tokens, rubric.blockedPolicyTerms ?? []).length > 0;
  const hits = [
    ...(isPolicy && blocked.includes("policy") ? (["policy"] as const) : []),
    ...(input.isDivisive === true && blocked.includes("divisive") ? (["divisive"] as const) : []),
  ];
  if (hits.length === 0) return [];
  return [
    {
      check: "blocked_category",
      reason: `Blocked from the approval queue: this rubric holds ${hits
        .map((hit) => BLOCKED[hit].phrase)
        .join(" and ")} until Leon approves that category.`,
      instruction: hits.map((hit) => BLOCKED[hit].fix).join(" "),
    },
  ];
}

function foreignInterference(context: SignalContext): Violation[] {
  const { rubric, text, tokens } = context;
  const framing = rubric.compliance.foreignFraming.map((pattern) => pattern.exec(text)?.[0]).find(Boolean);
  if (framing === undefined) return [];
  if (phraseHits(tokens, [...POLICY_KEYWORDS, ...rubric.compliance.politicsTerms]).length === 0) return [];
  return [
    {
      check: "foreign_interference",
      reason: `Flagged for human review (FICA): "${framing}" in a post about Singapore politics or policy.`,
      instruction: "Remove the foreign-actor framing about politics. A person and a lawyer must review any such post.",
    },
  ];
}

function forbiddenTopics(context: SignalContext): Violation[] {
  const { persona, tokens } = context;
  return (persona?.forbiddenTopics ?? [])
    .filter(({ terms }) => phraseHits(tokens, terms).length > 0)
    .map(({ topic }) => ({
      check: "forbidden_topic" as const,
      reason: `The character never writes about ${topic}.`,
      instruction: `Remove every mention of ${topic}.`,
    }));
}

/** The disclosure reminder every TK Ong post carries, and the stricter rule a pilot can turn on. */
function disclosure(context: SignalContext): { violations: Violation[]; evaluations: Evaluation[] } {
  const { input, persona } = context;
  if (input.identity !== "tk_ong") return { violations: [], evaluations: [] };

  let reason = "Reminder: the page bio must say TK Ong is a fictional character. Pass `bio` to have it checked.";
  if (input.bio !== undefined) {
    reason = checkTkOngBio(input.bio).reason;
  }
  const violations: Violation[] =
    persona?.requireDisclosureBio && input.bio === undefined
      ? [
          {
            check: "tk_ong_bio",
            reason: "This rubric needs the page bio to check the fictional disclosure, and none was given.",
            instruction: "Pass the page bio in `bio`.",
          },
        ]
      : [];
  return {
    violations,
    evaluations: [{ id: "compliance.tk_ong_disclosure", group: "compliance", value: 0, reason }],
  };
}

export function complianceSignals(
  context: SignalContext,
  config: GuardrailConfig,
): { violations: Violation[]; evaluations: Evaluation[] } {
  const bio = disclosure(context);
  return {
    violations: [
      ...policyViolations(context, config),
      ...foreignInterference(context),
      ...forbiddenTopics(context),
      ...blockedCategory(context),
      ...bio.violations,
    ],
    evaluations: bio.evaluations,
  };
}
