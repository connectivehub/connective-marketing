// Intent: the W3A-2 brief, Layer 1 items 2, 3 and 5 to 8. Each signal group moves the score
// the way it says, and the same draft always gets the same result.

import { describe, expect, it } from "vitest";
import history from "../history/fixtures/history-posts.json";
import { DEFAULT_RUBRIC, X_SIGNAL_TABLE, type Rubric } from "../../lib/grade/rubrics/index.ts";
import type { GradeHistoryPost, GradeInput } from "../../lib/grade/types.ts";
import { failedChecks, grade, GOOD_LINKEDIN, signal, TK_FACEBOOK, TK_INSTAGRAM } from "./support.ts";

const PENALTY = DEFAULT_RUBRIC.weights;
const PAST: GradeHistoryPost[] = history;

function full(result: ReturnType<typeof grade>, id: string): boolean {
  const reading = signal(result, id);
  return reading.score === reading.maxScore;
}

describe("X ranking signals", () => {
  it("rewards a stance, a closing question and a line worth keeping", () => {
    const result = grade(
      "I think a late payer is a lender you never agreed to. Ask for half up front.\n\nWhat would you do?",
      { platform: "x" },
    );

    expect(full(result, "x.reply_chain")).toBe(true);
    expect(full(result, "x.reply_prompt")).toBe(true);
    expect(signal(result, "x.save").score).toBeGreaterThan(0);
  });

  it("scores a numbered checklist as worth saving", () => {
    const result = grade("Before you sign:\n\n1. The price in year two\n2. The person who answers the phone");

    expect(full(result, "x.save")).toBe(true);
  });

  it("gives no reply or save points to a flat announcement", () => {
    const result = grade("We opened a second shop.");

    expect(signal(result, "x.reply_chain").score).toBe(0);
    expect(signal(result, "x.reply_prompt").score).toBe(0);
    expect(signal(result, "x.save").score).toBe(0);
  });

  it("prefers a short concrete first line to a wind-up", () => {
    const hook = signal(grade("S$40,000 sat unpaid for 90 days."), "x.dwell_hook").score;
    const windUp = signal(
      grade(
        "In today's market there are many things that a business owner might want to think about when it comes to the way that money moves.",
      ),
      "x.dwell_hook",
    ).score;

    expect(hook).toBeGreaterThan(windUp);
  });

  it("takes points off a link in the post, but not on Substack", () => {
    const text = "Our price list is at https://example.com/prices today.";

    expect(signal(grade(text), "x.external_link").score).toBe(PENALTY["x.external_link"]);
    expect(signal(grade(text, { platform: "substack" }), "x.external_link").score).toBe(0);
  });

  it("takes points off hashtag stuffing", () => {
    const result = grade("Rent is due. #sme #rent #singapore #business", { platform: "instagram" });

    expect(signal(result, "x.hashtag_stuffing").score).toBe(PENALTY["x.hashtag_stuffing"]);
  });

  it.each([
    "Like if you agree that rent is too high.",
    "RT if your boss does this.",
    "Comment YES and I will send the sheet.",
    "Tag a friend who pays late.",
    "Follow for follow, fellow owners.",
    "STOP PAYING SUPPLIERS LATE today.",
    // Instagram filler, from instagram-agent-skill's slop.json (scripts/ig-tools/NOTICE).
    "Let me know in the comments.",
    "Share this with someone who needs it.",
  ])("takes points off engagement bait: %s", (text) => {
    expect(signal(grade(text), "x.engagement_bait").score).toBe(PENALTY["x.engagement_bait"]);
  });

  it("does not read a row of acronyms as shouting", () => {
    expect(signal(grade("Payroll week means CPF GST MOM forms."), "x.engagement_bait").score).toBe(0);
  });

  it("names a source or calls itself a heuristic for every weight in the table", () => {
    for (const row of X_SIGNAL_TABLE) {
      if (row.published.length === 0) expect(row.note).toMatch(/heuristic/i);
      for (const weight of row.published) expect(weight.source).toMatch(/x-algorithm|the-algorithm/);
    }
  });
});

