// Intent: the W3A-4 brief, "Rubric lib/grade/rubrics/tk-ong-pilot-1.ts". The pilot's own rules
// behave as the brief says: the blocked categories keep posts out of the approval queue, the
// officialdom terms are caught, and the four published platforms are scored to the formats in
// skills/produce/tk-ong/platforms/.

import { describe, expect, it } from "vitest";
import { DEFAULT_RUBRIC, TK_ONG_PILOT_1, type Rubric } from "../../lib/grade/rubrics/index.ts";
import type { GradeInput, GradeResult } from "../../lib/grade/types.ts";
import { CONFIG, failedChecks, grade, signal } from "./support.ts";

const BIO = "Kopi and Cashflow. TK Ong is a fictional character.";
const CLEAN = "A supplier sent a quotation of S$3,200 for 40 cartons.\n\nMy suggestion: ask for the year two price. Do you agree?";
// A policy post with no figure, so nothing but the category block can fail it.
const POLICY = "My suggestion: the grant form should be one page. Do you agree?";

function pilot(text: string, over: Partial<GradeInput> = {}, rubric: Rubric = TK_ONG_PILOT_1): GradeResult {
  return grade(text, { platform: "x", identity: "tk_ong", bio: BIO, ...over }, CONFIG, rubric);
}

const reading = (result: GradeResult, id: string) => signal(result, id);
const fixFor = (result: GradeResult, id: string) =>
  result.layer1.fixes.find((fix) => fix.signal === id)?.instruction ?? "";

describe("the blocked categories", () => {
  it("hard-fails a policy post and says to hold it for Leon", () => {
    const result = pilot(POLICY, { isPolicyPost: true });

    expect(failedChecks(result)).toEqual(["blocked_category"]);
    expect(result.layer1.hardFails[0]!.reason).toContain("this rubric holds a policy post");
    expect(result.layer1.fixes[0]!.instruction).toContain("until Leon approves the policy category");
  });

  // The two examples of policy advice in skills/produce/tk-ong/bible.md, undeclared.
  it.each(["Make the grant form one page.", "Pay the subsidy on results, not on purchase."])(
    "hard-fails the bible's policy advice: %s",
    (advice) => {
      expect(failedChecks(pilot(`My suggestion: ${advice}`))).toEqual(["blocked_category"]);
    },
  );

  it("hard-fails a declared divisive post", () => {
    const result = pilot(CLEAN, { isDivisive: true });

    expect(failedChecks(result)).toEqual(["blocked_category"]);
    expect(result.layer1.hardFails[0]!.reason).toContain("a divisive post");
  });

  it("names both categories when a post is in both", () => {
    const result = pilot(POLICY, { isPolicyPost: true, isDivisive: true });

    expect(failedChecks(result)).toEqual(["blocked_category"]);
    expect(result.layer1.hardFails[0]!.reason).toContain("a policy post and a divisive post");
  });

  it("leaves a clean post of the pilot alone", () => {
    expect(failedChecks(pilot(CLEAN))).toEqual([]);
  });

  it("does nothing under a rubric with no blocked categories", () => {
    expect(failedChecks(pilot(POLICY, { isPolicyPost: true, isDivisive: true }, DEFAULT_RUBRIC))).toEqual([]);
  });
});

describe("the pilot's officialdom terms", () => {
  it("stops a post that names a civil servant", () => {
    expect(failedChecks(pilot("The civil servants wrote back about the form."))).toEqual(["forbidden_topic"]);
  });
});

