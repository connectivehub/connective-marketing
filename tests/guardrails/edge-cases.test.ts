import { describe, expect, it } from "vitest";
import {
  runGuardrails,
  type GuardrailConfig,
  type GuardrailDraft,
  type GuardrailInput,
} from "../../lib/guardrails/index.ts";
import { PLATFORM_CHAR_LIMITS } from "../../lib/guardrails/config.ts";

// Client names here are invented placeholders. Never put a real client in a fixture.
const CONFIG: GuardrailConfig = {
  clientBlocklist: ["Zephyr Holdings", "Quillfern Labs"],
};
const POST_DATE = "2026-12-21";
const CLEAN_BODY = "Most owners price a quote before they know the job.";

function draft(overrides: Partial<GuardrailDraft> = {}): GuardrailDraft {
  return {
    identity: "connective_labs",
    platform: "linkedin",
    body: CLEAN_BODY,
    ai_label_required: false,
    ...overrides,
  };
}

function run(
  input: Partial<GuardrailInput> & { draft?: GuardrailDraft },
  config: GuardrailConfig = CONFIG,
) {
  return runGuardrails({ draft: draft(), postDate: POST_DATE, ...input }, config);
}

function resultFor(report: ReturnType<typeof run>, name: string) {
  const result = report.results.find((candidate) => candidate.check === name);
  if (result === undefined) throw new Error(`no ${name} result`);
  return result;
}

// Brief: "Singlish and local spelling not falsely flagged". The ticket lists the
// checks that read text, so one clean draft must clear all of them together.
describe("guardrails: local wording clears every text check", () => {
  const periodConfig: GuardrailConfig = {
    clientBlocklist: CONFIG.clientBlocklist,
    electionPeriod: { start: "2026-12-01", end: "2026-12-31" },
  };

  it("does not flag a Singlish TK Ong post in any check", () => {
    const report = run(
      {
        draft: draft({
          identity: "tk_ong",
          platform: "facebook",
          body: "Can or not lah? Our colour-coded plan is shiok, and the auntie at the kopitiam says steady.",
        }),
        tkOngBio: "Kopi and Cashflow. By Connective Labs.",
        bible: { never_says: ["game changer"] },
      },
      periodConfig,
    );
    expect(report.passed).toBe(true);
    expect(report.failures).toEqual([]);
  });

  it.each([
    ["Singlish particles", "Paiseh, I blur like sotong, but the plan is steady lah."],
    ["Singlish local nouns", "The kiasu queue at the kopitiam is no need to chope one."],
    ["British spelling", "We organise the colour-coded checklist and analyse the behaviour at the centre."],
    ["a word that starts like a banned one", "A facilitator ran the workshop and the facility is open."],
    ["ordinary words near banned ones", "The energy bill is lower and the utility vehicle is a deliverable asset."],
    ["a machine part", "The lever on the press is worn."],
  ])("flags no banned word in %s", (_, body) => {
    const report = run({ draft: draft({ body }) });
    expect(resultFor(report, "banned_word").pass).toBe(true);
  });

  it("does not read the local spelling 'analyse' as the banned 'utilise' family", () => {
    const report = run({ draft: draft({ body: "We analyse and organise, then realise the plan." }) });
    expect(resultFor(report, "banned_word").pass).toBe(true);
  });
});

