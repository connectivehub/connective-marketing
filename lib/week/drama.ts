// The spec of a drama, and the prompts the clip maker gets from it. skills/produce/drama/spec.md explains the format.
// The beats are written once, here, so the prompt, the checks and the frame review can't disagree.

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { sha256, WeekError } from "./files.ts";

/** Leon, 25 Dec 2026: three clips of 10 seconds used 15% of a week's free allowance. */
export const SHARE_PER_SECOND = 0.5;
export const MAX_SECONDS = 30;
/** Longer than this with nothing new, and a viewer is gone. */
export const MAX_BEAT = 2;
/** About five words in 2.5 seconds. */
export const WORDS_PER_SECOND = 2;

export interface Beat {
  from: number;
  to: number;
  /** One small thing anyone can see. */
  see: string;
}

export interface Clip {
  seconds: number;
  /** What a stranger would say happened, with the sound off. */
  sound_off: string;
  /** What's different at the end, and stays different. */
  changes: string;
  camera: string;
  /** Who is in it, by their name in `people`. */
  people: string[];
  beats: Beat[];
  says?: { who: string; how: string; line: string; from: number; to: number };
  sound: string;
  /** The one thing to get right, if nothing else is. */
  most_important: string;
}

export interface DramaSpec {
  story: { who: string; wants: string; obstacle: string; turn: string; last_picture: string };
  place: string;
  look: string;
  /** By what they are, such as "the shopkeeper". The clip maker doesn't know names. */
  people: Record<string, string>;
  /** What each thing looks like, and which way it reads: "she is calling out", "its screen faces away". */
  things: Record<string, string>;
  avoid: string[];
  /** The hardest clip, counted from 1. It's made and checked before the others. */
  make_first: number;
  clips: Clip[];
}

/** Where drama.json, its clips and their reviews are: the drama's own folder inside the week, or the week's folder. */
function dramaFolder(week: string): string {
  const own = readdirSync(week, { withFileTypes: true }).find((entry) => entry.isDirectory() && existsSync(path.join(week, entry.name, "drama.json")));
  return own ? path.join(week, own.name) : week;
}

export function readDrama(week: string): DramaSpec | undefined {
  const file = path.join(dramaFolder(week), "drama.json");
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as DramaSpec) : undefined;
}

const wordsIn = (text: string): string[] => text.trim().split(/\s+/).filter(Boolean);
const each = (spec: DramaSpec, problems: (clip: Clip) => string[]): string[] =>
  spec.clips.flatMap((clip, index) => problems(clip).map((problem) => `clip ${index + 1}: ${problem}`));

/** Things a viewer can read two ways unless the spec says which. */
const TWO_WAY = /\b(phone|tablet|laptop|computer|screen|call(?:s|ing)?|ring(?:s|ing)?)\b/gi;

export const DRAMA_CHECKS: Record<string, (spec: DramaSpec) => string[]> = {
  drama_story: ({ story, place, clips }) => [
    ...(["who", "wants", "obstacle", "turn", "last_picture"] as const).filter((part) => !story?.[part]?.trim()).map((part) => `the story has no ${part}`),
    ...(place?.trim() ? [] : ["it needs one place"]),
    ...clips.flatMap((clip, index) => (clip.sound_off?.trim() && clip.changes?.trim() ? [] : [`clip ${index + 1} doesn't say what a stranger sees, or what changes`])),
  ],
  drama_beats: (spec) =>
    each(spec, ({ beats, seconds }) => {
      if (!beats?.length) return ["it has no beats"];
      return [
        ...(beats[0]!.from === 0 && beats[0]!.to <= 1 ? [] : ["the first beat has to cover the first second and no more"]),
        ...(beats.at(-1)!.to === seconds ? [] : [`its beats end at ${beats.at(-1)!.to}, not ${seconds}`]),
        ...beats.flatMap((beat, index) => [
          ...(index > 0 && beat.from !== beats[index - 1]!.to ? [`a gap or an overlap at ${beat.from}`] : []),
          ...(beat.to > beat.from ? [] : [`a beat that takes no time at ${beat.from}`]),
          ...(beat.to - beat.from > MAX_BEAT ? [`nothing new from ${beat.from} to ${beat.to}`] : []),
          ...(beat.see?.trim() ? [] : [`nothing to see at ${beat.from}`]),
        ]),
      ];
    }),
  drama_speech: (spec) =>
    each(spec, ({ says, seconds }) => {
      if (says === undefined) return [];
      const count = wordsIn(says.line).length;
      return [
        ...(says.from >= 1 && says.to <= seconds - 1 ? [] : ["the line needs a second before it and after it"]),
        ...(count <= (says.to - says.from) * WORDS_PER_SECOND ? [] : [`${count} words don't fit in ${says.to - says.from} seconds`]),
      ];
    }),
  drama_things: (spec) =>
    each(spec, ({ beats, people, says }) => {
      const described = Object.entries(spec.things).flat().join(" ").toLowerCase();
      const loose = new Set(beats.flatMap(({ see }) => [...see.matchAll(TWO_WAY)].map(([word]) => word.toLowerCase())));
      const missing = [...loose].filter((word) => !described.includes(/^(call|ring)/.test(word) ? "phone" : word));
      return [
        ...missing.map((word) => `"${word}" can be read two ways, so say which under things`),
        ...[...people, ...(says ? [says.who] : [])].filter((name) => !spec.people[name]).map((name) => `nobody called "${name}" is described`),
      ];
    }),
  drama_budget: ({ clips, make_first }) => {
    const seconds = clips.reduce((sum, clip) => sum + clip.seconds, 0);
    return [
      ...(seconds <= MAX_SECONDS ? [] : [`${seconds} seconds, over ${MAX_SECONDS}`]),
      ...clips.flatMap((clip, index) => (clip.seconds >= 4 && clip.seconds <= 15 ? [] : [`clip ${index + 1} is ${clip.seconds} seconds, and 4 to 15 works best`])),
      ...(clips[make_first - 1] ? [] : ["make_first doesn't name a clip"]),
    ];
  },
};

