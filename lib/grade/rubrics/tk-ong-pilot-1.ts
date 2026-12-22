// The TK Ong pilot rubric: "Kopi and Cashflow" Pilot #1.
//
// It spreads DEFAULT_RUBRIC, so every weight, list and compliance rule the default rubric
// uses stays as it is. It adds three things of its own:
//
//   - the bio must say TK Ong is fictional, not merely be reminded of it;
//   - policy and divisive posts stay out of the approval queue until Leon approves the
//     category, and they are the only categories blocked;
//   - the weekly mix is recorded as data for whoever plans the week. A single draft cannot be
//     counted against a weekly total, so no grader can enforce it. See docs/GRADE-CONTENT.md.
//
// Sources for the rules it inherits: skills/produce/tk-ong/bible.md (Policy advice rules,
// Weekly mix, Limits) and skills/produce/tk-ong/language.md (Text section).

import { DEFAULT_RUBRIC } from "./default.ts";
import { TK_ONG_PERSONA } from "./tk-ong.ts";
import type { Rubric } from "./types.ts";

export const TK_ONG_PILOT_1: Rubric = {
  ...DEFAULT_RUBRIC,
  name: "tk-ong-pilot-1",
  version: "1.0.0",
  description:
    "Kopi and Cashflow pilot: TK Ong's written register, a bio that says he is fictional, and policy or divisive posts held back from the queue.",
  personas: {
    ...DEFAULT_RUBRIC.personas,
    tk_ong: {
      ...TK_ONG_PERSONA,
      requireDisclosureBio: true,
      // bible.md: "Never parties, ministers or named officials, elections, race or religion."
      // The officialdom terms are this pilot's addition; each is matched as whole words.
      forbiddenTopics: TK_ONG_PERSONA.forbiddenTopics.map((topic) =>
        topic.topic === "ministers or officials"
          ? {
              ...topic,
              terms: [
                ...topic.terms,
                "named official",
                "named officials",
                "civil servant",
                "civil servants",
                "permanent secretary",
                "statutory board",
              ],
            }
          : topic,
      ),
    },
  },
  blockedCategories: ["policy", "divisive"],
  weeklyMix: { useful: 5, divisive: 1, ai: 1 },
};
