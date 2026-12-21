import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { importHistoryCsv } from "../../lib/history/import.ts";
import { checkForRepeat } from "../../lib/history/repeat-check.ts";
import { InMemoryHistoryStore } from "../../lib/history/store.ts";
import type { HistoryPost } from "../../lib/schemas/types.ts";

// Invented posts only. Expected values are typed by hand: the fixture post each
// candidate is or is not a repeat of, and its link.
const csvFixture = readFileSync(new URL("./fixtures/history-posts.csv", import.meta.url), "utf8");

const HIRING_POST_URL = "https://www.linkedin.com/posts/history-placeholder-hiring-001";
const PRICING_POST_URL = "https://history-placeholder.substack.com/p/pricing-is-a-message";

function importedHistory(): HistoryPost[] {
  const store = new InMemoryHistoryStore();
  importHistoryCsv(csvFixture, store);
  return [...store.all()];
}

// Invented archive: one original, a re-run of it, and a re-run of that re-run.
function rerunChain(): HistoryPost[] {
  const shared = {
    identity: "connective_labs",
    platform: "x",
    topic: "runway",
    source: "import",
  } as const;
  return [
    {
      ...shared,
      id: "past-original",
      posted_at: "2026-05-01T00:00:00.000Z",
      url: "https://example.test/posts/runway-original",
      text: "Everyone quotes runway in months. Nobody quotes it in decisions. A founder with 9 months left and one clear no beats a founder with 18 months and five maybes.",
      summary: "Runway is measured in decisions.",
    },
    {
      ...shared,
      id: "past-rerun-later",
      posted_at: "2026-06-10T00:00:00.000Z",
      url: "https://example.test/posts/runway-rerun",
      text: "Everyone quotes runway in months. Nobody quotes it in decisions. A founder with 9 months left and one clear no still beats a founder with 18 months and five maybes.",
      summary: "Runway is measured in decisions, again.",
      rerun_of: "past-original",
    },
    {
      ...shared,
      id: "past-rerun-latest",
      posted_at: "2026-07-20T00:00:00.000Z",
      url: "https://example.test/posts/runway-rerun-again",
      text: "Everyone quotes runway in months. Nobody quotes it in decisions. A founder with 9 months left and one clear no beats a founder sitting on 18 months and five maybes.",
      summary: "Runway is measured in decisions, once more.",
      rerun_of: "past-rerun-later",
    },
  ];
}

describe("SPEC.md acceptance test: a draft that repeats a past post is flagged with that post's link", () => {
  it("history-import: the draft fails and carries the past post's id and link", () => {
    const draft = {
      text: "Most hiring rounds fail before the first interview. You write the job ad for someone who does not exist, then reject everyone who is actually available.",
      topic: "hiring",
    };

    const verdict = checkForRepeat(draft, importedHistory());

    expect(verdict.pass).toBe(false);
    expect(verdict.pass === false && verdict.post_id).toBe("history-post-001");
    expect(verdict.pass === false && verdict.post_url).toBe(HIRING_POST_URL);
    expect(verdict.pass === false && verdict.reason).toBe(`Repeats a past post: ${HIRING_POST_URL}`);
  });
});

describe("T19 repeat check: a take fails with a link to the past post", () => {
  it("T19: the same post reworded slightly is a repeat", () => {
    const take = {
      text: "Pricing is a message, not a spreadsheet. If a number needs a footnote, the offer is doing too much work.",
      topic: "pricing",
    };

    const verdict = checkForRepeat(take, importedHistory());

    expect(verdict.pass).toBe(false);
    expect(verdict.pass === false && verdict.post_url).toBe(PRICING_POST_URL);
  });

  it("T19: a different post on the same topic is not a repeat", () => {
    const take = {
      text: "We filled three roles last quarter and none of them came from a job ad. Each one started as a public argument I published and someone replied to.",
      topic: "hiring",
    };

    const verdict = checkForRepeat(take, importedHistory());

    expect(verdict).toEqual({ pass: true });
  });

  it("T19: a topic worded differently still matches the same past post", () => {
    const take = {
      text: "Most hiring rounds fail before the first interview. You write the job ad for a person who does not exist, then reject everyone who is available.",
      topic: "hiring practices",
    };

    const verdict = checkForRepeat(take, importedHistory());

    expect(verdict.pass).toBe(false);
    expect(verdict.pass === false && verdict.post_id).toBe("history-post-001");
  });

  it("T19: the same words filed under an unrelated topic are still a repeat", () => {
    const take = {
      text: "Pricing is a message, not a spreadsheet. If the number needs a footnote, the offer is doing too much of the work.",
      topic: "maintenance",
    };

    const verdict = checkForRepeat(take, importedHistory());

    expect(verdict.pass).toBe(false);
    expect(verdict.pass === false && verdict.post_id).toBe("history-post-003");
    expect(verdict.pass === false && verdict.post_url).toBe(PRICING_POST_URL);
  });

  it("T19: a one-line take that repeats a long post's summary is a repeat", () => {
    const take = {
      text: "Hiring rounds fail before the first interview.",
      topic: "hiring",
    };

    const verdict = checkForRepeat(take, importedHistory());

    expect(verdict.pass).toBe(false);
    expect(verdict.pass === false && verdict.post_id).toBe("history-post-001");
  });

  it("T19: a post written in Chinese characters is matched on its wording", () => {
    const history: HistoryPost[] = [
      {
        id: "past-chinese",
        identity: "leon",
        platform: "substack",
        posted_at: "2026-07-01T00:00:00.000Z",
        url: "https://example.test/posts/chinese",
        text: "招聘流程在第一次面试之前就失败了。你写的职位描述属于一个并不存在的人。",
        summary: "招聘在面试之前就失败了。",
        topic: "招聘",
        source: "import",
      },
    ];
    const take = {
      text: "招聘流程在第一次面试之前就已经失败了。你写的职位描述属于一个不存在的人。",
      topic: "招聘",
    };

    const verdict = checkForRepeat(take, history);

    expect(verdict.pass).toBe(false);
    expect(verdict.pass === false && verdict.post_id).toBe("past-chinese");
  });

  it("T19: an unrelated post on an unrelated topic passes", () => {
    const take = {
      text: "The carousel template renders six slides at 1080 by 1350 and every slide gets a credit line.",
      topic: "design",
    };

    expect(checkForRepeat(take, importedHistory())).toEqual({ pass: true });
  });

  it("T19: an empty history passes every candidate", () => {
    const take = { text: "Most hiring rounds fail before the first interview.", topic: "hiring" };

    expect(checkForRepeat(take, [])).toEqual({ pass: true });
  });
});

