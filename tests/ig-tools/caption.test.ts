// Intent: the port of instagram-agent-skill's caption.py (scripts/ig-tools/NOTICE): show what
// the feed shows in its first 125 characters, and fail a caption over 5 hashtags.

import { describe, expect, it } from "vitest";
import { lintCaption, showCaption } from "../../lib/ig-tools/caption.ts";

// Written as skills/produce/infographic-reels asks for a Reel's caption. The figures are made up.
const OPENING = "Your quote sat in an inbox for 4 days. By then the customer had bought down the road.";
const CAPTION = [
  OPENING,
  "What the video left out: agree who can say yes when the boss is away.",
  "Source: our own example.",
  "#SingaporeSME #Quoting",
].join("\n\n");

const check = (caption: string, name: string, options: Parameters<typeof lintCaption>[1] = {}) =>
  lintCaption(caption, options).checks.find((found) => found.check === name)!;

describe("caption preview", () => {
  it("shows the first 125 characters, which is what the feed shows", () => {
    const report = lintCaption(CAPTION);

    expect(report.visible).toBe(
      "Your quote sat in an inbox for 4 days. By then the customer had bought down the road.\n\nWhat the video left out: agree who can",
    );
    expect(report.truncated).toBe(true);
    expect(report.verdict).toBe("READY");
  });

  it("counts an emoji as one character when it cuts", () => {
    expect(lintCaption("Pay 📄 on time.", { cut: 5 }).visible).toBe("Pay 📄");
  });

  it("draws the fold in a box, and says there is more", () => {
    const printed = showCaption(lintCaption(CAPTION));

    expect(printed).toContain("| Your quote sat in an inbox for 4 days. By then the   |");
    expect(printed).toContain("... more +");
    expect(showCaption(lintCaption("Ask who fixes it."))).toContain("(whole caption fits) +");
  });
});

describe("caption checks", () => {
  it("fails a sixth hashtag, stacked ones counted one by one", () => {
    const five = `${OPENING}\n\n#sme#quoting#singapore #owners #invoices`;

    expect(check(five, "HASHTAGS").status).toBe("PASS");
    expect(check(`${five} #retail`, "HASHTAGS")).toMatchObject({ status: "FAIL", detail: "6 hashtags, over Instagram's cap of 5" });
    expect(lintCaption(`${five} #retail`).verdict).toBe("FIX");
  });

  it("warns on a hashtag that says nothing about the video", () => {
    expect(check(`${OPENING}\n\n#quoting #FYP`, "HASHTAGS")).toMatchObject({
      status: "WARN",
      detail: "2 hashtags, 1 of them generic (#FYP)",
    });
  });

  it("does not take a number or a web address for a hashtag", () => {
    expect(lintCaption("We are number 1 & rising: https://example.com/a#top").hashtags).toEqual([]);
  });

  it.each([
    ["FIRST LINE", "FAIL", "#SingaporeSME owners, read this."],
    ["FIRST LINE", "WARN", "Your quote sat in an inbox for 4 days and by the time anybody opened it the customer had already bought the whole job from the shop down the road."],
    ["HOOK IS CONCRETE", "WARN", "Some quotes wait. Then they are lost."],
    ["TAG PLACEMENT", "WARN", "A quote waited 4 days. #quoting"],
    ["LINKS", "WARN", "The full sheet is at connective-labs.com/quotes."],
    ["ONE ASK", "WARN", "Save this for Monday, and follow for more."],
    ["EMOJI", "WARN", "Three fixes:\n✅ price it\n✅ send it"],
    ["INVISIBLE", "WARN", "A quote waited 4\u00A0days."],
    ["LENGTH", "FAIL", "Ask who fixes it. ".repeat(123)],
  ])("%s: %s for %j", (name, status, caption) => {
    expect(check(caption, name).status).toBe(status);
  });

  it("accepts a caption that asks for nothing, or for one thing", () => {
    expect(check(CAPTION, "ONE ASK")).toMatchObject({ status: "PASS", detail: "no ask" });
    expect(check(`${CAPTION}\n\nSave this for Monday.`, "ONE ASK")).toMatchObject({ status: "PASS", detail: "one ask: save this" });
  });

  it("says which search terms are missing, and fails when none is there", () => {
    expect(check(CAPTION, "SEARCH TERMS", { keywords: ["quote", "invoice"] })).toMatchObject({
      status: "WARN",
      detail: "1 of 2 present, 1 before the cut. Missing: invoice",
    });
    expect(check(CAPTION, "SEARCH TERMS", { keywords: ["payroll"] }).status).toBe("FAIL");
    expect(lintCaption(CAPTION).checks.map((found) => found.check)).not.toContain("SEARCH TERMS");
  });
});