describe("anti-slop", () => {
  it.each([
    ["slop.cliche", "In today's fast-paced world, owners must unlock cash."],
    ["slop.cliche", "It's not just a till, it's a partner."],
    ["slop.bro_opener", "I'm humbled to announce our second shop."],
    ["slop.bro_opener", "Pay on time.\n\nAgree?"],
    ["slop.sentence_stack", "Speed. Focus. Grit."],
    ["slop.buzzwords", "An innovative, scalable ecosystem."],
    // Instagram filler, from instagram-agent-skill's slop.json (scripts/ig-tools/NOTICE).
    ["slop.cliche", "Here is the ultimate guide to quoting."],
    ["slop.cliche", "Watch till the end."],
    ["slop.cliche", "Three quoting must-haves for a small firm."],
    ["slop.bro_opener", "Stop scrolling. Your quotes are late."],
    ["slop.bro_opener", "In this video, I'm going to show you how we quote."],
  ])("takes points off %s for: %s", (id, text) => {
    expect(signal(grade(text), id).score).toBeLessThan(0);
  });

  it("does not read 'we must have' as the filler word must-have", () => {
    expect(signal(grade("We must have a second pair of eyes on every quote."), "slop.cliche").score).toBe(0);
  });

  it("takes points off a character nobody can see, and says which", () => {
    const hidden = signal(grade("Pay on\u200B time."), "slop.invisible");

    expect(hidden.score).toBe(PENALTY["slop.invisible"]);
    expect(hidden.reason).toContain("U+200B x1");
    expect(signal(grade("Pay on time."), "slop.invisible").score).toBe(0);
  });

  it("counts the length of a draft as it would be sent, hidden characters included", () => {
    // 279 characters to read, and 281 to send on X, whose limit is 280.
    const result = grade(`${"Ask who fixes it. ".repeat(15)}Then ask.\u200B\u200B`, { platform: "x" });

    expect(failedChecks(result)).toContain("platform_length");
    expect(result.layer1.fixes[0]!.instruction).toContain("Cut at least 1 characters");
  });

  it("leaves a plain closing question alone", () => {
    const result = grade("Pay on time.\n\nDo you agree?");

    expect(signal(result, "slop.bro_opener").score).toBe(0);
    expect(signal(result, "slop.sentence_stack").score).toBe(0);
  });
});

describe("Singapore SME grounding", () => {
  it("rewards figures and local detail", () => {
    const result = grade("GST went on a S$1,200 invoice and payroll cleared in 2 hours.");

    expect(full(result, "sme.concrete_number")).toBe(true);
    expect(full(result, "sme.local_context")).toBe(true);
  });

  it("penalises advice that could be posted anywhere", () => {
    const result = grade("Successful leaders focus on growth and set goals for their teams.");

    expect(signal(result, "sme.concrete_number").score).toBe(0);
    expect(signal(result, "sme.local_context").score).toBe(0);
    expect(signal(result, "sme.generic_advice").score).toBe(PENALTY["sme.generic_advice"]);
  });

  it("does not count a numbered list's markers as figures", () => {
    const result = grade("Before you sign:\n1. Read it\n2. Sleep on it");

    expect(signal(result, "sme.concrete_number").score).toBe(0);
  });
});

describe("platform habits", () => {
  it("scores the same short line differently for X and LinkedIn", () => {
    const text = "Chase the invoice on day 8, not day 60. Your supplier will thank you for it.";

    expect(full(grade(text, { platform: "x" }), "platform.length")).toBe(true);
    expect(full(grade(text, { platform: "linkedin" }), "platform.length")).toBe(false);
  });

  it("counts hashtags against the platform's habit", () => {
    const text = "Rent day. #SmallBusiness #Singapore";

    expect(full(grade(text, { platform: "instagram" }), "platform.hashtags")).toBe(true);
    expect(full(grade(text, { platform: "x" }), "platform.hashtags")).toBe(false);
  });

  it("wants a wall of text broken up", () => {
    const wall = "We chased the invoice and then we waited for the reply. ".repeat(8);

    expect(full(grade(wall), "platform.structure")).toBe(false);
    expect(full(grade(GOOD_LINKEDIN), "platform.structure")).toBe(true);
  });

  it("reads an Instagram caption line by line", () => {
    const over = { platform: "instagram", identity: "tk_ong" } as const;

    expect(full(grade(TK_INSTAGRAM, over), "platform.structure")).toBe(true);
    expect(full(grade("Ask who will look after it.", over), "platform.structure")).toBe(false);
  });
});

