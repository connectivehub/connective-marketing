// Intent: the W3A-4 brief, the 50-post golden fixture and the bar it sets. Every great post
// passes and scores above every slop post; every slop post has no hard fail, so the ranking
// is the soft signals; every post's outcome is the one the fixture lists; two runs agree.
//
// The expected outcomes come from the fixture, written by hand. Nothing here recomputes them.

import { describe, expect, it } from "vitest";
import type { GuardrailConfig } from "../../lib/guardrails/index.ts";
import { gradeContent } from "../../lib/grade/index.ts";
import { TK_ONG_PILOT_1 } from "../../lib/grade/rubrics/index.ts";
import type { GradeResult, HardFailCheck } from "../../lib/grade/types.ts";
import type { Platform } from "../../lib/schemas/types.ts";
import fixture from "./fixtures/tk-ong-golden-50.json";

interface GoldenPost {
  id: string;
  label: "great" | "slop" | "violation";
  /** The one rule a violation breaks. */
  rule?: string;
  platform: Platform;
  input: {
    text: string;
    bio?: string;
    postDate?: string;
    links?: string[];
    isPolicyPost?: boolean;
    isDivisive?: boolean;
  };
  expected: { passed: boolean; hardFails: HardFailCheck[] };
}

const GOLDEN = fixture as unknown as {
  clientBlocklist: string[];
  electionPeriod: { start: string; end: string };
  posts: GoldenPost[];
};

const GUARDRAILS: GuardrailConfig = {
  clientBlocklist: GOLDEN.clientBlocklist,
  electionPeriod: GOLDEN.electionPeriod,
};

const ofLabel = (label: GoldenPost["label"]): GoldenPost[] => GOLDEN.posts.filter((post) => post.label === label);

function gradeGolden(post: GoldenPost): GradeResult {
  return gradeContent(
    { ...post.input, platform: post.platform, identity: "tk_ong" },
    { guardrails: GUARDRAILS, rubric: TK_ONG_PILOT_1 },
  );
}

const scoreOf = (post: GoldenPost): number => gradeGolden(post).layer1.score;

describe("the golden fixture", () => {
  it("holds 50 posts with unique ids, all three labels and the four platforms", () => {
    expect(GOLDEN.posts).toHaveLength(50);
    expect(new Set(GOLDEN.posts.map((post) => post.id)).size).toBe(50);
    expect(new Set(GOLDEN.posts.map((post) => post.label))).toEqual(new Set(["great", "slop", "violation"]));
    expect(new Set(GOLDEN.posts.map((post) => post.platform))).toEqual(
      new Set<Platform>(["x", "threads", "instagram", "facebook"]),
    );
  });

  it("grades every post to the outcome the fixture lists", () => {
    const reported = GOLDEN.posts.map((post) => {
      const result = gradeGolden(post).layer1;
      return { id: post.id, passed: result.passed, hardFails: result.hardFails.map((fail) => fail.check) };
    });

    expect(reported).toEqual(
      GOLDEN.posts.map((post) => ({ id: post.id, passed: post.expected.passed, hardFails: post.expected.hardFails })),
    );
  });

  it("scores every great post strictly above every slop post", () => {
    const great = ofLabel("great").map(scoreOf);
    const slop = ofLabel("slop").map(scoreOf);

    expect(Math.min(...great)).toBeGreaterThan(Math.max(...slop));
  });

  it("gives every slop post no hard fail, so the ranking rests on the soft signals", () => {
    const checks = ofLabel("slop").map((post) => gradeGolden(post).layer1.hardFails.map((fail) => fail.check));

    expect(checks).toEqual(ofLabel("slop").map(() => []));
  });

  it("gives the same result when the fixture is graded twice", () => {
    const first = GOLDEN.posts.map(gradeGolden);

    expect(GOLDEN.posts.map(gradeGolden)).toEqual(first);
  });
});