// Brief: "client-name leak traps (case, punctuation, possessives, spacing,
// partial matches that should not trip)"; ticket: no client names anywhere.
describe("guardrails: client-name leak traps", () => {
  it.each([
    ["a curly possessive", "Zephyr Holdings’s quote tool shipped first."],
    ["a curly possessive on the second name", "Quillfern Labs’ teams shipped first."],
    ["a straight possessive after the plural", "Quillfern Labs' pilot started in March."],
    ["a company suffix", "Zephyr Holdings Pte Ltd shipped first."],
    ["a line break", "Zephyr\nHoldings shipped it first."],
    ["a Windows line break", "Zephyr\r\nHoldings shipped it first."],
    ["a tab", "Zephyr\tHoldings shipped it first."],
    ["a non-breaking space", "Zephyr\u00A0Holdings shipped it first."],
    ["an en dash", "Zephyr–Holdings shipped it first."],
    ["full-width letters", "Ｚｅｐｈｙｒ Ｈｏｌｄｉｎｇｓ shipped it first."],
    ["a zero-width space", "Zephyr\u200BHoldings shipped it first."],
    ["a zero-width joiner", "Zephyr\u200DHoldings shipped it first."],
    ["an accent on the second word", "Zephyr Hôldings shipped it first."],
  ])("blocks a leak written with %s", (_, body) => {
    const report = run({ draft: draft({ body }) });
    expect(resultFor(report, "client_name").pass).toBe(false);
  });

  it("blocks a name in a slide heading", () => {
    const report = run({
      draft: draft({
        platform: "instagram",
        slides: [
          { heading: "Zephyr Holdings won", text: "A clean slide line.", photo_query: "office" },
        ],
      }),
    });
    expect(resultFor(report, "client_name").pass).toBe(false);
  });

  it("blocks a name in slide text", () => {
    const report = run({
      draft: draft({
        platform: "instagram",
        slides: [
          { heading: "A clean heading", text: "Quillfern Labs cut quote time.", photo_query: "office" },
        ],
      }),
    });
    expect(resultFor(report, "client_name").pass).toBe(false);
  });

  it.each([
    ["the singular form of a name", "Zephyr Holding filed a report."],
    ["the last word of the name alone", "The holdings report is late."],
    ["a name extended by more letters", "Zephyr Holdingsworth filed a report."],
    ["a near name with a different last word", "Quillfern Laboratory filed a report."],
    ["a name broken by a real word in the middle", "Zephyr and Holdings shipped it."],
  ])("does not trip on %s", (_, body) => {
    const report = run({ draft: draft({ body }) });
    expect(resultFor(report, "client_name").pass).toBe(true);
  });
});

// Intent: merging invisible-character stripping into the existing checks. A character nobody
// sees must not carry a banned word past them.
describe("guardrails: hidden characters", () => {
  it("blocks a banned word split by one", () => {
    const report = run({ draft: draft({ body: "We lever\u200Bage the plan." }) });
    expect(resultFor(report, "banned_word").pass).toBe(false);
  });
});

// Ticket: "per-platform character limits (put the limits in one config file so
// they can be corrected later)". Limits come from that config, never retyped.
describe("guardrails: platform length limits", () => {
  it.each(Object.entries(PLATFORM_CHAR_LIMITS))(
    "checks %s at, just under and just over its limit",
    (platform, limit) => {
      if (limit === null) {
        const report = run({ draft: draft({ platform: platform as GuardrailDraft["platform"], body: "a".repeat(12000) }) });
        expect(resultFor(report, "platform_length").pass).toBe(true);
        return;
      }
      const atLimit = run({
        draft: draft({ platform: platform as GuardrailDraft["platform"], body: "a".repeat(limit) }),
      });
      const justUnder = run({
        draft: draft({ platform: platform as GuardrailDraft["platform"], body: "a".repeat(limit - 1) }),
      });
      const justOver = run({
        draft: draft({ platform: platform as GuardrailDraft["platform"], body: "a".repeat(limit + 1) }),
      });
      expect(resultFor(atLimit, "platform_length").pass).toBe(true);
      expect(resultFor(justUnder, "platform_length").pass).toBe(true);
      expect(resultFor(justOver, "platform_length").pass).toBe(false);
    },
  );

  it("lets a platform with no limit carry any length", () => {
    const report = run({
      draft: draft({ platform: "substack_notes", body: "a".repeat(50000) }),
    });
    expect(resultFor(report, "platform_length").pass).toBe(true);
  });
});

