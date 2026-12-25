import type { Asset, CharacterBible } from "../schemas/types.ts";
import type { GuardrailConfig } from "./config.ts";
import {
  checkAiLabel,
  checkBannedWords,
  checkClientName,
  checkElectionPeriod,
  checkEmDash,
  checkNeverSays,
  checkPlatformLength,
  checkPolicySource,
  checkStoryClaims,
  checkTkOngBio,
  checkTkOngClaims,
  isPolicyPost,
  publishedTexts,
  type CheckResult,
  type GuardrailDraft,
} from "./checks.ts";

export { loadGuardrailConfig, type GuardrailConfig } from "./config.ts";
export type { CheckName, CheckResult, GuardrailDraft } from "./checks.ts";

export interface GuardrailInput {
  draft: GuardrailDraft;
  assets?: ReadonlyArray<Pick<Asset, "ai_generated">>;
  bible?: Pick<CharacterBible, "never_says">;
  /** The TK Ong profile or bio text, when the profile is being checked. */
  tkOngBio?: string;
  /** Banned words the producer uses on purpose, such as "transformation" in a mocking line. */
  allowedWords?: string[];
  /** Intended publish date, YYYY-MM-DD. The election period is judged against it. */
  postDate: string;
  /** The post tells a made-up story. Always true for TK Ong. */
  fiction?: boolean;
  /** Marks a post as policy content regardless of its wording. */
  isPolicyPost?: boolean;
}

export interface GuardrailReport {
  /** True only when every check passes. A failing report blocks the draft. */
  passed: boolean;
  results: CheckResult[];
  failures: CheckResult[];
}

/**
 * Runs every guardrail check on a draft. Pure and deterministic: no model
 * calls, no network. It never changes a draft's status, so approval still
 * comes only from Leon.
 */
export function runGuardrails(input: GuardrailInput, config: GuardrailConfig): GuardrailReport {
  const { draft } = input;
  const texts = publishedTexts(draft);
  const results: CheckResult[] = [
    checkClientName(texts, config.clientBlocklist),
    checkBannedWords(texts, input.allowedWords ?? []),
    checkEmDash(texts),
    checkPlatformLength(draft),
    checkAiLabel(draft, input.assets ?? []),
  ];

  if (input.bible !== undefined) {
    results.push(checkNeverSays(texts, input.bible));
  }

  if (input.fiction === true || draft.identity === "tk_ong") results.push(checkStoryClaims(texts));

  if (draft.identity === "tk_ong") {
    if (input.tkOngBio !== undefined) results.push(checkTkOngBio(input.tkOngBio));
    results.push(checkTkOngClaims(texts));
    const policy = isPolicyPost(draft, input.isPolicyPost);
    results.push(checkPolicySource(draft, policy));
    results.push(checkElectionPeriod(policy, input.postDate, config.electionPeriod));
  }

  const failures = results.filter((result) => !result.pass);
  return { passed: failures.length === 0, results, failures };
}
