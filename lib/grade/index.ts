// The grading core: Layer 1. Pure and deterministic, with no model call and no network, so
// the same input and config always give the same result.

import type { GuardrailConfig } from "../guardrails/index.ts";
import { findRubric, type Rubric } from "./rubrics/index.ts";
import { antiSlopSignals } from "./signals/anti-slop.ts";
import { complianceSignals } from "./signals/compliance.ts";
import { guardrailViolations } from "./signals/guardrails.ts";
import { personaSignals } from "./signals/persona.ts";
import { platformSignals } from "./signals/platform.ts";
import { repeatSignals } from "./signals/repeat.ts";
import { buildContext, type Evaluation, type Violation } from "./signals/shared.ts";
import { smeGroundingSignals } from "./signals/sme-grounding.ts";
import { xRankingSignals } from "./signals/x-ranking.ts";
import type { Fix, GradeInput, GradeResult, Signal } from "./types.ts";

export type * from "./types.ts";

export interface GradeConfig {
  guardrails: GuardrailConfig;
  /** Used instead of the rubric the input names. */
  rubric?: Rubric;
}

export class UnknownRubricError extends Error {
  constructor(name: string) {
    super(`unknown rubric "${name}"`);
    this.name = "UnknownRubricError";
  }
}

// Points lost at which a fix counts as a large gain.
const LARGE_GAIN = 4;

const round = (value: number): number => Math.round(value * 100) / 100;

/** Positive weights of the signals that ran share out 100 points; penalties are points off. */
function toSignals(evaluations: readonly Evaluation[], rubric: Rubric): Signal[] {
  const available = evaluations.reduce((sum, { id }) => sum + Math.max(0, rubric.weights[id]), 0);
  return evaluations.map(({ id, group, value, reason }) => {
    const weight = rubric.weights[id];
    const maxScore = weight > 0 ? round((weight / available) * 100) : 0;
    // `|| 0` keeps an unused penalty from reading as -0.
    const score = weight > 0 ? round(value * maxScore) : round(value * weight) || 0;
    return { id, group, weight, score, maxScore, reason };
  });
}

function toFixes(violations: readonly Violation[], evaluations: readonly Evaluation[], signals: Signal[]): Fix[] {
  const gains = evaluations.flatMap((evaluation, index) => {
    const { score, maxScore } = signals[index]!;
    const gain = round(maxScore - score);
    return gain > 0 && evaluation.fix ? [{ signal: evaluation.id, instruction: evaluation.fix, gain }] : [];
  });
  gains.sort((a, b) => b.gain - a.gain || (a.signal < b.signal ? -1 : 1));
  return [
    ...violations.map(({ check, instruction }) => ({ signal: check, instruction, priority: 1 as const })),
    ...gains.map(({ signal, instruction, gain }) => ({
      signal,
      instruction,
      priority: gain >= LARGE_GAIN ? (2 as const) : (3 as const),
    })),
  ];
}

export function gradeContent(input: GradeInput, config: GradeConfig): GradeResult {
  const rubric = config.rubric ?? findRubric(input.rubric);
  if (rubric === undefined) throw new UnknownRubricError(input.rubric!);

  const context = buildContext(input, rubric);
  const compliance = complianceSignals(context, config.guardrails);
  const repeat = repeatSignals(context);

  // T07 and the compliance layer can flag the same rule; the first reason stands.
  const violations = [
    ...guardrailViolations(context, config.guardrails),
    ...compliance.violations,
    ...repeat.violations,
  ].filter((violation, index, all) => all.findIndex((other) => other.check === violation.check) === index);

  const evaluations = [
    ...xRankingSignals(context),
    ...smeGroundingSignals(context),
    ...platformSignals(context),
    ...personaSignals(context),
    ...antiSlopSignals(context),
    ...repeat.evaluations,
    ...compliance.evaluations,
  ];
  const signals = toSignals(evaluations, rubric);
  const total = signals.reduce((sum, signal) => sum + signal.score, 0);
  const passed = violations.length === 0;

  return {
    rubric: rubric.name,
    rubricVersion: rubric.version,
    layer1: {
      score: passed ? round(Math.min(100, Math.max(0, total))) : 0,
      passed,
      hardFails: violations.map(({ check, reason }) => ({ check, reason })),
      signals,
      fixes: toFixes(violations, evaluations, signals),
    },
  };
}
