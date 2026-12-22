import { describe, expect, it } from "vitest";
import {
  loadGuardrailConfig,
  runGuardrails,
  type GuardrailConfig,
  type GuardrailDraft,
  type GuardrailInput,
} from "../lib/guardrails/index.ts";
import { isPolicyPost } from "../lib/guardrails/checks.ts";
import { PLATFORM_CHAR_LIMITS } from "../lib/guardrails/config.ts";

// Client names here are invented placeholders. Never put a real client in a fixture.
const CONFIG: GuardrailConfig = {
  clientBlocklist: ["Zephyr Holdings", "Quillfern Labs"],
};
const POST_DATE = "2026-12-21";

function draft(overrides: Partial<GuardrailDraft> = {}): GuardrailDraft {
  return {
    identity: "connective_labs",
    platform: "linkedin",
    body: "Most owners price a quote before they know the job. Here is the fix.",
    ai_label_required: false,
    ...overrides,
  };
}

function check(
  input: Partial<GuardrailInput> & { draft?: GuardrailDraft },
  config: GuardrailConfig = CONFIG,
) {
  return runGuardrails({ draft: draft(), postDate: POST_DATE, ...input }, config);
}

function resultFor(report: ReturnType<typeof check>, name: string) {
  const result = report.results.find((candidate) => candidate.check === name);
  if (result === undefined) throw new Error(`no ${name} result`);
  return result;
}

describe("guardrails: client-name blocklist", () => {
  it("A draft with a blocklisted client name is blocked", () => {
    const report = check({
      draft: draft({ body: "Our pilot with Zephyr Holdings cut quote time in half." }),
    });
    expect(report.passed).toBe(false);
    expect(resultFor(report, "client_name").pass).toBe(false);
  });

  it.each([
    ["case", "ZEPHYR HOLDINGS shipped it first"],
    ["punctuation", "Zephyr, Holdings. Next"],
    ["possessive", "Zephyr Holdings's quote tool"],
    ["hyphen", "zephyr-holdings did this"],
    ["spacing", "Z e p h y r   Holdings"],
    ["accent", "Zéphyr Holdings"],
  ])("blocks a leak with %s changed", (_, body) => {
    expect(resultFor(check({ draft: draft({ body }) }), "client_name").pass).toBe(false);
  });

  it.each([
    ["a longer word", "Zephyrology is a fine word."],
    ["only the first word of the name", "A zephyr is a light breeze."],
    ["a different invented name", "Quillfern Studios is unrelated."],
  ])("does not trip on %s", (_, body) => {
    expect(resultFor(check({ draft: draft({ body }) }), "client_name").pass).toBe(true);
  });

  it("checks slide and script text too, not only the body", () => {
    const report = check({
      draft: draft({
        identity: "leon",
        platform: "instagram",
        body: "A clean caption.",
        script: "Line one. Quillfern Labs is the example.",
      }),
    });
    expect(resultFor(report, "client_name").pass).toBe(false);
  });

  it("loads the blocklist from the environment name, splitting on commas", () => {
    const config = loadGuardrailConfig({
      GUARDRAIL_CLIENT_BLOCKLIST: " Zephyr Holdings, Quillfern Labs ,",
    });
    expect(config.clientBlocklist).toEqual(["Zephyr Holdings", "Quillfern Labs"]);
  });
});

describe("guardrails: banned words and em dashes", () => {
  it.each(["delve", "leverage", "utilize", "facilitate", "synergy", "transformation", "game-changer"])(
    "blocks the banned word %s",
    (word) => {
      const report = check({ draft: draft({ body: `We ${word} this for owners.` }) });
      expect(resultFor(report, "banned_word").pass).toBe(false);
    },
  );

  it("lets a producer allow \"transformation\" for a mocking line", () => {
    const report = check({
      draft: draft({ body: "Call it a digital transformation, if you like a buzzword." }),
      allowedWords: ["transformation"],
    });
    expect(resultFor(report, "banned_word").pass).toBe(true);
  });

  it("does not flag Singlish or Singapore spelling", () => {
    const report = check({
      draft: draft({
        body: "Can or not lah? Our colour-coded plan is shiok, and we organise and analyse it.",
      }),
    });
    expect(resultFor(report, "banned_word").pass).toBe(true);
  });

  it("blocks an em dash", () => {
    const report = check({ draft: draft({ body: "Quotes are slow — fix that." }) });
    expect(resultFor(report, "em_dash").pass).toBe(false);
  });
});

describe("guardrails: platform length limits", () => {
  const xLimit = PLATFORM_CHAR_LIMITS.x;
  if (xLimit === null) throw new Error("x limit must be set for this test");

  it("passes at the limit and fails one character over", () => {
    const atLimit = "a".repeat(xLimit);
    const overLimit = "a".repeat(xLimit + 1);
    expect(
      resultFor(check({ draft: draft({ platform: "x", body: atLimit }) }), "platform_length").pass,
    ).toBe(true);
    expect(
      resultFor(check({ draft: draft({ platform: "x", body: overLimit }) }), "platform_length").pass,
    ).toBe(false);
  });

  it("counts a character outside the Basic Latin range as one character", () => {
    const body = "\u{1F4A1}".repeat(xLimit);
    expect(
      resultFor(check({ draft: draft({ platform: "x", body }) }), "platform_length").pass,
    ).toBe(true);
  });
});

describe("guardrails: character bible never_says", () => {
  it("blocks a never-says phrase, matched as words", () => {
    const report = check({
      draft: draft({ identity: "leon", body: "Honestly, this is a Game Changer for you." }),
      bible: { never_says: ["game changer"] },
    });
    expect(resultFor(report, "never_says").pass).toBe(false);
  });

  it("does not block a phrase that only shares letters with a never-says entry", () => {
    const report = check({
      draft: draft({ identity: "leon", body: "A gamechangerish idea." }),
      bible: { never_says: ["game changer"] },
    });
    expect(resultFor(report, "never_says").pass).toBe(true);
  });
});