// Ticket: banned words "delve, leverage, utilize, facilitate, synergy,
// transformation unless mocking, game-changer", in the forms a writer uses.
describe("guardrails: banned word forms", () => {
  it.each([
    ["delve", "We delve into the numbers."],
    ["delves", "She delves into the numbers."],
    ["delved", "We delved into the numbers."],
    ["delving", "We are delving into the numbers."],
    ["leverage", "We leverage the plan."],
    ["leverages", "The plan leverages the data."],
    ["leveraged", "We leveraged the data."],
    ["leveraging", "We are leveraging the data."],
    ["utilize", "We utilize the plan."],
    ["utilizes", "The plan utilizes the data."],
    ["utilized", "We utilized the data."],
    ["utilizing", "We are utilizing the data."],
    ["utilise", "We utilise the plan."],
    ["utilises", "The plan utilises the data."],
    ["utilised", "We utilised the data."],
    ["utilising", "We are utilising the data."],
    ["facilitate", "We facilitate the review."],
    ["facilitates", "The plan facilitates the review."],
    ["facilitated", "We facilitated the review."],
    ["facilitating", "We are facilitating the review."],
    ["synergy", "That is real synergy."],
    ["synergies", "Those are real synergies."],
    ["transformation", "That is a digital transformation."],
    ["transformations", "Those are digital transformations."],
    ["game changer", "That is a game changer."],
    ["game changers", "Those are game changers."],
    ["game-changer", "That is a game-changer."],
    ["gamechanger", "That is a gamechanger."],
  ])("blocks %s", (_, body) => {
    const report = run({ draft: draft({ body }) });
    expect(resultFor(report, "banned_word").pass).toBe(false);
  });

  it("blocks a banned word in slide text and in the script", () => {
    const inSlide = run({
      draft: draft({
        platform: "instagram",
        slides: [{ heading: "Clean", text: "A real gamechanger.", photo_query: "office" }],
      }),
    });
    const inScript = run({ draft: draft({ script: "We leverage the data." }) });
    expect(resultFor(inSlide, "banned_word").pass).toBe(false);
    expect(resultFor(inScript, "banned_word").pass).toBe(false);
  });

  it("keeps the mocking exception to the one allowing word", () => {
    const plural = run({
      draft: draft({ body: "Two digital transformations later, we shipped." }),
      allowedWords: ["transformation"],
    });
    const other = run({
      draft: draft({ body: "A transformation and real synergy." }),
      allowedWords: ["transformation"],
    });
    expect(resultFor(plural, "banned_word").pass).toBe(false);
    expect(resultFor(other, "banned_word").pass).toBe(false);
  });

  it("does not treat 'transformational' as the banned 'transformation'", () => {
    const report = run({ draft: draft({ body: "A transformational idea, not a buzzword." }) });
    expect(resultFor(report, "banned_word").pass).toBe(true);
  });
});

// Ticket: the character bible's never_says list is a check that reads text, so
// it applies to every published field.
describe("guardrails: character bible never_says in published fields", () => {
  it("blocks a never-says phrase in slide text", () => {
    const report = run({
      draft: draft({
        identity: "leon",
        platform: "instagram",
        slides: [
          { heading: "Clean", text: "Pluck the low-hanging fruit first.", photo_query: "office" },
        ],
      }),
      bible: { never_says: ["low-hanging fruit"] },
    });
    expect(resultFor(report, "never_says").pass).toBe(false);
  });

  it("blocks a never-says phrase whatever the case", () => {
    const report = run({
      draft: draft({ identity: "leon", body: "Honestly, this is a game changer." }),
      bible: { never_says: ["Game Changer"] },
    });
    expect(resultFor(report, "never_says").pass).toBe(false);
  });
});

