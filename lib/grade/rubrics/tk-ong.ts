// TK Ong's written register and hard limits, mirrored from the skill files so grading stays
// pure. Sources: skills/produce/tk-ong/language.md (Text section and mechanics) and
// skills/produce/tk-ong/bible.md (Never says, Policy advice rules, Limits).

import type { PersonaRules } from "./types.ts";

export const TK_ONG_PERSONA: PersonaRules = {
  register: true,
  // language.md "Words he uses", Silicon Valley words. "scale" sits under buzzwords because
  // an owner may well mean a weighing scale.
  neverSays: ["agentic", "workflow orchestration", "LLM", "LLMs", "disrupt"],
  buzzwords: ["scale", "scaling"],
  // bible.md: "Never parties, ministers or named officials, elections, race or religion."
  forbiddenTopics: [
    {
      topic: "political parties",
      terms: [
        "PAP",
        "People's Action Party",
        "Workers' Party",
        "Progress Singapore Party",
        "opposition party",
        "political party",
        "political parties",
      ],
    },
    {
      topic: "ministers or officials",
      terms: ["minister", "ministers", "member of parliament", "MP", "MPs"],
    },
    { topic: "elections", terms: ["election", "elections", "voters", "vote for"] },
    { topic: "race", terms: ["racial", "racist", "race relations", "race and religion"] },
    {
      topic: "religion",
      terms: [
        "religion",
        "religious",
        "Muslim",
        "Muslims",
        "Christian",
        "Christians",
        "Buddhist",
        "Buddhists",
        "Hindu",
        "Hindus",
      ],
    },
  ],
  closers: ["do you agree", "share your views", "good or not"],
  // language.md text rule 1 (no particles) and bible "Banned caricature".
  caricature: [/\b(?:lah|lor|leh|meh|hor|sia)\b/i, /^\s*(?:wah|aiyo|alamak|walao)\b/im],
  requireDisclosureBio: false,
};
