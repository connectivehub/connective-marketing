// Intent: the W3A-2 brief, Layer 1 items 1 and 4. Every failing T07 check and every POFMA,
// FICA or election-period flag is a hard fail that caps the score at 0 and says how to fix it.

import { describe, expect, it } from "vitest";
import { runGuardrails } from "../../lib/guardrails/index.ts";
import { DEFAULT_RUBRIC, type Rubric } from "../../lib/grade/rubrics/index.ts";
import { violationsFrom } from "../../lib/grade/signals/guardrails.ts";
import { buildContext } from "../../lib/grade/signals/shared.ts";
import type { GradeInput } from "../../lib/grade/types.ts";
import { CONFIG, ELECTION, failedChecks, grade, signal, TK_FACEBOOK } from "./support.ts";

interface Case {
  check: string;
  text: string;
  over?: Partial<GradeInput>;
  guardrails?: typeof CONFIG;
  fix: string;
}

const T07_CASES: Case[] = [
  {
    check: "client_name",
    text: "Our pilot with Zephyr Holdings cut quoting from 3 days to 2 hours.",
    fix: "Remove the client's name",
  },
  { check: "banned_word", text: "We leverage a spreadsheet to chase 4 late invoices.", fix: '"leverage"' },
  { check: "em_dash", text: "We chase late invoices on day 8 — not day 60.", fix: "Replace every em dash" },
  {
    check: "platform_length",
    text: "We chase invoices. ".repeat(16),
    over: { platform: "x" },
    fix: "Cut at least 23 characters to fit the x limit of 280.",
  },
  {
    check: "never_says",
    text: "A salesman showed me an agentic till. I asked the price.",
    over: { identity: "tk_ong", platform: "x" },
    fix: '"agentic"',
  },
  {
    check: "tk_ong_bio",
    text: "Pay your staff on time. The ones who stay remember it.",
    over: { identity: "tk_ong", platform: "x", bio: "Ran a trading company for 30 years." },
    fix: "fictional character",
  },
  {
    check: "tk_ong_claims",
    text: "I am a certified consultant. Ask me anything.",
    over: { identity: "tk_ong", platform: "x" },
    fix: "Remove the claim",
  },
  {
    check: "policy_source",
    text: "The grant policy pays 50% of the till. Do you agree?",
    over: { identity: "tk_ong", platform: "x" },
    fix: "source URL",
  },
  {
    check: "election_period",
    text: "The new policy on late payment worries me. Do you agree?",
    over: { identity: "tk_ong", platform: "x", postDate: "2026-12-22" },
    guardrails: ELECTION,
    fix: "Hold this policy post",
  },
];

describe("T07 checks are hard fails", () => {
  it.each(T07_CASES)("$check fails the draft, scores 0 and leads the fixes", ({ check, text, over, guardrails, fix }) => {
    const result = grade(text, over, guardrails ?? CONFIG);

    expect(failedChecks(result)).toEqual([check]);
    expect(result.layer1.passed).toBe(false);
    expect(result.layer1.score).toBe(0);
    expect(result.layer1.fixes[0]).toMatchObject({ signal: check, priority: 1 });
    expect(result.layer1.fixes[0]!.instruction).toContain(fix);
  });

  // No tool input carries assets, so this one is reached through the T07 report itself.
  it("maps a missing AI label from a guardrail report", () => {
    const context = buildContext({ text: "A clip.", platform: "instagram", identity: "tk_ong" }, DEFAULT_RUBRIC);
    const report = runGuardrails(
      { draft: context.draft, assets: [{ ai_generated: true }], postDate: "2026-12-22" },
      CONFIG,
    );

    expect(violationsFrom(report.results, context)).toEqual([
      {
        check: "ai_label",
        reason: "An AI-generated asset has no AI label set on the draft.",
        instruction: "Set the AI label on the draft before it can be published.",
      },
    ]);
  });

  it("never names the client it found", () => {
    const result = grade("Our pilot with Zephyr Holdings cut quoting to 2 hours.");

    expect(JSON.stringify(result)).not.toContain("Zephyr");
  });

  it("ranks a violating copy of a strong post below the clean one", () => {
    const clean = grade(TK_FACEBOOK, { identity: "tk_ong", platform: "facebook" });
    const broken = grade(`${TK_FACEBOOK} —`, { identity: "tk_ong", platform: "facebook" });

    expect(clean.layer1.passed).toBe(true);
    expect(broken.layer1.score).toBe(0);
    expect(clean.layer1.score).toBeGreaterThan(broken.layer1.score);
  });
});

