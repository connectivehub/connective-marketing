// A drama has to tell its story without sound, and a clip has to show what was asked for.

import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { clipProblems, DRAMA_CHECKS, promptFor, readDrama, silentReading, type DramaSpec } from "../../lib/week/drama.ts";
import { sha256 } from "../../lib/week/files.ts";
import { dramaExample } from "./helpers.ts";

const failing = (change: (spec: DramaSpec) => void): string => {
  const spec = dramaExample();
  change(spec);
  return Object.values(DRAMA_CHECKS).flatMap((check) => check(spec)).join("\n");
};

describe("a drama's folder", () => {
  it("is found inside the week, with its clips beside it", () => {
    const week = mkdtempSync(path.join(tmpdir(), "week-"));
    const own = path.join(week, "who-picks-up");
    mkdirSync(path.join(own, "clips"), { recursive: true });
    mkdirSync(path.join(week, "another-post"));
    writeFileSync(path.join(own, "drama.json"), JSON.stringify(dramaExample()));
    expect(readDrama(week)?.story).toEqual(dramaExample().story);
    expect(clipProblems(week, dramaExample())).toContain("clip 1 isn't there");
    writeFileSync(path.join(own, "clips/1.mp4"), "a clip");
    expect(clipProblems(week, dramaExample())).not.toContain("clip 1 isn't there");
  });
});

describe("a drama's spec", () => {
  it("passes the example", () => expect(failing(() => {})).toBe(""));

  // The faults of the first three clips Muse made for us, on another story.
  it.each<[string, (spec: DramaSpec) => void, string]>([
    ["a clip where nothing happens after the middle", ({ clips }) => (clips[0]!.beats = [...clips[0]!.beats.slice(0, 5), { from: 7, to: 10, see: "He looks worried." }]), "nothing new from 7 to 10"],
    ["a slow opening", ({ clips }) => (clips[0]!.beats[0]!.to = 1.5), "the first second"],
    ["a gap", ({ clips }) => clips[0]!.beats.splice(2, 1), "a gap or an overlap at 4"],
    ["a phone that reads two ways", ({ clips }) => (clips[0]!.beats[1]!.see = "A phone still rings."), '"phone" can be read two ways'],
    ["a story with nothing in the way", ({ story }) => (story.obstacle = " "), "the story has no obstacle"],
    ["a clip that changes nothing", ({ clips }) => (clips[0]!.changes = ""), "what changes"],
    ["a line that doesn't fit", ({ clips }) => (clips[0]!.says = { who: "the tailor", how: "dry", line: "It was here the whole time and nobody told me", from: 7, to: 9 }), "10 words don't fit"],
    ["somebody nobody described", ({ clips }) => clips[0]!.people.push("the son"), 'nobody called "the son"'],
    ["too much of the allowance", ({ clips }) => clips.push(...Array<(typeof clips)[number]>(3).fill(clips[0]!)), "40 seconds, over 30"],
  ])("stops %s", (_, change, why) => expect(failing(change)).toContain(why));

  it("gives a stranger the pictures and nothing else", () => {
    const { story, clips } = dramaExample();
    const silent = silentReading(dramaExample());
    expect(silent).toContain(clips[0]!.beats[0]!.see);
    for (const told of [...Object.values(story), clips[0]!.sound_off, clips[0]!.changes]) expect(silent).not.toContain(told);
  });

  it("puts every beat and only the things it uses in the prompt", () => {
    const spec = dramaExample();
    spec.things.umbrella = "green";
    const prompt = promptFor(spec, 1);
    for (const { see } of spec.clips[0]!.beats) expect(prompt).toContain(see);
    expect(prompt).toContain("The tape measure: bright yellow");
    expect(prompt).not.toContain("umbrella");
    expect(() => promptFor(spec, 2)).toThrow("no clip 2");
  });
});

describe("a clip that came back", () => {
  it("can't be joined until somebody has seen every beat in it", () => {
    const folder = mkdtempSync(path.join(tmpdir(), "drama-"));
    const spec = dramaExample();
    expect(clipProblems(folder, spec)).toEqual(["clip 1 isn't there"]);
    mkdirSync(path.join(folder, "clips"));
    writeFileSync(path.join(folder, "clips/1.mp4"), "a clip");
    expect(clipProblems(folder, spec).join()).toContain("nobody has checked");
    const review = (change: object = {}): string => {
      const seen = { clip_sha256: sha256("a clip"), by: "someone", beats: spec.clips[0]!.beats.map(() => "yes"), sound_off: "He finds his tape.", contradicts: "", ...change };
      writeFileSync(path.join(folder, "seen.json"), JSON.stringify({ 1: seen }));
      return clipProblems(folder, spec).join();
    };
    expect(review()).toBe("");
    expect(review({ beats: spec.clips[0]!.beats.map((_, index) => (index === 6 ? "no" : "yes")) })).toContain("it doesn't show \"He takes hold");
    expect(review({ contradicts: "the tape is in his hand from the start" })).toContain("in his hand from the start");
    expect(review({ clip_sha256: sha256("another take") })).toContain("nobody has checked");
  });
});