describe("TK Ong's written register", () => {
  const tk = { identity: "tk_ong", platform: "x" } as const;

  it("passes the sample Facebook take on every register rule", () => {
    const result = grade(TK_FACEBOOK, { identity: "tk_ong", platform: "facebook" });
    const persona = result.layer1.signals.filter((entry) => entry.group === "persona");

    expect(persona.map((entry) => [entry.id, entry.score === entry.maxScore])).toEqual([
      ["persona.no_contractions", true],
      ["persona.no_exclamation", true],
      ["persona.no_emoji_or_hashtags", true],
      ["persona.plain_mechanics", true],
      ["persona.concrete_number", true],
      ["persona.closer", true],
    ]);
  });

  it.each([
    ["persona.no_contractions", "Do not say it's free. Say who pays."],
    ["persona.no_contractions", "I don't buy what I cannot fix."],
    ["persona.no_exclamation", "Pay your staff on time!"],
    ["persona.no_emoji_or_hashtags", "Kopi first 🙂."],
    ["persona.no_emoji_or_hashtags", "Kopi first. #SmallBusiness"],
    ["persona.plain_mechanics", "He asked for credit... I said no."],
    ["persona.plain_mechanics", "Cannot like that lah."],
    ["persona.concrete_number", "Pay your staff on time."],
    ["persona.closer", "The ones who stay are the ones I paid on time, every single month, without one excuse from me."],
  ])("marks %s for: %s", (id, text) => {
    expect(full(grade(text, tk), id)).toBe(false);
  });

  it("allows Instagram hashtags on their own line at the end", () => {
    const result = grade(TK_INSTAGRAM, { identity: "tk_ong", platform: "instagram" });

    expect(full(result, "persona.no_emoji_or_hashtags")).toBe(true);
  });

  it("is not asked of Leon", () => {
    const result = grade("It's done!", { platform: "x" });

    expect(result.layer1.signals.filter((entry) => entry.group === "persona")).toEqual([]);
  });
});

describe("repeat check against history", () => {
  const past = PAST[0]!;

  it("hard fails a light rewording of a past post and names it", () => {
    const text = "Most hiring rounds fail before the first interview. You write the job ad for a person who does not exist.";
    const result = grade(text, { history: PAST });

    expect(failedChecks(result)).toEqual(["repeat"]);
    expect(result.layer1.fixes[0]!.instruction).toContain(past.url!);
  });

  it("warns, without failing, when a draft is close to a past post", () => {
    const text = "Most hiring rounds fail before the first interview, and the job ad is why nobody good applies to you.";
    const result = grade(text, { history: PAST });

    expect(result.layer1.passed).toBe(true);
    expect(signal(result, "repeat.history").score).toBeLessThan(0);
    expect(result.layer1.fixes.map((fix) => fix.instruction)).toContain(`Too close to ${past.url}; change the angle.`);
  });

  it("takes nothing off an unrelated draft", () => {
    const result = grade(GOOD_LINKEDIN, { history: PAST });

    expect(signal(result, "repeat.history").score).toBe(0);
  });

  it("only takes points when the rubric treats repeats as a penalty", () => {
    const lenient: Rubric = { ...DEFAULT_RUBRIC, repeat: { ...DEFAULT_RUBRIC.repeat, mode: "penalty" } };
    const result = grade(past.text, { history: PAST }, undefined, lenient);

    expect(result.layer1.passed).toBe(true);
    expect(signal(result, "repeat.history").score).toBe(PENALTY["repeat.history"]);
  });
});

describe("the score as a whole", () => {
  const SLOP = [
    "In today's fast-paced world, businesses must unlock the power of innovation.",
    "It's not just about technology, it's about mindset.",
    "Agree?",
  ].join("\n\n");

  it.each<[string, string, Partial<GradeInput>]>([
    ["LinkedIn post", GOOD_LINKEDIN, {}],
    ["TK Ong Facebook take", TK_FACEBOOK, { identity: "tk_ong", platform: "facebook" }],
    ["TK Ong Instagram caption", TK_INSTAGRAM, { identity: "tk_ong", platform: "instagram" }],
  ])("ranks the grounded %s far above filler", (_, text, over) => {
    const good = grade(text, over).layer1;
    const filler = grade(SLOP, over).layer1;

    expect(good.passed).toBe(true);
    expect(good.score - filler.score).toBeGreaterThan(40);
  });

  it("gives the same result for the same input", () => {
    const over = { identity: "tk_ong", platform: "facebook", history: PAST } as const;

    expect(grade(TK_FACEBOOK, over)).toEqual(grade(TK_FACEBOOK, over));
  });

  it("shares 100 points among the signals that ran, for every identity", () => {
    for (const identity of ["leon", "connective_labs", "tk_ong"] as const) {
      const { signals } = grade("Pay on time.", { identity, platform: "x" }).layer1;
      const available = signals.reduce((sum, entry) => sum + entry.maxScore, 0);

      expect(available).toBeCloseTo(100, 1);
    }
  });

  it("lists fixes in priority order", () => {
    const { fixes } = grade("We opened a second shop.").layer1;

    expect(fixes.length).toBeGreaterThan(3);
    expect(fixes.map((fix) => fix.priority)).toEqual([...fixes.map((fix) => fix.priority)].sort());
  });
});
