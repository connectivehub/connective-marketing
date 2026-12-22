// Shared by the grade-content tests. Every post here is invented or taken from the sample
// takes in skills/produce/tk-ong/; client names are placeholders.

import type { GuardrailConfig } from "../../lib/guardrails/index.ts";
import { gradeContent } from "../../lib/grade/index.ts";
import type { Rubric } from "../../lib/grade/rubrics/index.ts";
import type { GradeInput, GradeResult, Signal } from "../../lib/grade/types.ts";

export const CONFIG: GuardrailConfig = { clientBlocklist: ["Zephyr Holdings"] };

export const ELECTION: GuardrailConfig = {
  ...CONFIG,
  electionPeriod: { start: "2026-12-01", end: "2026-12-31" },
};

/** A grounded LinkedIn post that passes every check. */
export const GOOD_LINKEDIN = [
  "A supplier waited 45 days for a S$3,200 invoice because one person had to approve it.",
  "That person was on MC.",
  "We moved the approval to a rule: under S$5,000 with a matching quotation pays itself.",
  "Payroll week is calmer now. The boss checks 2 exceptions, not 60 invoices.",
  "What is the one approval in your company that stops when someone is away?",
].join("\n\n");

/** skills/produce/tk-ong/language.md, today's Facebook take. */
export const TK_FACEBOOK = [
  "Hi friends,",
  "Today a young man came to my office. He offered to build a system for me, free of charge.",
  "I asked him one question. After one year, who will look after it?",
  "He said he will be busy with his studies. Hehehe.",
  "Building is cheap now. Looking after it is the real cost. A system that nobody looks after stops working when you need it most.",
  "My suggestion: ask for the maintenance price first.",
  "Good or not?",
].join("\n\n");

/** skills/produce/tk-ong/language.md, today's Instagram caption. */
export const TK_INSTAGRAM = [
  "Hi friends,",
  "Someone offers your business a free system? Ask one question first.",
  "Who will look after it after one year?",
  "Building is cheap. Looking after it is the real cost.",
  "Show this to your partner before you sign.",
  "#SingaporeSME #SmallBusiness",
].join("\n");

export function grade(
  text: string,
  over: Partial<GradeInput> = {},
  guardrails: GuardrailConfig = CONFIG,
  rubric?: Rubric,
): GradeResult {
  return gradeContent(
    { text, platform: "linkedin", identity: "leon", ...over },
    { guardrails, ...(rubric ? { rubric } : {}) },
  );
}

export function signal(result: GradeResult, id: string): Signal {
  const found = result.layer1.signals.find((candidate) => candidate.id === id);
  if (found === undefined) throw new Error(`no ${id} signal`);
  return found;
}

export const failedChecks = (result: GradeResult): string[] => result.layer1.hardFails.map((fail) => fail.check);