// Ticket: "no em dashes". Every published field is checked; other dashes are not.
describe("guardrails: em dash in published fields", () => {
  it.each([
    ["the body", { body: "Quotes are slow — fix that." }],
    ["the script", { script: "Quotes are slow — fix that." }],
    [
      "a slide heading",
      {
        slides: [{ heading: "Slow — fix that", text: "Clean.", photo_query: "office" }],
      },
    ],
    [
      "slide text",
      {
        slides: [{ heading: "Clean", text: "Slow — fix that.", photo_query: "office" }],
      },
    ],
  ])("blocks an em dash in %s", (_, overrides) => {
    const report = run({ draft: draft(overrides as Partial<GuardrailDraft>) });
    expect(resultFor(report, "em_dash").pass).toBe(false);
  });

  it.each([
    ["a hyphen", "A fast-turnaround plan."],
    ["an en dash", "The 2026–2027 plan."],
    ["a minus sign", "The delta is −5 points."],
    ["a non-breaking hyphen", "A fast‑turnaround plan."],
  ])("does not flag %s", (_, body) => {
    const report = run({ draft: draft({ body }) });
    expect(resultFor(report, "em_dash").pass).toBe(true);
  });
});

describe("guardrails: what a made-up character says about itself", () => {
  const tkOng = { identity: "tk_ong" as const, platform: "facebook" as const };

  it.each([
    ["a bio that only names the maker", "Kopi and Cashflow. By Connective Labs.", true],
    ["a bio with no maker", "Kopi and Cashflow. One lesson a day.", false],
    ["a bio that claims he is real", "TK Ong is a real person. By Connective Labs.", false],
  ])("%s", (_, tkOngBio, pass) => {
    expect(resultFor(run({ draft: draft(tkOng), tkOngBio }), "tk_ong_bio").pass).toBe(pass);
  });

  it.each([
    ["an ordinary shop moment", "The supplier raised his price again. I asked for the old one.", true],
    ["a claim that it happened", "This really happened to a wholesaler last year.", false],
    ["a true story label", "True story. The vendor stopped picking up.", false],
  ])("a TK Ong post or a declared story with %s", (_, body, pass) => {
    expect(resultFor(run({ draft: draft({ ...tkOng, body }) }), "story_claims").pass).toBe(pass);
    expect(resultFor(run({ draft: draft({ body }), story: true }), "story_claims").pass).toBe(pass);
  });

  it("leaves Leon's own posts alone, so he can say something happened", () => {
    const report = run({ draft: draft({ body: "This really happened on Tuesday." }) });
    expect(report.results.some((result) => result.check === "story_claims")).toBe(false);
  });
});

// Ticket: "his posts never claim real qualifications, clients or results".
describe("guardrails: TK Ong posts claiming real life", () => {
  const tkOng = { identity: "tk_ong" as const, platform: "facebook" as const };

  it.each([
    ["a first-person qualification", "I am a certified financial planner."],
    ["a qualification stated without a pronoun", "As a chartered accountant, here is my take."],
    ["a qualification stated as a label", "Certified financial planner here."],
    ["a licence claimed", "I'm a licensed adviser with twenty years."],
    ["a degree claimed", "I have an MBA and a CFA."],
    ["a degree held", "I hold an MBA."],
    ["a charter claimed", "My CFA took three years."],
    ["clients claimed", "Our real clients come back every year."],
    ["a result with firms", "I helped 40 firms cut costs."],
    ["a result with owners", "I helped 200 owners last year."],
    ["a result with a multiplier", "I grew revenue 3x last year."],
    ["a money result", "I saved S$50,000 for the shop."],
  ])("blocks a post claiming %s", (_, body) => {
    const report = run({ draft: draft({ ...tkOng, body }) });
    expect(resultFor(report, "tk_ong_claims").pass).toBe(false);
  });
});