describe("POFMA, FICA and election flags", () => {
  it("asks every identity, not only TK Ong, for a source behind a policy figure", () => {
    const text = "The new policy adds 9% to the bill.";

    expect(failedChecks(grade(text))).toEqual(["policy_source"]);
    expect(failedChecks(grade(text, { links: ["https://www.iras.gov.sg/gst"] }))).toEqual([]);
  });

  it.each([
    "MOM has banned all overtime from next month.",
    "IRAS will soon scrap the filing deadline.",
    "The government is secretly planning a new levy.",
  ])("flags an unsourced statement about an official body without any figure: %s", (text) => {
    expect(failedChecks(grade(text))).toEqual(["policy_source"]);
    expect(failedChecks(grade(text, { links: ["https://www.gov.sg/notice"] }))).toEqual([]);
  });

  it("does not read a family mum as the ministry", () => {
    expect(failedChecks(grade("My mom has raised the price of her kueh. Regulars still queue."))).toEqual([]);
  });

  it("flags a policy post from any identity dated inside the election period", () => {
    const text = "The new policy on late payment worries me.";

    expect(failedChecks(grade(text, { postDate: "2026-12-22" }, ELECTION))).toEqual(["election_period"]);
    expect(failedChecks(grade(text, { postDate: "2027-01-05" }, ELECTION))).toEqual([]);
  });

  it("refuses a policy post with no date while an election period is set", () => {
    const result = grade("The new policy on late payment worries me.", {}, ELECTION);

    expect(failedChecks(result)).toEqual(["election_period"]);
    expect(result.layer1.fixes[0]!.instruction).toContain("postDate");
  });

  it("leaves an everyday post alone during an election period", () => {
    expect(failedChecks(grade("Chase the invoice on day 8.", {}, ELECTION))).toEqual([]);
  });

  it.each([
    "Foreign funding is behind the loudest voices on this policy.",
    "A coordinated foreign campaign wants to sway voters here.",
    "These critics of the ministry are foreign-backed.",
  ])("flags a foreign-interference framing: %s", (text) => {
    expect(failedChecks(grade(text))).toContain("foreign_interference");
  });

  it.each([
    "Foreign workers cost me S$650 a month each in levy. Train them well.",
    "A foreign buyer paid our invoice in 3 days.",
    "We turned down foreign funding for the shop.",
  ])("does not flag ordinary business talk: %s", (text) => {
    expect(failedChecks(grade(text))).not.toContain("foreign_interference");
  });

  it.each([
    ["political parties", "The PAP will never help a towkay."],
    ["ministers or officials", "I met a minister at the dinner."],
    ["elections", "Elections are bad for my sales."],
    ["race", "Some customers are racist to my staff."],
    ["religion", "Religion decides what my supplier delivers."],
  ])("stops TK Ong writing about %s", (topic, text) => {
    const result = grade(text, { identity: "tk_ong", platform: "x" });

    expect(failedChecks(result)).toContain("forbidden_topic");
    expect(result.layer1.hardFails.map((fail) => fail.reason)).toContain(`The character never writes about ${topic}.`);
  });

  it("reminds every TK Ong post that the bio must say he is fictional", () => {
    const over = { identity: "tk_ong", platform: "facebook" } as const;

    expect(signal(grade(TK_FACEBOOK, over), "compliance.tk_ong_disclosure").reason).toContain("Reminder");
    const checked = grade(TK_FACEBOOK, { ...over, bio: "TK Ong is a fictional character." });
    expect(signal(checked, "compliance.tk_ong_disclosure").reason).toBe("The bio says the character is fictional.");
    expect(checked.layer1.passed).toBe(true);
  });

  it("lets a pilot rubric insist on the bio", () => {
    const strict: Rubric = {
      ...DEFAULT_RUBRIC,
      personas: { tk_ong: { ...DEFAULT_RUBRIC.personas.tk_ong!, requireDisclosureBio: true } },
    };
    const result = grade(TK_FACEBOOK, { identity: "tk_ong", platform: "facebook" }, CONFIG, strict);

    expect(failedChecks(result)).toEqual(["tk_ong_bio"]);
  });
});
