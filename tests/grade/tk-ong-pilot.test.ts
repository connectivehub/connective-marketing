// Intent: the W3A-4 brief, "Rubric lib/grade/rubrics/tk-ong-pilot-1.ts". The pilot keeps the
// default rubric's rules, requires the fictional bio, blocks the policy and divisive
// categories from the approval queue, and records the weekly mix as data. The default rubric
// keeps its version and its behaviour.

import { describe, expect, it } from "vitest";
import { DEFAULT_RUBRIC, findRubric, TK_ONG_PILOT_1, type Rubric } from "../../lib/grade/rubrics/index.ts";
import type { GradeInput } from "../../lib/grade/types.ts";
import { CONFIG, failedChecks, grade } from "./support.ts";

const BIO = "Kopi and Cashflow. TK Ong is a fictional character.";
const CLEAN = "A supplier sent a quotation of S$3,200 for 40 cartons.\n\nMy suggestion: ask for the year two price. Do you agree?";
// A policy post with no figure, so nothing but the category block can fail it.
const POLICY = "My suggestion: the grant form should be one page. Do you agree?";

function pilot(text: string, over: Partial<GradeInput> = {}, rubric: Rubric = TK_ONG_PILOT_1) {
  return grade(text, { platform: "x", identity: "tk_ong", bio: BIO, ...over }, CONFIG, rubric);
}

describe("the tk-ong-pilot-1 rubric", () => {
  it("is found by its name and version", () => {
    expect(findRubric("tk-ong-pilot-1")).toMatchObject({ name: "tk-ong-pilot-1", version: "1.0.0" });
  });

  it("keeps the default rubric's weights, platform rules and compliance rules", () => {
    expect(TK_ONG_PILOT_1.weights).toEqual(DEFAULT_RUBRIC.weights);
    expect(TK_ONG_PILOT_1.platforms).toEqual(DEFAULT_RUBRIC.platforms);
    expect(TK_ONG_PILOT_1.compliance).toEqual(DEFAULT_RUBRIC.compliance);
    expect(TK_ONG_PILOT_1.antiSlop).toEqual(DEFAULT_RUBRIC.antiSlop);
  });

  it("records the weekly mix as data", () => {
    expect(TK_ONG_PILOT_1.weeklyMix).toEqual({ useful: 5, divisive: 1, ai: 1 });
  });

  it("blocks the policy and divisive categories", () => {
    expect(TK_ONG_PILOT_1.blockedCategories).toEqual(["policy", "divisive"]);
  });

  it("requires the bio to carry the fictional disclosure", () => {
    expect(TK_ONG_PILOT_1.personas.tk_ong?.requireDisclosureBio).toBe(true);
  });

  it("forbids the pilot's officialdom terms as whole words", () => {
    expect(failedChecks(pilot("The civil servants wrote back about the form."))).toEqual(["forbidden_topic"]);
  });
});

describe("a blocked category", () => {
  it("hard-fails a policy post and says to hold it for Leon", () => {
    const result = pilot(POLICY, { isPolicyPost: true });

    expect(failedChecks(result)).toEqual(["blocked_category"]);
    expect(result.layer1.hardFails[0]!.reason).toContain("this rubric holds a policy post");
    expect(result.layer1.fixes[0]!.instruction).toContain("until Leon approves the policy category");
  });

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
    expect(failedChecks(grade(CLEAN, { isDivisive: true }))).toEqual([]);
  });
});

describe("the default rubric", () => {
  it("keeps its version and adds no blocked category", () => {
    expect(DEFAULT_RUBRIC.version).toBe("1.0.0");
    expect(DEFAULT_RUBRIC.blockedCategories).toBeUndefined();
    expect(DEFAULT_RUBRIC.weeklyMix).toBeUndefined();
    expect(DEFAULT_RUBRIC.personas.tk_ong?.requireDisclosureBio).toBe(false);
  });
});
