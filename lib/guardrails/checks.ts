import type {
  CharacterBible,
  Draft,
  DraftSlide,
} from "../schemas/types.ts";
import {
  BANNED_TERMS,
  EM_DASH,
  MAKER_BYLINE,
  PLATFORM_CHAR_LIMITS,
  POLICY_KEYWORDS,
  SAYS_FICTION,
  SAYS_REAL,
  TK_ONG_REAL_CLAIM_PATTERNS,
  TK_ONG_SHOP_RULE,
  type GuardrailConfig,
} from "./config.ts";
import { containsName, containsPhrase, tokenize } from "./text.ts";

export type CheckName =
  | "client_name"
  | "banned_word"
  | "em_dash"
  | "platform_length"
  | "never_says"
  | "ai_label"
  | "tk_ong_bio"
  | "tk_ong_claims"
  | "story_claims"
  | "policy_source"
  | "election_period";

/** One check's verdict. `pass: false` blocks the draft; its reason says why. */
export interface CheckResult {
  check: CheckName;
  pass: boolean;
  reason: string;
}

/** The fields of a draft the checks read. `notes` is internal and never published. */
export type GuardrailDraft = Pick<
  Draft,
  "identity" | "platform" | "body" | "script" | "slides" | "ai_label_required"
> & { notes?: string };

/** Every piece of text that would be published for the draft. */
export function publishedTexts(draft: GuardrailDraft): string[] {
  const slideTexts = (draft.slides ?? []).flatMap((slide: DraftSlide) => [
    slide.heading,
    slide.text,
  ]);
  return [draft.body, draft.script ?? "", ...slideTexts].filter((text) => text.length > 0);
}

export function checkClientName(texts: string[], blocklist: string[]): CheckResult {
  const tokensPerText = texts.map(tokenize);
  for (const name of blocklist) {
    if (tokensPerText.some((tokens) => containsName(tokens, name))) {
      return {
        check: "client_name",
        pass: false,
        reason: "The text names a client on the blocklist.",
      };
    }
  }
  return { check: "client_name", pass: true, reason: "No blocklisted client name appears." };
}

export function checkBannedWords(texts: string[], allowedWords: string[]): CheckResult {
  const allowed = new Set(allowedWords.map((word) => word.toLowerCase()));
  const tokensPerText = texts.map(tokenize);
  for (const term of BANNED_TERMS) {
    if (allowed.has(term)) continue;
    if (tokensPerText.some((tokens) => containsPhrase(tokens, term))) {
      return {
        check: "banned_word",
        pass: false,
        reason: `The text uses the banned word "${term}".`,
      };
    }
  }
  return { check: "banned_word", pass: true, reason: "No banned word appears." };
}

export function checkEmDash(texts: string[]): CheckResult {
  if (texts.some((text) => text.includes(EM_DASH))) {
    return { check: "em_dash", pass: false, reason: "The text contains an em dash." };
  }
  return { check: "em_dash", pass: true, reason: "No em dash appears." };
}

export function checkPlatformLength(draft: GuardrailDraft): CheckResult {
  const limit = PLATFORM_CHAR_LIMITS[draft.platform];
  if (limit === null) {
    return {
      check: "platform_length",
      pass: true,
      reason: `${draft.platform} has no length limit set.`,
    };
  }
  const length = [...draft.body].length;
  if (length > limit) {
    return {
      check: "platform_length",
      pass: false,
      reason: `${length} characters is over the ${draft.platform} limit of ${limit}.`,
    };
  }
  return {
    check: "platform_length",
    pass: true,
    reason: `${length} characters is within the ${draft.platform} limit of ${limit}.`,
  };
}

export function checkNeverSays(texts: string[], bible: Pick<CharacterBible, "never_says">): CheckResult {
  const tokensPerText = texts.map(tokenize);
  for (const phrase of bible.never_says) {
    if (tokensPerText.some((tokens) => containsPhrase(tokens, phrase))) {
      return {
        check: "never_says",
        pass: false,
        reason: `The text uses a phrase the character never says: "${phrase}".`,
      };
    }
  }
  return { check: "never_says", pass: true, reason: "No never-says phrase appears." };
}

