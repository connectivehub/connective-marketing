import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ACTION_WEIGHTS, ACTION_WEIGHT_BY_KEY, WEIGHTS_SOURCE } from "../../lib/score-x/weights.ts";

describe("the weights", () => {
  it("come from a named commit of X's own repository", () => {
    expect(WEIGHTS_SOURCE.repository).toBe("xai-org/x-algorithm");
    expect(WEIGHTS_SOURCE.file).toBe("home-mixer/params/param.rs");
    expect(WEIGHTS_SOURCE.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(WEIGHTS_SOURCE.url).toContain(WEIGHTS_SOURCE.commit);
    expect(WEIGHTS_SOURCE.licence).toBe("Apache-2.0");
  });

  it("hold one row per action, with nothing doubled", () => {
    expect(ACTION_WEIGHTS.length).toBeGreaterThanOrEqual(16);
    const keys = ACTION_WEIGHTS.map((action) => action.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const action of ACTION_WEIGHTS) {
      expect(Number.isFinite(action.weight)).toBe(true);
      expect(action.param).toMatch(/Weight$/);
      expect(action.about.length).toBeGreaterThan(0);
      expect(ACTION_WEIGHT_BY_KEY[action.key]).toBe(action);
    }
  });

  it("carry the figures at the pinned commit", () => {
    expect(ACTION_WEIGHT_BY_KEY.favorite.weight).toBe(0.708);
    expect(ACTION_WEIGHT_BY_KEY.reply.weight).toBe(5.0);
    expect(ACTION_WEIGHT_BY_KEY.quote.weight).toBe(7.0);
    expect(ACTION_WEIGHT_BY_KEY.share_via_copy_link.weight).toBe(20.0);
    expect(ACTION_WEIGHT_BY_KEY.report.weight).toBe(-234.0);
    expect(ACTION_WEIGHT_BY_KEY.mute_author.weight).toBe(-58.8);
  });

  it("keep the negative actions negative", () => {
    for (const key of ["not_interested", "mute_author", "block_author", "report"]) {
      expect(ACTION_WEIGHT_BY_KEY[key].weight).toBeLessThan(0);
    }
    for (const key of ["favorite", "reply", "retweet", "quote"]) {
      expect(ACTION_WEIGHT_BY_KEY[key].weight).toBeGreaterThan(0);
    }
  });

  it("ship the Apache notice beside them", () => {
    const notice = readFileSync(new URL("../../lib/score-x/NOTICE.md", import.meta.url), "utf8");
    expect(notice).toContain("Apache License");
    expect(notice).toContain(WEIGHTS_SOURCE.commit);
    expect(notice).toContain("xai-org/x-algorithm");
  });
});
