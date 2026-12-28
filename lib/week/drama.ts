// A drama's story, the brief that goes to the clip maker, and the review of the film that comes back.
// skills/produce/drama/SKILL.md explains the method. The clip maker writes the scenes, so nothing here fixes a shot.

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { sha256, WeekError } from "./files.ts";

/** Leon, 25 Dec 2026: 30 seconds used 15% of a week's free allowance. */
export const SHARE_PER_SECOND = 0.5;
export const FILM_SECONDS = { min: 30, max: 60 };
export const BRIEF_WORDS = { min: 60, max: 260 };
export const SCENES = { min: 5, max: 9 };
export const MAX_SCENE = 12;
export const LINE_WORDS = 20;
export const FILM_WORDS = 60;
/** The help is one small part of somebody's life. */
export const HELP_SHARE = 0.2;

export interface Scene {
  seconds: number;
  /** What anyone would see. */
  see: string;
  /** Words on screen, spoken or not. */
  words?: string;
  /** The one scene where the AI does its job. */
  help?: boolean;
}

export interface DramaSpec {
  story: { who: string; loves: string; cost: string; help: string; last_picture: string };
  /** The length asked for. */
  seconds: number;
  /** Sent to the clip maker exactly as it is. */
  brief: string;
  /** Copied from the story the clip maker sent back, before anything is filmed. Empty until then. */
  scenes: Scene[];
}

/** Where drama.json, its clips and their review are: the drama's own folder inside the week, or the week's folder. */
function dramaFolder(week: string): string {
  const own = readdirSync(week, { withFileTypes: true }).find((entry) => entry.isDirectory() && existsSync(path.join(week, entry.name, "drama.json")));
  return own ? path.join(week, own.name) : week;
}

export function readDrama(week: string): DramaSpec | undefined {
  const file = path.join(dramaFolder(week), "drama.json");
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as DramaSpec) : undefined;
}

const wordsIn = (text: string): number => text.trim().split(/\s+/).filter(Boolean).length;
const total = (scenes: Scene[]): number => scenes.reduce((sum, { seconds }) => sum + seconds, 0);

/** Seconds, timecodes and camera terms. In a brief, they take the story away from whoever is telling it. */
const SHOT_LIST = /\b\d+(?:\.\d+)?\s*(?:to|-|–)\s*\d+(?:\.\d+)?\s*(?:s|secs?|seconds)\b|\b\d{1,2}:\d\d\b|\b(?:close-?ups?|wide shot|medium shot|zooms?|dolly|eye[- ]level)\b/i;

export const DRAMA_CHECKS: Record<string, (spec: DramaSpec) => string[]> = {
  drama_story: ({ story }) =>
    (["who", "loves", "cost", "help", "last_picture"] as const).filter((part) => !story?.[part]?.trim()).map((part) => `the story has no ${part}`),
  drama_brief: ({ brief = "" }) => {
    const count = wordsIn(brief);
    const shot = brief.match(SHOT_LIST)?.[0];
    return [
      ...(count >= BRIEF_WORDS.min && count <= BRIEF_WORDS.max ? [] : [`the brief is ${count} words, and it needs ${BRIEF_WORDS.min} to ${BRIEF_WORDS.max}`]),
      ...(shot ? [`the brief directs shots ("${shot}"), so leave those to the clip maker`] : []),
      ...(/before (?:you |anything is )?(?:film|mak|generat)/i.test(brief) ? [] : ["the brief doesn't ask for the story in words before anything is filmed"]),
    ];
  },
  drama_scenes: ({ scenes = [], seconds }) => {
    if (scenes.length === 0) return [];
    const helped = scenes.flatMap(({ help }, index) => (help ? [index] : []));
    const at = helped[0] ?? 0;
    const words = scenes.reduce((sum, scene) => sum + wordsIn(scene.words ?? ""), 0);
    return [
      ...(scenes.length >= SCENES.min && scenes.length <= SCENES.max ? [] : [`${scenes.length} scenes, and it needs ${SCENES.min} to ${SCENES.max}`]),
      ...scenes.flatMap((scene, index) => [
        ...(scene.see?.trim() ? [] : [`nothing to see in scene ${index + 1}`]),
        ...(scene.seconds > 0 && scene.seconds <= MAX_SCENE ? [] : [`scene ${index + 1} is ${scene.seconds} seconds, over ${MAX_SCENE}`]),
        ...(wordsIn(scene.words ?? "") <= LINE_WORDS ? [] : [`scene ${index + 1} has more than ${LINE_WORDS} words on screen`]),
      ]),
      ...(words <= FILM_WORDS ? [] : [`${words} words on screen, over ${FILM_WORDS}`]),
      ...(helped.length === 1 ? [] : [`the help is in ${helped.length} scenes, and it belongs in one`]),
      ...(helped.length === 1 && at < 2 ? ["the help comes before we know what the work costs them"] : []),
      ...(helped.length === 1 && scenes[at]!.seconds > seconds * HELP_SHARE ? ["the help takes more than a fifth of the film"] : []),
      ...(helped.length === 1 && total(scenes.slice(at + 1)) <= scenes[at]!.seconds ? ["what they got back has to last longer than the help"] : []),
    ];
  },
  drama_budget: ({ seconds, scenes = [] }) => [
    ...(seconds >= FILM_SECONDS.min && seconds <= FILM_SECONDS.max ? [] : [`${seconds} seconds, and a film is ${FILM_SECONDS.min} to ${FILM_SECONDS.max}`]),
    ...(total(scenes) <= seconds + 5 ? [] : [`its scenes come to ${total(scenes)} seconds, and ${seconds} was asked for`]),
  ],
};

