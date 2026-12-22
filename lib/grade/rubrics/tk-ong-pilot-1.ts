// The TK Ong pilot rubric: Kopi and Cashflow Pilot #1. It spreads DEFAULT_RUBRIC, so the
// weights, lists and compliance rules are the default's; what it adds is what the pilot
// demands, from skills/produce/tk-ong/bible.md and language.md.

import { DEFAULT_RUBRIC } from "./default.ts";
import { TK_ONG_PERSONA } from "./tk-ong.ts";
import type { PlatformRules, Rubric } from "./types.ts";

// skills/produce/tk-ong/platforms/. The pilot publishes to these four only, so they carry
// their own formats and the default bands stay for every other platform.
const X: PlatformRules = {
  idealChars: { min: 60, max: 200 },
  maxHashtags: 1,
  penalisesLinks: true,
  greeting: { line: "Hi friends,", mode: "banned" },
};
const THREADS: PlatformRules = {
  idealChars: { min: 40, max: 300 },
  maxHashtags: 0,
  penalisesLinks: true,
  greeting: { line: "Hi friends,", mode: "banned" },
};
const INSTAGRAM: PlatformRules = {
  idealChars: { min: 60, max: 600 },
  maxHashtags: 3,
  penalisesLinks: true,
  captionLines: { min: 2, max: 5 },
  greeting: { line: "Hi friends,", mode: "required" },
};
// platforms/facebook.md asks for 40 to 120 words. At about six characters a word that is
// roughly 240 to 720 characters, and characters are what this grader can count.
const FACEBOOK: PlatformRules = {
  idealChars: { min: 240, max: 720 },
  maxHashtags: 0,
  penalisesLinks: true,
  greeting: { line: "Hi friends,", mode: "required" },
};

export const TK_ONG_PILOT_1: Rubric = {
  ...DEFAULT_RUBRIC,
  name: "tk-ong-pilot-1",
  version: "1.0.0",
  description:
    "Kopi and Cashflow pilot: TK Ong's written register and per-platform formats, a bio that says he is fictional, and policy or divisive posts held back from the queue.",
  platforms: { ...DEFAULT_RUBRIC.platforms, x: X, threads: THREADS, instagram: INSTAGRAM, facebook: FACEBOOK },
  personas: {
    ...DEFAULT_RUBRIC.personas,
    tk_ong: {
      ...TK_ONG_PERSONA,
      requireDisclosureBio: true,
      // bible.md bans parties, ministers or named officials, elections, race and religion;
      // the pilot also catches the wider officialdom wording, as whole words.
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
