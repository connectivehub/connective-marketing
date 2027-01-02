// The motion rules, as a check. A piece writes its moves down in motion.json before it's built, and this counts them.
// The rules and the two paces are explained in skills/produce/infographic-reels/media/animation/motion-rules.md.

/** One thing that happens, and the word that sets it off. */
export interface Act {
  word: number;
  /** What moves, by name. */
  parts: string[];
  /** A name for the kind of move, if it's one a viewer would notice: "drop", "flip", "draw". Small reactions have none. */
  kind?: string;
}

export interface MotionScene {
  name: string;
  seconds: number;
  words: string[];
  acts: Act[];
  /** One part acts, another answers, and something readable comes of it. */
  keys: [acts: string, answers: string, result: string][];
  /** Made with real depth, not drawn to look like it. */
  solid?: boolean;
}

export interface Score {
  pace: keyof typeof PACES;
  scenes: MotionScene[];
}

export const PACES = {
  /** The numbers as they came. For people who scroll fast and watch twice. */
  quick: { keyEvery: 0.75, kindEvery: 0.6, wordEvery: 0.33, hold: 0.4 },
  /** For an owner who watches once, at arm's length. The moves keep their speed, and the rests grow. */
  steady: { keyEvery: 1.3, kindEvery: 0.85, wordEvery: 0.42, hold: 0.7 },
} as const;

/** The same at both paces. */
export const LEAST = { keys: 3, kinds: 4, actsOnAWord: 2, actsOnAverage: 2.5, parts: 12, solidShare: 0.5 } as const;

/** When each word lands, in seconds from the start of its scene, if there's no voice to time it to. */
export const wordStarts = (count: number, pace: Score["pace"], from = 0.06): number[] => Array.from({ length: count }, (_, i) => +(from + i * PACES[pace].wordEvery).toFixed(3));

/** How long a scene needs to be for its words to land and then rest. */
export const sceneSeconds = (count: number, pace: Score["pace"]): number => +(0.06 + count * PACES[pace].wordEvery + PACES[pace].hold).toFixed(2);

export interface Finding {
  scene: string;
  rule: "keys" | "kinds" | "repeats" | "words" | "average" | "parts" | "time" | "solid";
  ok: boolean;
  found: string;
  wants: string;
}

/** Most of a thing that fits at one every so many seconds. A third of one short is let go, because nobody can see it. */
const due = (seconds: number, every: number, least: number): number => Math.max(least, Math.ceil(seconds / every - 1 / 3));

export function checkMotion({ pace, scenes }: Score): Finding[] {
  const rules = PACES[pace];
  const out: Finding[] = [];
  for (const scene of scenes) {
    const say = (rule: Finding["rule"], ok: boolean, found: string | number, wants: string) => out.push({ scene: scene.name, rule, ok, found: String(found), wants });
    const kinds = scene.acts.flatMap(({ kind }) => kind ?? []);
    const twice = [...new Set(kinds.filter((kind, i) => kinds.indexOf(kind) !== i))];
    const perWord = scene.words.map((_, word) => scene.acts.filter((act) => act.word === word).length);
    const quiet = scene.words.filter((_, word) => perWord[word]! < LEAST.actsOnAWord);
    const average = scene.acts.length / Math.max(1, scene.words.length);
    const parts = new Set(scene.acts.flatMap((act) => act.parts)).size;
    const keys = due(scene.seconds, rules.keyEvery, LEAST.keys);
    const moves = due(scene.seconds, rules.kindEvery, LEAST.kinds);
    say("keys", scene.keys.length >= keys, scene.keys.length, `${keys} or more in ${scene.seconds} s`);
    say("kinds", new Set(kinds).size >= moves, new Set(kinds).size, `${moves} or more in ${scene.seconds} s`);
    say("repeats", twice.length === 0, twice.join(", ") || "none", "no kind of move twice in a scene");
    say("words", quiet.length === 0, quiet.join(", ") || "none", `no word with fewer than ${LEAST.actsOnAWord} things happening`);
    say("average", average >= LEAST.actsOnAverage, average.toFixed(1), `${LEAST.actsOnAverage} or more a word`);
    say("parts", parts >= LEAST.parts, parts, `${LEAST.parts} or more`);
    say("time", scene.seconds >= sceneSeconds(scene.words.length, pace) - 0.05, `${scene.seconds} s`, `${sceneSeconds(scene.words.length, pace)} s or more, so the last word rests`);
  }
  const total = scenes.reduce((sum, { seconds }) => sum + seconds, 0);
  const solid = scenes.filter((scene) => scene.solid).reduce((sum, { seconds }) => sum + seconds, 0) / Math.max(total, 0.01);
  out.push({ scene: "all", rule: "solid", ok: solid >= LEAST.solidShare, found: `${Math.round(solid * 100)}%`, wants: `${LEAST.solidShare * 100}% or more of the video in real 3D` });
  return out;
}
