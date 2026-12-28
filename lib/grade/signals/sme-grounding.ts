// Is this about a Singapore owner's actual week, or advice that could be posted anywhere?

import { isLeonPersonalX, numbersIn, phraseHits, type Evaluation, type SignalContext } from "./shared.ts";

export function smeGroundingSignals({ input, text, tokens, words, rubric }: SignalContext): Evaluation[] {
  if (isLeonPersonalX(input)) return [];
  const { figures, worded } = numbersIn(text);
  const local = [
    ...phraseHits(tokens, rubric.grounding.localTerms),
    ...rubric.grounding.localAcronyms.filter((acronym) => words.includes(acronym)),
  ];
  const generic = phraseHits(tokens, rubric.grounding.genericTerms);
  const numbered = figures + worded > 0;
  const vague = local.length > 0 ? 0 : Math.min(1, generic.length / 2) * (numbered ? 0.5 : 1);

  return [
    {
      id: "sme.concrete_number",
      group: "sme_grounding",
      value: figures >= 2 ? 1 : figures === 1 ? 0.75 : worded > 0 ? 0.5 : 0,
      reason: numbered ? `${figures} figure(s) and ${worded} spelled-out number(s).` : "No concrete number.",
      fix: "Give real figures in digits: a price in S$, a percentage, or hours saved or lost.",
    },
    {
      id: "sme.local_context",
      group: "sme_grounding",
      value: local.length >= 2 ? 1 : local.length === 1 ? 0.6 : 0,
      reason: local.length > 0 ? `Local detail: ${local.join(", ")}.` : "No local detail.",
      fix: "Add a detail a Singapore owner lives with: GST, CPF, MOM, payroll, rent, a supplier or a named estate.",
    },
    {
      id: "sme.generic_advice",
      group: "sme_grounding",
      value: vague,
      reason: vague > 0 ? `Generic advice: ${generic.join(", ")}, with no local detail.` : "Not generic advice.",
      fix: `Replace ${generic.map((term) => `"${term}"`).join(", ")} with what one Singapore business actually did.`,
    },
  ];
}
