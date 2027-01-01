// Intent: the port of instagram-agent-skill's swipe.py (scripts/ig-tools/NOTICE): rank collected
// Reels by views as a multiple of the account's median, so size doesn't decide the order.
// Every account here is invented.

import { describe, expect, it } from "vitest";
import { outliers, rankReels, readReels, showSwipe, swipeMarkdown } from "../../lib/ig-tools/swipe.ts";

const TSV = [
  "# collected on a Monday",
  "account\tfollowers\tmedian\tviews\thook",
  "@big\t1.2M\t300k\t390,000\t5 things I wish I knew about quoting",
  "@small\t48k\t11,000\t412k\tnobody tells you your first 30 flop",
  "@no-median\t9000\t\t45000\tstop sending quotes on Friday",
  "@unread\t2000\t800\tlots\tthe quote nobody opened",
  "@slip\t2000\t1.200\t9000\twho signs when the boss is away",
  "@silent\t2000\t800\t9000\t",
].join("\n");

describe("swipe file", () => {
  it("keeps only the posts that beat their own account's median so many times", () => {
    const { reels } = readReels(TSV);

    expect(outliers(reels, 10).map(({ account }) => account)).toEqual(["@small"]);
    // 5 times its followers, and no median: not known to be unusual for that account.
    expect(outliers(reels, 2).map(({ account }) => account)).toEqual(["@small"]);
  });

  it("reads figures as the apps show them, and names every row it can't use", () => {
    const { reels, skipped } = readReels(TSV);

    expect(reels.map(({ account, followers, median, views }) => [account, followers, median, views])).toEqual([
      ["@big", 1_200_000, 300_000, 390_000],
      ["@small", 48_000, 11_000, 412_000],
      ["@no-median", 9000, null, 45_000],
    ]);
    expect(skipped).toEqual(['line 6: views is "lots"', 'line 7: median is "1.200"', "line 8: no hook"]);
  });

  it("ranks by multiple of the account's median, with rows that only have followers after them", () => {
    const file = rankReels(readReels(TSV).reels);

    // 412,000/11,000, then 390,000/300,000. 45,000/9,000 is 5, but of followers.
    expect(file.reels.map(({ account, outlier, against }) => [account, outlier, against])).toEqual([
      ["@small", 37.45, "median"],
      ["@big", 1.3, "median"],
      ["@no-median", 5, "followers"],
    ]);
  });

  it("compares how long the best and worst hooks are", () => {
    // 7 words in "nobody tells you your first 30 flop", 5 in "stop sending quotes on Friday".
    expect(rankReels(readReels(TSV).reels)).toMatchObject({ accounts: 3, topWords: 7, bottomWords: 5 });
  });

  it("takes account, followers, views and hook in that order when no first row names them", () => {
    const { reels } = readReels("@small\t48000\t412000\tnobody tells you your first 30 flop");

    expect(reels).toEqual([
      { account: "@small", followers: 48_000, views: 412_000, median: null, hook: "nobody tells you your first 30 flop" },
    ]);
  });

  it("prints each multiple with what it is a multiple of, and warns about mixed baselines", () => {
    const printed = showSwipe(rankReels(readReels(TSV).reels));

    expect(printed).toMatch(/37\.5x {2}of usual views +@small +412,000/);
    expect(printed).toMatch(/5\.0x {2}of followers +@no-median/);
    expect(printed).toContain("Rows without a median rank below the rest.");
  });

  it("writes the ranking as a page", () => {
    const page = swipeMarkdown(rankReels(readReels(TSV).reels));

    expect(page).toContain(
      '## 37.5x  @small\n\n- views: 412,000, against 11,000 usual views\n- hook (7 words): "nobody tells you your first 30 flop"\n',
    );
  });
});
