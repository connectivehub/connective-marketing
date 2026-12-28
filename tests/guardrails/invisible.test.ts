// Intent: invisible-character stripping, merged from instagram-agent-skill's slop.json (see
// scripts/ig-tools/NOTICE). It takes out what a reader can't see and keeps what an emoji needs.

import { describe, expect, it } from "vitest";
import { invisibleIn, stripInvisible } from "../../lib/guardrails/text.ts";

describe("invisible characters", () => {
  it.each([
    ["a zero-width space", "Check the to\u200Btal."],
    ["a soft hyphen", "Check the to\u00ADtal."],
    ["a word joiner", "Check the to\u2060tal."],
    ["a byte-order mark", "\uFEFFCheck the total."],
    ["a joiner between letters", "Check the to\u200Dtal."],
    ["a direction mark", "Check the total.\u200F"],
    ["a tag character", "Check the total.\u{E0041}"],
  ])("takes out %s", (_, text) => {
    expect(stripInvisible(text)).toBe("Check the total.");
  });

  it("turns an odd space into a plain one, so words stay apart", () => {
    expect(stripInvisible("Check\u00A0the\u202Ftotal.")).toBe("Check the total.");
  });

  it.each([
    ["a family", "👨\u200D👩\u200D👧"],
    ["a job with a skin tone", "🧑🏽\u200D🔧"],
    ["a flag spelt in tag letters", "\u{1F3F4}\u{E0067}\u{E0062}\u{E0073}\u{E0063}\u{E0074}\u{E007F}"],
    ["plain Chinese, Tamil and a price", "账单 S$1,200 கணக்கு"],
  ])("leaves %s as it was", (_, text) => {
    expect(stripInvisible(text)).toBe(text);
    expect(invisibleIn(text)).toEqual([]);
  });

  it("names each character it found, with how many", () => {
    expect(invisibleIn("a\u200Bb\u200Bc\u00A0d")).toEqual(["U+200B x2", "U+00A0 x1"]);
  });
});
