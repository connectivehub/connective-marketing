// Intent: the port of instagram-agent-skill's beats.py (scripts/ig-tools/NOTICE): a timed beat
// sheet for a Reel script that flags a hook past 3 seconds, a beat past 4, and says whether the
// end loops to the start. Every expected time is worked by hand at 2.5 words a second.

import { describe, expect, it } from "vitest";
import { beatSheet, showBeats } from "../../lib/ig-tools/beats.ts";

/** The worked example in skills/produce/infographic-reels/SKILL.md, one line a beat. */
const SCRIPT = [
  "This meeting has a meter.",
  "Sam only had to hear one slide.",
  "But the slide is last, so Sam sits for an hour. So do four others who came to listen.",
  "Turns out the free meeting costs twenty thousand a year.",
  "So now the listeners get the notes, and four chairs leave.",
  "The meter's still running, at half the speed.",
].join("\n");

describe("beat sheet", () => {
  it("times each line, and breaks a long one where its sentences end", () => {
    const sheet = beatSheet(SCRIPT)!;

    expect(sheet.beats.map(({ start, seconds, label, text }) => [start, seconds, label, text])).toEqual([
      [0, 2, "HOOK", "This meeting has a meter."],
      [2, 2.8, "", "Sam only had to hear one slide."],
      [4.8, 4.4, "", "But the slide is last, so Sam sits for an hour."],
      [9.2, 3.2, "MID", "So do four others who came to listen."],
      [12.4, 4, "", "Turns out the free meeting costs twenty thousand a year."],
      [16.4, 4.4, "", "So now the listeners get the notes, and four chairs leave."],
      [20.8, 3.2, "END", "The meter's still running, at half the speed."],
    ]);
    expect(sheet).toMatchObject({ words: 60, seconds: 24, wpm: 150 });
  });

  it("flags a beat past 4 seconds, and leaves one of exactly 4 alone", () => {
    const sheet = beatSheet(SCRIPT)!;

    expect(sheet.beats.map(({ flags }) => flags)).toEqual([[], [], ["4.4s on one beat"], [], [], ["4.4s on one beat"], []]);
    expect(sheet.notes).toContain("Past 4s: beat 3, 6. Split the line, or change what's on screen while it's said.");
  });

  it("says what has nothing to check, and that the last line comes back to the first", () => {
    // "This", "But" and "Turns" only open a sentence, so they aren't names. "Sam" in beat 3 is one.
    const { notes } = beatSheet(SCRIPT)!;

    expect(notes).toContain("Beat 1 has no number and no name in it. Give the viewer something they can check.");
    expect(notes).toContain("Beats 4-6 have nothing concrete in them. Put a number, a name or a price in one of them.");
    expect(notes).toContain('Loop: the last beat repeats "meter" from beat 1.');
  });

  it("flags a hook that runs past 3 seconds, with the words that would fit", () => {
    const sheet = beatSheet("Most owners price a quote long before they really know what the job involves.")!;

    expect(sheet.beats[0]!.flags).toContain("hook runs 5.6s, past the 3s mark");
    expect(sheet.notes).toContain("Beat 1 takes 5.6s to say. Cut it to 7 words or fewer.");
  });

  it("says when nothing ties the end to the start", () => {
    const { notes } = beatSheet("This meeting has a meter.\nEveryone else gets the one slide.")!;

    expect(notes).toContain("No loop: the last beat shares no word with beat 1. Echo one.");
  });

  it("counts a price with a comma as one word", () => {
    expect(beatSheet("The quote was S$18,000.")).toMatchObject({ words: 4, seconds: 1.6 });
  });

  it.each([
    [25, "On target: 24.0s against 25s."],
    [20, "4.0s over the 20s target. Cut about 10 words."],
    [30, "6.0s under the 30s target. Add up to 15 words, or keep it short."],
  ])("measures the script against a %is target", (target, note) => {
    expect(beatSheet(SCRIPT, { target })!.notes).toContain(note);
  });

  it("finds no beats in a script with no words", () => {
    expect(beatSheet("\n  \n...\n")).toBeUndefined();
  });

  it("prints when each line starts, with its flag under it", () => {
    const printed = showBeats(beatSheet(SCRIPT)!);

    expect(printed).toContain("BEAT SHEET · 60 words · ~24.0s at 150 wpm");
    expect(printed).toMatch(/0:04\.8 {3}4\.4s {11}But the slide is last, so Sam sits for an hour\.\n +\^ 4\.4s on one beat/);
  });
});
