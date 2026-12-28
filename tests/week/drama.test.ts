// A drama's brief has to hand over the story, and a film has to be seen by a stranger before Leon sees it.

import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DRAMA_CHECKS, filmProblems, readDrama, silentReading, type DramaSpec } from "../../lib/week/drama.ts";
import { sha256 } from "../../lib/week/files.ts";
import { dramaExample } from "./helpers.ts";

const failing = (change: (spec: DramaSpec) => void): string => {
  const spec = dramaExample();
  change(spec);
  return Object.values(DRAMA_CHECKS).flatMap((check) => check(spec)).join("\n");
};

describe("a drama's folder", () => {
  it("is found inside the week, with its film beside it", () => {
    const week = mkdtempSync(path.join(tmpdir(), "week-"));
    const own = path.join(week, "two-stools");
    mkdirSync(path.join(own, "clips"), { recursive: true });
    mkdirSync(path.join(week, "another-post"));
    writeFileSync(path.join(own, "drama.json"), JSON.stringify(dramaExample()));
    expect(readDrama(week)?.story).toEqual(dramaExample().story);
    expect(filmProblems(week, dramaExample())).toEqual(["there is no film in clips/ yet"]);
    writeFileSync(path.join(own, "clips/film.mp4"), "a film");
    expect(filmProblems(week, dramaExample()).join()).toContain("nobody has reviewed");
  });
});

describe("a drama's story and brief", () => {
  it("passes the example, before its scenes are written and after", () => {
    expect(failing(() => {})).toBe("");
    expect(failing((spec) => (spec.scenes = []))).toBe("");
  });

  // The faults of our first two scripts, on another story.
  it.each<[string, (spec: DramaSpec) => void, string]>([
    ["a story with nobody to love", ({ story }) => (story.loves = " "), "the story has no loves"],
    ["a brief timed to the second", (spec) => (spec.brief += " 1.0 to 2.5 seconds: he looks down."), 'directs shots ("1.0 to 2.5 seconds")'],
    ["a brief that places the camera", (spec) => (spec.brief += " Start on a close-up."), "directs shots"],
    ["a brief that says too little", (spec) => (spec.brief = "A sad film about a cobbler, before you film send the story."), "the brief is 12 words"],
    ["a brief that films straight away", (spec) => (spec.brief = spec.brief.replace("Before you film anything, send", "Send")), "before anything is filmed"],
    ["one 10-second moment", (spec) => (spec.seconds = 10), "10 seconds, and a film is 30 to 60"],
    ["too few scenes", ({ scenes }) => scenes.splice(1, 2), "4 scenes"],
    ["help before we know the cost", ({ scenes }) => scenes.unshift(scenes.splice(4, 1)[0]!), "the help comes before"],
    ["help that runs through the film", ({ scenes }) => (scenes[3]!.help = true), "the help is in 2 scenes"],
    ["help that takes over", ({ scenes }) => (scenes[4]!.seconds = 12), "more than a fifth"],
    ["an ending cut short", ({ scenes }) => (scenes[5]!.seconds = 5), "longer than the help"],
    ["a film to read", ({ scenes }) => scenes.forEach((scene) => (scene.words = "eleven words on every one of the scenes in this film")), "words on screen, over 60"],
  ])("stops %s", (_, change, why) => expect(failing(change)).toContain(why));

  it("gives a stranger the scenes and nothing else", () => {
    const { story, scenes, brief } = dramaExample();
    const silent = silentReading(dramaExample());
    expect(silent).toContain(scenes[0]!.see);
    expect(silent).toContain(scenes[2]!.words);
    for (const told of [...Object.values(story), brief]) expect(silent).not.toContain(told);
    expect(() => silentReading({ ...dramaExample(), scenes: [] })).toThrow("no scenes yet");
  });
});

describe("a film that came back", () => {
  it("can't be finished until a stranger has told its story back", () => {
    const folder = mkdtempSync(path.join(tmpdir(), "drama-"));
    mkdirSync(path.join(folder, "clips"));
    writeFileSync(path.join(folder, "clips/film.mp4"), "a film");
    const review = (change: object = {}, spec = dramaExample()): string => {
      const files = { "film.mp4": sha256("a film") };
      const seen = { files, by: "someone", who: "an old cobbler", loves: "his wife", cost: "their evenings", changed: "he closes early", felt: "I should ring my dad", same_story: "yes", contradicts: "", as_good: "yes", ...change };
      writeFileSync(path.join(folder, "seen.json"), JSON.stringify(seen));
      return filmProblems(folder, spec).join();
    };
    expect(review()).toBe("");
    expect(review({ cost: "" })).toContain("nobody has reviewed");
    expect(review({ files: { "film.mp4": sha256("another take") } })).toContain("nobody has reviewed");
    expect(review({ same_story: "no" })).toContain("another story");
    expect(review({ contradicts: "the words say night, and it's noon" })).toContain("it's noon");
    expect(review({ as_good: "no" })).toContain("best film we have");
    expect(review({}, { ...dramaExample(), scenes: [] })).toContain("never written down");
  });
});