export function checkAiLabel(
  draft: GuardrailDraft,
  assets: ReadonlyArray<{ ai_generated: boolean }>,
): CheckResult {
  const hasAiAsset = assets.some((asset) => asset.ai_generated);
  if (hasAiAsset && !draft.ai_label_required) {
    return {
      check: "ai_label",
      pass: false,
      reason: "An AI-generated asset has no AI label set on the draft.",
    };
  }
  return {
    check: "ai_label",
    pass: true,
    reason: hasAiAsset ? "The AI-generated asset carries its AI label." : "No AI-generated asset.",
  };
}

export function checkTkOngBio(bio: string): CheckResult {
  const fail = (reason: string): CheckResult => ({ check: "tk_ong_bio", pass: false, reason });
  if (!MAKER_BYLINE.test(bio)) return fail("The page bio does not say Connective Labs makes it.");
  if (SAYS_FICTION.test(bio)) return fail("The page bio says it is fiction, which Leon asked us not to do.");
  if (SAYS_REAL.test(bio)) return fail("The page bio claims the character or story is real.");
  return { check: "tk_ong_bio", pass: true, reason: "The bio says who makes the page." };
}

/** For a made-up character or story: it says neither that it is fiction nor that it happened. */
export function checkStoryClaims(texts: string[]): CheckResult {
  const fail = (reason: string): CheckResult => ({ check: "story_claims", pass: false, reason });
  if (texts.some((text) => SAYS_REAL.test(text))) return fail("The post claims a made-up story is real.");
  if (texts.some((text) => SAYS_FICTION.test(text))) {
    return fail("The post says it is fiction, which Leon asked us not to do.");
  }
  return { check: "story_claims", pass: true, reason: "The post makes no claim about being real or made up." };
}

export function checkTkOngClaims(texts: string[]): CheckResult {
  for (const text of texts) {
    const claim = TK_ONG_REAL_CLAIM_PATTERNS.find((pattern) => pattern.test(text));
    if (claim !== undefined) {
      return {
        check: "tk_ong_claims",
        pass: false,
        reason: "The TK Ong post claims a real qualification, client or result.",
      };
    }
  }
  return { check: "tk_ong_claims", pass: true, reason: "No real claim appears." };
}

const FACTUAL_CLAIM = /\d|%|\baccording to\b|\bdata (shows|show)\b|\bstudy\b/i;
const SOURCE_PRESENT = /https?:\/\/|\bsource\s*:/i;

export function isPolicyPost(draft: GuardrailDraft, declared: boolean | undefined): boolean {
  if (declared === true) return true;
  const texts = publishedTexts(draft);
  // Only the shop rule's own words are cut, so any other policy or government word still counts.
  const read =
    draft.identity === "tk_ong" ? texts.map((text) => text.replace(TK_ONG_SHOP_RULE, " ")) : texts;
  const tokens = tokenize(read.join(" "));
  return POLICY_KEYWORDS.some((keyword) => containsPhrase(tokens, keyword));
}

/** POFMA review: a policy post with a factual claim needs a source in the draft notes. */
export function checkPolicySource(
  draft: GuardrailDraft,
  policy: boolean,
): CheckResult {
  if (!policy) return { check: "policy_source", pass: true, reason: "Not a policy post." };
  const text = publishedTexts(draft).join(" ");
  if (!FACTUAL_CLAIM.test(text)) {
    return { check: "policy_source", pass: true, reason: "No factual claim to source." };
  }
  if (draft.notes !== undefined && SOURCE_PRESENT.test(draft.notes)) {
    return { check: "policy_source", pass: true, reason: "The draft notes give a source." };
  }
  return {
    check: "policy_source",
    pass: false,
    reason: "Flagged for human review: a policy post states a fact with no source in the draft notes.",
  };
}

/** Election review: policy posts dated inside the configured period are flagged. */
export function checkElectionPeriod(
  policy: boolean,
  postDate: string,
  period: GuardrailConfig["electionPeriod"],
): CheckResult {
  if (!policy || period === undefined) {
    return { check: "election_period", pass: true, reason: "No election flag applies." };
  }
  if (postDate >= period.start && postDate <= period.end) {
    return {
      check: "election_period",
      pass: false,
      reason: `Flagged for human review: a policy post dated ${postDate} falls in the election period.`,
    };
  }
  return { check: "election_period", pass: true, reason: "Outside the election period." };
}
