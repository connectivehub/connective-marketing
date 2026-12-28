// The check has to turn down a page of the report put in motion, and let a real hook through.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkReel, passes, type Storyboard } from "../../lib/reels/check.ts";

const example = (): Storyboard =>
  JSON.parse(readFileSync(new URL("../../skills/produce/infographic-reels/storyboard-example.json", import.meta.url), "utf8")) as Storyboard;
const failing = (change: (board: Storyboard) => void): string[] => {
  const board = example();
  change(board);
  return checkReel(board).filter(({ answer }) => answer === "fail").map(({ rule }) => rule);
};

/** The same subject as the example, made the wrong way: label, headline with the answer, definition, chart, logo. */
const slicedReport = (): Storyboard => ({
  id: "sliced-report",
  ours: true,
  seconds: 22,
  report_says: "Opportunity cost. A weekly one-hour meeting of eight people costs a firm S$20,800 a year.",
  hook: { line: "A weekly meeting costs S$20,800 a year", question: "" },
  answer_from: 0,
  term: "Opportunity cost",
  sound: {},
  beats: [
    { from: 0, to: 3, words: ["Opportunity cost", "A weekly meeting costs S$20,800 a year"], see: "The finished bar chart", layout: "page" },
    { from: 3, to: 6, words: ["Opportunity cost: what the time could have earned."], see: "The bars again", layout: "page" },
    { from: 6, to: 9, words: ["Eight people, one hour."], see: "Eight squares", layout: "page" },
    { from: 9, to: 12, words: ["Fifty weeks a year."], see: "More squares", layout: "page" },
    { from: 12, to: 15, words: ["Example rate: S$50."], see: "A number", layout: "page" },
    { from: 15, to: 18, words: ["Invite fewer people."], see: "Four squares", layout: "page" },
    { from: 18, to: 19.4, words: ["Invite fewer people."], see: "Four squares", layout: "page" },
    { from: 19.4, to: 22, words: ["Count the room before you book it."], see: "The logo", layout: "end card" },
  ],
  made_up: true,
});

describe("an infographic Reel", () => {
  it("passes when it hooks", () => {
    expect(checkReel(example()).filter(({ answer }) => answer !== "pass")).toEqual([]);
  });

  it("fails when a page of the report is put in motion", () => {
    const results = checkReel(slicedReport());
    expect(passes(results)).toBe(false);
    const rules = results.filter(({ answer }) => answer === "fail").map(({ rule }) => rule);
    expect(rules).toEqual(expect.arrayContaining(["opening", "open_question", "term_late", "layouts", "sound", "ending", "own_opening", "point", "rivals"]));
  });

  it.each([
    ["the answer at the start", "open_question", (board: Storyboard) => void (board.answer_from = 2)],
    ["a term in the first picture", "term_late", (board: Storyboard) => void board.beats[0]!.words!.push("Opportunity cost")],
    ["the same frame throughout", "layouts", (board: Storyboard) => board.beats.forEach((beat) => (beat.layout = "page"))],
    ["no sound", "sound", (board: Storyboard) => void (board.sound = {})],
    ["a long logo card", "ending", (board: Storyboard) => void (board.beats.at(-1)!.layout = "logo card")],
    ["a hook with the page's own figure", "own_opening", (board: Storyboard) => void (board.hook.line = "S$20,800 for this meeting.")],
    ["a pile of words", "few_words", (board: Storyboard) => void (board.beats[3]!.words = ["one two three four five six seven", "eight nine ten eleven twelve thirteen"])],
    ["a line too long to say", "speech", (board: Storyboard) => void (board.beats[3]!.say = "one two three four five six seven eight nine ten eleven")],
    ["made-up numbers that don't say so", "figures", (board: Storyboard) => board.beats.forEach((beat) => (beat.words = beat.words?.filter((word) => word !== "Example")))],
    ["no rivals", "rivals", (board: Storyboard) => void (board.hook.rivals = [])],
  ])("is turned down for %s", (_, rule, change) => {
    expect(failing(change)).toContain(rule);
  });

  it("says what it couldn't see in a video that was only partly watched", () => {
    const board: Storyboard = { ...example(), ours: false, seen_to: 4.5, answer_from: null, beats: example().beats.slice(0, 2) };
    const results = checkReel(board);
    expect(results.filter(({ answer }) => answer === "not seen").map(({ rule }) => rule)).toEqual(["open_question", "layouts", "ending"]);
    expect(passes(results)).toBe(true);
  });
});