/** What a viewer sees and reads, for somebody who hasn't been told the story. */
export const silentReading = (spec: DramaSpec): string => {
  if (spec.scenes.length === 0) throw new WeekError(["there are no scenes yet: copy them from the story the clip maker sent back"]);
  return spec.scenes.map(({ see, words }, index) => `${index + 1}. ${see}${words ? `\n   On screen: ${words}` : ""}`).join("\n");
};

/** What the judge reads. It's private, like the rest of the week. */
export const dramaForJudge = (spec: DramaSpec): string =>
  [
    `Story: ${Object.entries(spec.story).map(([part, text]) => `${part.replace("_", " ")}: ${text}`).join(". ")}`,
    `Brief: ${spec.brief}`,
    spec.scenes.length > 0 ? `Scenes:\n${silentReading(spec)}` : "Scenes: none yet, so answer from the brief.",
  ].join("\n");

// After the film comes back.

/** One review of the whole film, by somebody who hasn't read the story or the brief. */
export interface Seen {
  /** Each file that was looked at, and its hash. */
  files: Record<string, string>;
  by: string;
  who: string;
  loves: string;
  cost: string;
  changed: string;
  felt: string;
  /** Set beside `story` afterwards: is it the same story? */
  same_story: "yes" | "no" | "";
  /** Pictures and words that disagree with each other. Empty when none do. */
  contradicts: string;
  /** Watched next to the best film we have: is it as good? */
  as_good: "yes" | "no" | "";
}

const clipFiles = (folder: string): string[] => {
  const clips = path.join(folder, "clips");
  return existsSync(clips) ? readdirSync(clips).filter((name) => name.endsWith(".mp4")).sort() : [];
};
const hashes = (folder: string): Record<string, string> =>
  Object.fromEntries(clipFiles(folder).map((name) => [name, sha256(readFileSync(path.join(folder, "clips", name)))]));
const readSeen = (folder: string): Seen | undefined => {
  const file = path.join(folder, "seen.json");
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Seen) : undefined;
};
const sameFiles = (seen: Seen | undefined, now: Record<string, string>): boolean => JSON.stringify(seen?.files) === JSON.stringify(now);

/** Makes a sheet of frames for each file, one a second, and a blank review when the film is new. */
export function prepareReview(week: string): string[] {
  const folder = dramaFolder(week);
  const names = clipFiles(folder);
  if (names.length === 0) throw new WeekError(["there is no film in clips/ yet"]);
  mkdirSync(path.join(folder, "frames"), { recursive: true });
  const sheets = names.map((name) => {
    const sheet = path.join(folder, "frames", `${path.basename(name, ".mp4")}.png`);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", path.join(folder, "clips", name), "-vf", "fps=1,scale=240:-1,tile=8x8", "-frames:v", "1", sheet]);
    return sheet;
  });
  const files = hashes(folder);
  if (!sameFiles(readSeen(folder), files)) {
    const blank: Seen = { files, by: "", who: "", loves: "", cost: "", changed: "", felt: "", same_story: "", contradicts: "", as_good: "" };
    writeFileSync(path.join(folder, "seen.json"), `${JSON.stringify(blank, null, 2)}\n`);
  }
  return sheets;
}

/** Why this film can't be finished yet. */
export function filmProblems(week: string, spec: DramaSpec): string[] {
  const folder = dramaFolder(week);
  const files = hashes(folder);
  if (Object.keys(files).length === 0) return ["there is no film in clips/ yet"];
  if (spec.scenes.length === 0) return ["its scenes were never written down, so nobody checked the story before it was filmed"];
  const seen = readSeen(folder);
  const answers = ["by", "who", "loves", "cost", "changed", "felt", "same_story", "as_good"] as const;
  if (seen === undefined || !sameFiles(seen, files) || answers.some((answer) => !seen[answer]?.trim())) {
    return ["nobody has reviewed this film without reading the story first"];
  }
  return [
    ...(seen.same_story === "yes" ? [] : [`a stranger saw another story: ${seen.who} ${seen.changed}`]),
    ...(seen.contradicts.trim() ? [`the pictures and the words disagree: ${seen.contradicts}`] : []),
    ...(seen.as_good === "yes" ? [] : ["it isn't as good as the best film we have"]),
  ];
}