// Ticket: "AI-generated asset without AI label blocked".
describe("guardrails: AI label with several assets", () => {
  it("blocks several AI-generated assets when the draft has no AI label", () => {
    const report = run({
      draft: draft({ ai_label_required: false }),
      assets: [{ ai_generated: true }, { ai_generated: true }, { ai_generated: true }],
    });
    expect(resultFor(report, "ai_label").pass).toBe(false);
  });

  it("blocks one AI-generated asset among other assets when unlabelled", () => {
    const report = run({
      draft: draft({ ai_label_required: false }),
      assets: [{ ai_generated: false }, { ai_generated: true }],
    });
    expect(resultFor(report, "ai_label").pass).toBe(false);
  });

  it("passes several AI-generated assets once the draft is labelled", () => {
    const report = run({
      draft: draft({ ai_label_required: true }),
      assets: [{ ai_generated: true }, { ai_generated: true }],
    });
    expect(resultFor(report, "ai_label").pass).toBe(true);
  });

  it("passes assets that are not AI-generated", () => {
    const report = run({
      draft: draft({ ai_label_required: false }),
      assets: [{ ai_generated: false }, { ai_generated: false }],
    });
    expect(resultFor(report, "ai_label").pass).toBe(true);
  });
});

// Ticket: "POFMA/election flags ... factual claims need a source in draft
// notes; policy or government posts are flagged during an election period,
// driven by a configured date range".
describe("guardrails: POFMA and election flags", () => {
  const tkOng = { identity: "tk_ong" as const, platform: "facebook" as const };
  const periodConfig: GuardrailConfig = {
    clientBlocklist: [],
    electionPeriod: { start: "2026-11-15", end: "2026-12-10" },
  };

  it("flags a policy post whose wording marks it and whose fact has no source", () => {
    const report = run({
      draft: draft({ ...tkOng, body: "The Ministry says 40,000 homes will be upgraded." }),
    });
    expect(resultFor(report, "policy_source").pass).toBe(false);
  });

  it("flags a declared policy post with a fact and no source", () => {
    const report = run({
      draft: draft({ ...tkOng, body: "The levy change takes effect on 1 April." }),
      isPolicyPost: true,
    });
    expect(resultFor(report, "policy_source").pass).toBe(false);
  });

  it("passes a declared policy post once the notes carry a source", () => {
    const report = run({
      draft: draft({
        ...tkOng,
        body: "The levy change takes effect on 1 April.",
        notes: "Source: https://example.com/gazette",
      }),
      isPolicyPost: true,
    });
    expect(resultFor(report, "policy_source").pass).toBe(true);
  });

  it("passes a policy post whose factual claim carries a source in the notes", () => {
    const report = run({
      draft: draft({
        ...tkOng,
        body: "Parliament passed the bill, with 70% of members voting yes.",
        notes: "source: https://example.com/hansard",
      }),
    });
    expect(resultFor(report, "policy_source").pass).toBe(true);
  });

  it("passes a policy post that states no factual claim", () => {
    const report = run({
      draft: draft({ ...tkOng, body: "The Ministry should publish its reasoning." }),
    });
    expect(resultFor(report, "policy_source").pass).toBe(true);
  });

  it("flags a policy post on both ends of the election period", () => {
    const first = run(
      { draft: draft({ ...tkOng, body: "The election matters." }), postDate: "2026-11-15" },
      periodConfig,
    );
    const last = run(
      { draft: draft({ ...tkOng, body: "The election matters." }), postDate: "2026-12-10" },
      periodConfig,
    );
    expect(resultFor(first, "election_period").pass).toBe(false);
    expect(resultFor(last, "election_period").pass).toBe(false);
  });

  it("leaves a policy post alone one day outside each end of the period", () => {
    const before = run(
      { draft: draft({ ...tkOng, body: "The election matters." }), postDate: "2026-11-14" },
      periodConfig,
    );
    const after = run(
      { draft: draft({ ...tkOng, body: "The election matters." }), postDate: "2026-12-11" },
      periodConfig,
    );
    expect(resultFor(before, "election_period").pass).toBe(true);
    expect(resultFor(after, "election_period").pass).toBe(true);
  });

  it("flags a declared policy post inside the period even without policy wording", () => {
    const report = run(
      {
        draft: draft({ ...tkOng, body: "A quiet update for this week." }),
        postDate: "2026-11-20",
        isPolicyPost: true,
      },
      periodConfig,
    );
    expect(resultFor(report, "election_period").pass).toBe(false);
  });
});