const time = (seconds: number): string => seconds.toFixed(1);
const beatLines = (clip: Clip): string[] => clip.beats.map(({ from, to, see }) => `- ${time(from)} to ${time(to)}: ${see}`);

/** The pictures and nothing else, for someone who hasn't been told the story. */
export const silentReading = (spec: DramaSpec): string =>
  spec.clips.map((clip, index) => [`Clip ${index + 1}`, `Camera: ${clip.camera}`, ...beatLines(clip)].join("\n")).join("\n\n");

/** What the judge reads. It's private, like the rest of the week. */
export const dramaForJudge = (spec: DramaSpec): string =>
  [
    `Story: ${Object.entries(spec.story).map(([part, text]) => `${part.replace("_", " ")}: ${text}`).join(". ")}`,
    `Place: ${spec.place}`,
    ...Object.entries(spec.things).map(([name, text]) => `${name}: ${text}`),
    silentReading(spec),
    ...spec.clips.flatMap((clip, index) => [
      `Clip ${index + 1} changes: ${clip.changes}`,
      ...(clip.says ? [`Clip ${index + 1}, spoken by ${clip.says.who}: ${clip.says.line}`] : []),
    ]),
  ].join("\n");

export function promptFor(spec: DramaSpec, number: number): string {
  const clip = spec.clips[number - 1];
  if (clip === undefined) throw new WeekError([`there is no clip ${number}`]);
  const seen = clip.beats.map(({ see }) => see).join(" ").toLowerCase();
  const things = Object.entries(spec.things).filter(([name]) => seen.includes(name.toLowerCase()));
  const { says } = clip;
  return [
    `One continuous ${clip.seconds}-second shot, vertical 9:16, no cuts.`,
    `PLACE. ${spec.place}`,
    `PEOPLE. ${clip.people.map((name) => `${name[0]!.toUpperCase()}${name.slice(1)}: ${spec.people[name]}`).join(" ")} Their faces, hair and clothes stay the same from the first frame to the last.`,
    ...(things.length > 0 ? [`THINGS. ${things.map(([name, text]) => `The ${name}: ${text}`).join(" ")}`] : []),
    `CAMERA. ${clip.camera}`,
    ["WHAT HAPPENS, SECOND BY SECOND. One small action at a time.", ...beatLines(clip)].join("\n"),
    says ? `SPEECH. From ${time(says.from)} to ${time(says.to)}, ${says.who} says, ${says.how}: "${says.line}" Nobody else speaks.` : "SPEECH. Nobody speaks. Mouths stay closed.",
    `LOOK. ${spec.look}`,
    `SOUND. ${clip.sound} No music.`,
    `AVOID. ${spec.avoid.join(", ")}.`,
    `MOST IMPORTANT. ${clip.most_important}`,
  ].join("\n\n");
}

// After the clips come back.

/** One clip's review. `beats` has a yes or no for each beat, in order. */
export interface Seen {
  clip_sha256: string;
  by: string;
  beats: ("yes" | "no" | "")[];
  /** What a stranger would say happened, from the frames alone. */
  sound_off: string;
  /** Anything in the frames that says the opposite of the story. Empty when nothing does. */
  contradicts: string;
}

const clipFile = (folder: string, number: number): string => path.join(folder, "clips", `${number}.mp4`);
const readSeen = (folder: string): Record<string, Seen> => {
  const file = path.join(folder, "seen.json");
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Record<string, Seen>) : {};
};

/** Makes a sheet of frames for each clip, two a second, and a blank review for any clip that's new. */
export function prepareReview(week: string, spec: DramaSpec): string[] {
  const folder = dramaFolder(week);
  const seen = readSeen(folder);
  mkdirSync(path.join(folder, "frames"), { recursive: true });
  const made = spec.clips.flatMap((clip, index) => {
    const number = index + 1;
    const file = clipFile(folder, number);
    if (!existsSync(file)) return [];
    const sheet = path.join(folder, "frames", `${number}.png`);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", file, "-vf", "fps=2,scale=240:-1,tile=6x5", "-frames:v", "1", sheet]);
    const clip_sha256 = sha256(readFileSync(file));
    if (seen[number]?.clip_sha256 !== clip_sha256) {
      seen[number] = { clip_sha256, by: "", beats: clip.beats.map(() => ""), sound_off: "", contradicts: "" };
    }
    return [sheet];
  });
  writeFileSync(path.join(folder, "seen.json"), `${JSON.stringify(seen, null, 2)}\n`);
  return made;
}

/** Why these clips can't be joined yet. */
export function clipProblems(week: string, spec: DramaSpec): string[] {
  const folder = dramaFolder(week);
  const seen = readSeen(folder);
  return spec.clips.flatMap((clip, index) => {
    const number = index + 1;
    const file = clipFile(folder, number);
    if (!existsSync(file)) return [`clip ${number} isn't there`];
    const review = seen[number];
    if (review === undefined || review.clip_sha256 !== sha256(readFileSync(file)) || !review.by?.trim() || !review.sound_off?.trim()) {
      return [`clip ${number}: nobody has checked its frames against its beats`];
    }
    return [
      ...clip.beats.flatMap(({ from, see }, beat) => (review.beats[beat] === "yes" ? [] : [`clip ${number}: at ${from}, it doesn't show "${see}"`])),
      ...(review.contradicts?.trim() ? [`clip ${number}: ${review.contradicts}`] : []),
    ];
  });
}
