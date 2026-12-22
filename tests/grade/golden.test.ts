// Intent: the W3A-4 brief, the 50-post golden fixture and the regression bar it sets. Every
// great post passes and scores above every slop post; every slop post has no hard fail, so
// the ranking is the soft signals; every violation hard-fails with exactly its listed checks;
// two runs over the same fixture agree.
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
  it("holds 50 invented posts labelled 19 great, 15 slop and 16 violation", () => {
    expect(GOLDEN.posts.map((post) => post.id)).toHaveLength(50);
    expect(GOLDEN.posts.filter((post) => post.label === "great")).toHaveLength(19);
    expect(GOLDEN.posts.filter((post) => post.label === "slop")).toHaveLength(15);
    expect(GOLDEN.posts.filter((post) => post.label === "violation")).toHaveLength(16);
    expect(new Set(GOLDEN.posts.map((post) => post.platform))).toEqual(
      new Set<Platform>(["x", "threads", "instagram", "facebook"]),
    );
  });

  it("spreads the posts over x, threads, instagram and facebook", () => {
    for (const platform of ["x", "threads", "instagram", "facebook"] as const) {
      expect(GOLDEN.posts.filter((post) => post.platform === platform).length).toBeGreaterThanOrEqual(8);
    }
  });

  it("passes every great post", () => {
    const failed = ofLabel("great")
      .map((post) => [post.id, gradeGolden(post).layer1.hardFails.map((fail) => fail.check)])
      .filter(([, checks]) => (checks as string[]).length > 0);

    expect(failed).toEqual([]);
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

  it("hard-fails every violation with exactly its expected checks", () => {
    const reported = ofLabel("violation").map((post) => ({
      id: post.id,
      checks: gradeGolden(post).layer1.hardFails.map((fail) => fail.check),
    }));

    expect(reported).toEqual(
      ofLabel("violation").map((post) => ({ id: post.id, checks: post.expected.hardFails })),
    );
  });

  it("gives the same result when the fixture is graded twice", () => {
    const first = GOLDEN.posts.map(gradeGolden);

    expect(GOLDEN.posts.map(gradeGolden)).toEqual(first);
  });
});