describe("T19 deliberate re-runs: rerun_of names the post being repeated", () => {
  it("T19: a repeat passes when the candidate is marked a re-run of that post", () => {
    const take = {
      text: "Most hiring rounds fail before the first interview. You write the job ad for someone who does not exist, then reject everyone who is actually available.",
      topic: "hiring",
      rerun_of: "history-post-001",
    };

    expect(checkForRepeat(take, importedHistory())).toEqual({ pass: true });
  });

  it("T19: marking the original covers the re-runs already in the archive", () => {
    const take = {
      text: "Everyone quotes runway in months. Nobody quotes it in decisions. A founder with 9 months left and one clear no beats a founder with 18 months and five maybes.",
      topic: "runway",
      rerun_of: "past-original",
    };

    expect(checkForRepeat(take, rerunChain())).toEqual({ pass: true });
  });

  it("T19: marking a later re-run also covers the original", () => {
    const take = {
      text: "Everyone quotes runway in months. Nobody quotes it in decisions. A founder with 9 months left and one clear no beats a founder with 18 months and five maybes.",
      topic: "runway",
      rerun_of: "past-rerun-later",
    };

    expect(checkForRepeat(take, rerunChain())).toEqual({ pass: true });
  });

  it("T19: marking a re-run of a different post does not excuse the repeat", () => {
    const take = {
      text: "Most hiring rounds fail before the first interview. You write the job ad for someone who does not exist, then reject everyone who is actually available.",
      topic: "hiring",
      rerun_of: "history-post-003",
    };

    const verdict = checkForRepeat(take, importedHistory());

    expect(verdict.pass).toBe(false);
    expect(verdict.pass === false && verdict.post_id).toBe("history-post-001");
  });
});

describe("T19 matching is deterministic and picks the closest past post", () => {
  it("T19: of two close past posts, the nearer one is reported", () => {
    const history: HistoryPost[] = [
      {
        id: "past-older",
        identity: "leon",
        platform: "linkedin",
        posted_at: "2026-01-05T00:00:00.000Z",
        url: "https://example.test/posts/older",
        text: "Most hiring rounds fail before the first interview because the job ad describes a person who does not exist.",
        summary: "Job ads describe a person who does not exist.",
        topic: "hiring",
        source: "import",
      },
      {
        id: "past-nearer",
        identity: "leon",
        platform: "linkedin",
        posted_at: "2026-06-05T00:00:00.000Z",
        url: "https://example.test/posts/nearer",
        text: "Most hiring rounds fail before the first interview. You write the job ad for a person who does not exist, then reject everyone who is available.",
        summary: "Hiring rounds fail before the first interview.",
        topic: "hiring",
        source: "import",
      },
    ];
    const take = {
      text: "Most hiring rounds fail before the first interview. You write the job ad for a person who does not exist, then reject everyone who is available.",
      topic: "hiring",
    };

    const verdict = checkForRepeat(take, history);

    expect(verdict.pass).toBe(false);
    expect(verdict.pass === false && verdict.post_id).toBe("past-nearer");
  });

  it("T19: the same history in either order gives the same verdict", () => {
    const history = importedHistory();
    const take = {
      text: "Most hiring rounds fail before the first interview. You write the job ad for someone who does not exist, then reject everyone who is actually available.",
      topic: "hiring",
    };

    const forward = checkForRepeat(take, history);
    const backward = checkForRepeat(take, [...history].reverse());

    expect(backward).toEqual(forward);
  });
});