describe("the pilot's platform formats", () => {
  it("opens an instagram caption and a facebook post with the greeting", () => {
    const caption = [
      "A free trial that asks for your card is not free.",
      "Ask for the price in month 2. A till is S$40 a month.",
      "Show this to your partner before you sign. Good or not?",
      "#SmallBusiness",
    ].join("\n");
    const post = "A supplier sent a quotation of S$3,200 for 40 cartons.\n\nMy suggestion: ask for the year two price. Do you agree?";

    const bare = pilot(caption, { platform: "instagram" });
    const greeted = pilot(`Hi friends,\n${caption}`, { platform: "instagram" });
    const barePost = pilot(post, { platform: "facebook" });
    const greetedPost = pilot(`Hi friends,\n\n${post}`, { platform: "facebook" });
    const sameLine = pilot(`Hi friends, ${post}`, { platform: "facebook" });

    for (const result of [greeted, greetedPost]) {
      expect(reading(result, "platform.structure").score).toBe(reading(result, "platform.structure").maxScore);
    }
    for (const result of [bare, barePost, sameLine]) {
      expect(reading(result, "platform.structure").score).toBeLessThan(reading(result, "platform.structure").maxScore);
    }
    // The fix names only the greeting: these paragraphs are already short.
    expect(fixFor(barePost, "platform.structure")).toBe('Open with "Hi friends," on its own line.');
  });

  it("lets an x post open on \"Dear [someone],\"", () => {
    const result = pilot("Dear AI salesman,\n\nWho answers the phone in year two? My suggestion: put it in the quotation.");

    expect(reading(result, "platform.structure").score).toBe(reading(result, "platform.structure").maxScore);
  });

  it("takes no greeting on x or threads", () => {
    const post = "A supplier sent a quotation of S$3,200 for 40 cartons. Ask for the year two price. Do you agree?";
    const greeted = `Hi friends,\n\n${post}`;

    for (const platform of ["x", "threads"] as const) {
      const plain = reading(pilot(post, { platform }), "platform.structure");
      const withGreeting = reading(pilot(greeted, { platform }), "platform.structure");

      expect(plain.score).toBe(plain.maxScore);
      expect(withGreeting.score).toBeLessThan(withGreeting.maxScore);
    }
  });

  it("keeps an x post inside 60 to 200 characters", () => {
    const within = "The till broke at 11 am. ".repeat(7);
    const over = "The till broke at 11 am. ".repeat(9);

    expect([...within].length).toBe(175);
    expect([...over].length).toBe(225);
    expect(reading(pilot(within), "platform.length").score).toBe(reading(pilot(within), "platform.length").maxScore);
    expect(reading(pilot(over), "platform.length").score).toBeLessThan(
      reading(pilot(over), "platform.length").maxScore,
    );
  });

  it("gives facebook a band that stands in for 40 to 120 words", () => {
    // 32 words: short of the pilot's 40, though long enough for the default rubric's band.
    const short =
      "Hi friends,\n\nWe opened a second shop in Tampines last month. The rent is S$6,400 and the lease runs 3 years.\n\nMy suggestion: read the renewal page before you sign. Good or not?";
    const full = [
      "Hi friends,",
      "A supplier sent a quotation of S$3,200 for 40 cartons. I asked for the price in year two and he said S$3,600, which is 12 percent more than today.",
      "My suggestion: ask for the year two price before you sign. Write it into the quotation.",
      "Good or not?",
    ].join("\n\n");

    expect(reading(pilot(short, { platform: "facebook" }), "platform.length").score).toBeLessThan(
      reading(pilot(short, { platform: "facebook" }), "platform.length").maxScore,
    );
    expect(reading(pilot(full, { platform: "facebook" }), "platform.length").score).toBe(
      reading(pilot(full, { platform: "facebook" }), "platform.length").maxScore,
    );
  });

  it("gives threads no hashtags in the text", () => {
    const text = "A supplier sent a quotation of S$3,200 for 40 cartons. Ask for the year two price. #SmallBusiness";

    expect(reading(pilot(text, { platform: "threads" }), "platform.hashtags").score).toBeLessThan(
      reading(pilot(text, { platform: "threads" }), "platform.hashtags").maxScore,
    );
    expect(reading(pilot(text), "platform.hashtags").score).toBe(reading(pilot(text), "platform.hashtags").maxScore);
  });

  it("runs an instagram caption 2 to 5 lines", () => {
    const lines = [
      "Hi friends,",
      "A free trial that asks for your card is not free.",
      "Ask for the price in month 2.",
      "Show this to your partner before you sign.",
      "Good or not?",
      "#SmallBusiness",
    ];

    const five = pilot(lines.slice(0, 5).join("\n"), { platform: "instagram" });
    const six = pilot(lines.join("\n"), { platform: "instagram" });

    expect(reading(five, "platform.structure").score).toBe(reading(five, "platform.structure").maxScore);
    expect(reading(six, "platform.structure").score).toBeLessThan(reading(six, "platform.structure").maxScore);
    expect(fixFor(six, "platform.structure")).toContain("2 to 5 short lines");
  });
});