describe("guardrails: AI label", () => {
  it("blocks an AI-generated asset when the draft has no AI label", () => {
    const report = check({
      draft: draft({ ai_label_required: false }),
      assets: [{ ai_generated: true }],
    });
    expect(resultFor(report, "ai_label").pass).toBe(false);
  });

  it("passes an AI-generated asset when the draft is labelled", () => {
    const report = check({
      draft: draft({ ai_label_required: true }),
      assets: [{ ai_generated: true }],
    });
    expect(resultFor(report, "ai_label").pass).toBe(true);
  });
});

describe("guardrails: TK Ong", () => {
  const tkOng = { identity: "tk_ong" as const, platform: "facebook" as const };

  it("passes a bio that says he is fictional and fails one that does not", () => {
    const fictional = check({
      draft: draft(tkOng),
      tkOngBio: "TK Ong is a fictional cartoon character. Not a real person.",
    });
    const realSounding = check({
      draft: draft(tkOng),
      tkOngBio: "TK Ong, owner of a trading firm for thirty years.",
    });
    expect(resultFor(fictional, "tk_ong_bio").pass).toBe(true);
    expect(resultFor(realSounding, "tk_ong_bio").pass).toBe(false);
  });

  it("blocks a TK Ong post that claims a real client", () => {
    const report = check({ draft: draft({ ...tkOng, body: "My clients always save money." }) });
    expect(resultFor(report, "tk_ong_claims").pass).toBe(false);
  });

  it("flags a TK Ong policy post that states a fact with no source", () => {
    const report = check({
      draft: draft({ ...tkOng, body: "The new policy cut the levy by 20% this year." }),
    });
    expect(report.passed).toBe(false);
    expect(resultFor(report, "policy_source").pass).toBe(false);
  });

  it("passes that policy post once the draft notes give a source", () => {
    const report = check({
      draft: draft({ ...tkOng, body: "The new policy cut the levy by 20% this year.", notes: "Source: https://example.com/gazette" }),
    });
    expect(resultFor(report, "policy_source").pass).toBe(true);
  });

  const periodConfig: GuardrailConfig = {
    clientBlocklist: [],
    electionPeriod: { start: "2026-12-01", end: "2026-12-31" },
  };

  it("flags a policy post dated inside the election period", () => {
    const report = check(
      { draft: draft({ ...tkOng, body: "Parliament needs better policy." }), postDate: "2026-12-21" },
      periodConfig,
    );
    expect(resultFor(report, "election_period").pass).toBe(false);
  });

  it("leaves a policy post dated after the election period alone", () => {
    const report = check(
      { draft: draft({ ...tkOng, body: "Parliament needs better policy." }), postDate: "2027-01-05" },
      periodConfig,
    );
    expect(resultFor(report, "election_period").pass).toBe(true);
  });

  it("leaves a non-policy post alone inside the election period", () => {
    const report = check(
      { draft: draft({ ...tkOng, body: "Keep a copy of every quote." }), postDate: "2026-12-21" },
      periodConfig,
    );
    expect(resultFor(report, "election_period").pass).toBe(true);
  });
});

// Ask: a TK Ong post stating a shop rule as "My policy is ..." passes the policy source
// check, while government policy claims are still flagged. The wording is the one
// skills/produce/tk-ong/language.md tells writers to use.
describe("guardrails: TK Ong's own shop rule", () => {
  const tkOng = { identity: "tk_ong" as const, platform: "x" as const };
  const rule = "My policy is to pay every supplier in 30 days.";
  const periodConfig: GuardrailConfig = {
    clientBlocklist: [],
    electionPeriod: { start: "2026-12-01", end: "2026-12-31" },
  };

  it.each([
    rule,
    "For a new customer, my policy is 50% deposit before we order.",
  ])("reads it as no policy post: %s", (body) => {
    const report = check({ draft: draft({ ...tkOng, body }) }, periodConfig);
    expect(resultFor(report, "policy_source").pass).toBe(true);
    expect(resultFor(report, "election_period").pass).toBe(true);
  });

  it.each([
    ["a government claim beside it", `${rule} The government raised the levy by 20% this year.`],
    ["another policy claim beside it", `${rule} The new levy policy takes 20% more from my shop.`],
    ["a policy that can be the country's", "Our policy is to raise the levy by 20% this year."],
  ])("still flags %s", (_, body) => {
    const report = check({ draft: draft({ ...tkOng, body }) });
    expect(resultFor(report, "policy_source").pass).toBe(false);
  });

  it("still flags the rule when the caller declares a policy post", () => {
    const report = check({ draft: draft({ ...tkOng, body: rule }), isPolicyPost: true });
    expect(resultFor(report, "policy_source").pass).toBe(false);
  });

  // The publishing guardrails run this check for TK Ong alone; the grader asks every identity.
  it("sets the wording aside for no other identity", () => {
    expect(isPolicyPost(draft({ identity: "connective_labs", body: rule }), undefined)).toBe(true);
  });
});

describe("guardrails: configuration from the environment", () => {
  it("reads an election period when both dates are set", () => {
    const config = loadGuardrailConfig({
      ELECTION_PERIOD_START: "2026-12-01",
      ELECTION_PERIOD_END: "2026-12-31",
    });
    expect(config.electionPeriod).toEqual({ start: "2026-12-01", end: "2026-12-31" });
  });

  it("refuses an election period with only one date", () => {
    expect(() => loadGuardrailConfig({ ELECTION_PERIOD_START: "2026-12-01" })).toThrow(
      "must be set together",
    );
  });
});
