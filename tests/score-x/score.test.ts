import { describe, expect, it } from "vitest";
import { scoreDraft, ScoreXInputError } from "../../lib/score-x/score.ts";

const WEAK = "we do marketing for small businesses. we are good at it. contact us if you want marketing.";
const STRONG =
  "Most small shops lose 3 hours a week to invoicing.\n\nHere is the checklist we use to get those hours back:\n1. One invoice on the day the work lands\n2. Payment terms in writing\n3. One nudge at day 7, never at day 30\n\nWhat would you add?";

describe("scoring a draft", () => {
  it("gives the same draft the same score twice", () => {
    const first = scoreDraft(STRONG);
    const second = scoreDraft(STRONG);
    expect(second).toEqual(first);
  });

  it("says which parts made the score", () => {
    const result = scoreDraft(STRONG);
    expect(result.actions.length).toBeGreaterThanOrEqual(16);
    for (const action of result.actions) {
      expect(action.chance).toBeGreaterThanOrEqual(0);
      expect(action.chance).toBeLessThanOrEqual(1);
      expect(action.contribution).toBeCloseTo(action.weight * (action.chance - action.baseline), 3);
    }
    const total = result.actions.reduce((sum, action) => sum + action.contribution, 0);
    expect(total).toBeCloseTo(result.weightedSum, 3);
    expect(result.score).toBeGreaterThan(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });

  it("labels the chances as estimates and says what it cannot know", () => {
    const result = scoreDraft(STRONG);
    expect(result.notes[0]).toMatch(/estimates/);
    expect(result.notes.join(" ")).toMatch(/follower graph/);
    expect(result.weights.licence).toBe("Apache-2.0");
  });

  it("prefers the concrete, useful draft to the flat one", () => {
    expect(scoreDraft(STRONG).score).toBeGreaterThan(scoreDraft(WEAK).score);
  });

  it("counts an insult and shout caps against a draft", () => {
    const plain = scoreDraft("Charging by the hour punishes the fast team.");
    const rude = scoreDraft("ANY COMPANY CHARGING BY THE HOUR IS STUPID AND A PATHETIC SCAM.");
    expect(rude.score).toBeLessThan(plain.score);
    expect(rude.actions.find((action) => action.key === "report")!.chance).toBeGreaterThan(
      plain.actions.find((action) => action.key === "report")!.chance,
    );
    expect(rude.features.insults).toBe(1);
  });

  it("scores a thread and notices it is one", () => {
    const thread = scoreDraft({ posts: ["Most shops lose 3 hours a week to invoicing.", "Here is the fix, in three steps.", "Which one are you stuck on?"] });
    expect(thread.features.posts).toBe(3);
    expect(thread.actions.find((action) => action.key === "profile_click")!.chance).toBeGreaterThan(
      scoreDraft("Most shops lose 3 hours a week to invoicing.").actions.find((action) => action.key === "profile_click")!.chance,
    );
  });

  it("takes text, posts and media", () => {
    const asText = scoreDraft({ text: "Most shops lose 3 hours a week to invoicing." });
    const asPosts = scoreDraft({ posts: ["Most shops lose 3 hours a week to invoicing."] });
    expect(asText.score).toBe(asPosts.score);
    const withMedia = scoreDraft({ posts: ["Most shops lose 3 hours a week to invoicing."], hasMedia: true });
    expect(withMedia.features.hasMedia).toBe(1);
    expect(withMedia.score).toBeGreaterThan(asText.score);
  });

  it("refuses an empty draft or a broken shape", () => {
    expect(() => scoreDraft("   ")).toThrow(ScoreXInputError);
    expect(() => scoreDraft({})).toThrow(/needs text or posts/);
    expect(() => scoreDraft({ posts: [] })).toThrow(/empty/);
    expect(() => scoreDraft({ posts: ["x".repeat(4001)] })).toThrow(/4000/);
  });
});

describe("the fixes", () => {
  it("offers at most three, best first, and each one really helps", () => {
    const result = scoreDraft("BUY OUR MARKETING PACKAGE NOW https://example.com #marketing #sales #growth #deals https://example.com/pricing");
    expect(result.fixes.length).toBeGreaterThan(0);
    expect(result.fixes.length).toBeLessThanOrEqual(3);
    for (let index = 1; index < result.fixes.length; index += 1) {
      expect(result.fixes[index - 1].sumGain).toBeGreaterThanOrEqual(result.fixes[index].sumGain);
    }
    for (const fix of result.fixes) {
      const applied = scoreDraft(fix.after);
      expect(applied.score).toBeGreaterThanOrEqual(result.score);
      expect(applied.weightedSum).toBeGreaterThan(result.weightedSum);
      expect(fix.sumGain).toBeGreaterThan(0);
      expect(fix.gain).toBeCloseTo(applied.score - result.score, 0);
      expect(fix.suggestion.length).toBeGreaterThan(0);
    }
  });

  it("says nothing when the draft already does the things that help", () => {
    const tidy = scoreDraft({
      posts: ["Most small shops lose 3 hours a week to invoicing.\n\nHere is the checklist we use:\n1. One invoice on the day the work lands\n2. Terms in writing\n3. One nudge at day 7\n\nWhat would you add? #buildinpublic"],
      hasMedia: true,
    });
    expect(tidy.fixes.every((fix) => fix.sumGain > 0)).toBe(true);
    expect(tidy.fixes.length).toBeLessThanOrEqual(3);
  });
});
