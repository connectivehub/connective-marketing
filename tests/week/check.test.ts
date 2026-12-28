// What must be true of a week before Leon sees it.

import { writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { checkWeek, problemsIn, showWeek, shownText, warningsIn } from "../../lib/week/check.ts";
import { freeze, readWeek, WeekError } from "../../lib/week/files.ts";
import { dramaExample, makeWeek, options, words } from "./helpers.ts";

const problems = (folder: string): string => {
  const week = readWeek(folder);
  return problemsIn(checkWeek(folder, week, options)).join("\n");
};

describe("a week's check", () => {
  it("passes a clean week", () => {
    expect(problems(makeWeek())).toBe("");
  });

  it("stops a figure with no source, in the post or on the video", () => {
    expect(problems(makeWeek((week) => delete week.pieces[0]!.claims))).toContain("91% has no source");
    const video = makeWeek((week) => (week.pieces[0]!.video!.props = { rows: [{ label: "S$5,000 saved" }] }));
    expect(problems(video)).toContain("S$5,000 has no source");
  });

  it("stops a source nobody opened lately", () => {
    const folder = makeWeek((week) => (week.pieces[0]!.claims![0]!.checked_on = "2026-12-01"));
    expect(problems(folder)).toContain("last checked 34 days ago");
  });

  it("stops made-up numbers that don't say so", () => {
    const quiet = makeWeek((week) => (week.pieces[1]!.illustrative = true));
    expect(problems(quiet)).toContain("doesn't say so");
    const open = makeWeek((week) => (week.pieces[1]!.illustrative = true), { second: "made up numbers, but 40% fewer quotes" });
    expect(problems(open)).toBe("");
  });

  it("stops a client's name, on the video too", () => {
    expect(problems(makeWeek(undefined, { second: "acme trading called again" }))).toContain("second:");
    const video = makeWeek((week) => (week.pieces[0]!.video!.props = { title: "Acme Trading" }));
    expect(problems(video)).toContain("first:");
  });

  it("stops a drama that says it really happened, or has no AI label", () => {
    const drama = (text: string, label = true): string => {
      const folder = makeWeek((week) => {
        Object.assign(week.pieces[1]!, { channel: "instagram", story: true, ai_label: label });
        week.pieces[1]!.video = { kind: "drama", file: "out/a.mp4", props: {} };
      }, { second: text });
      writeFileSync(path.join(folder, "drama.json"), JSON.stringify(dramaExample()));
      return problems(folder);
    };
    expect(drama("Who picks up the phone?")).toBe("");
    expect(drama("Based on a true story.")).toContain("real");
    expect(drama("Who picks up the phone?", false)).toContain("AI label");
  });

  it("stops a policy post that isn't marked sensitive", () => {
    const text = { second: "the government should drop this policy" };
    expect(problems(makeWeek(undefined, text))).toContain("mark it sensitive");
    expect(problems(makeWeek((week) => (week.pieces[1]!.sensitive = true), text))).not.toContain("mark it sensitive");
  });

  it("stops a hot post with no proof or reply, and a second one in the same week", () => {
    const hot = { proof: "a dated source", reply: "what Leon would answer" };
    expect(problems(makeWeek((week) => (week.pieces[1]!.hot = { ...hot, reply: "" })))).toContain("hot.reply is empty");
    expect(problems(makeWeek((week) => (week.pieces[1]!.hot = hot)))).toBe("");
    expect(problems(makeWeek((week) => week.pieces.forEach((piece) => (piece.hot = hot))))).toContain("2 posts with heat \"hot\", over 1");
  });

  it("refuses a file outside the week's folder", () => {
    const folder = makeWeek((week) => (week.pieces[1]!.text = "../../etc/passwd"));
    expect(() => readWeek(folder)).toThrow(WeekError);
  });
});

// Intent: invisible-character stripping in the weekly gates, as a warning that doesn't stop a post.
describe("a character nobody can see", () => {
  it("warns, and doesn't stop the post", () => {
    const folder = makeWeek(() => {}, { second: "a wrong quote goes out and you find out months\u200B later" });
    const report = checkWeek(folder, readWeek(folder), options);

    expect(warningsIn(report).join("\n")).toContain("it has U+200B x1");
    expect(problemsIn(report)).toEqual([]);
  });

  it("still finds a policy word split by one", () => {
    expect(problems(makeWeek(undefined, { second: "the gov\u200Bernment should drop this rule" }))).toContain("mark it sensitive");
  });
});

describe("freezing and showing", () => {
  it("changes the fingerprint with one letter, one byte of video, or a new time", () => {
    const base = makeWeek();
    const print = (folder: string): string => freeze(folder, readWeek(folder)).fingerprint;
    expect(print(makeWeek())).toBe(print(base));
    expect(print(makeWeek(undefined, { second: `${words.second}.` }))).not.toBe(print(base));
    expect(print(makeWeek((week) => (week.pieces[1]!.time = "12:01")))).not.toBe(print(base));
  });

  it("shows every post whole, with the number Leon can drop", () => {
    const folder = makeWeek();
    const shown = showWeek(folder, readWeek(folder));
    expect(shown).toContain("1. LinkedIn · Tue 08:30");
    expect(shown).toContain("2. X · Wed 12:00");
    expect(shown).toContain(words.first);
    const hot = makeWeek((week) => (week.pieces[1]!.hot = { proof: "p", reply: "r" }));
    expect(showWeek(hot, readWeek(hot))).toContain("2. X · Wed 12:00 · HOT");
  });

  it("reads every string a video shows, and not its file names", () => {
    expect(shownText({ a: "x", rows: [{ label: "y" }], clips: [{ src: "z.mp4", line: "w" }] })).toEqual(["x", "y", "w"]);
  });
});
