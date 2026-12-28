// Can an infographic Reel hold somebody who is scrolling? These are the questions a script can answer from its storyboard.
// skills/produce/infographic-reels explains the format, and check.md there has the questions only a reader can answer.

export interface ReelBeat {
  /** Seconds. A new beat starts when something new appears, is said, or changes. */
  from: number;
  to: number;
  /** What the voice says, word for word. */
  say?: string;
  /** Words drawn on screen, without the captions and the source line. */
  words?: string[];
  /** What somebody sees, as if the sound were off. */
  see: string;
  /** A name for how the frame is laid out. Two beats share one when title, picture and caption sit in the same places. */
  layout: string;
  /** The picture itself keeps moving for the whole beat: it fills, falls, prints, pans. */
  moving?: boolean;
}

export interface Storyboard {
  id: string;
  /** Leave out for a video by somebody else. Then the rules on our own paperwork don't run. */
  ours?: boolean;
  /** For somebody else's video: the last second that was really watched. Rules about the rest answer "not seen". */
  seen_to?: number;
  seconds: number;
  /** The talking point, before any hook. */
  point?: { who: string; moment: string; thinks: string; turns_out: string; thing: string; send_to: string };
  /** What the report's page opens with: its headline, or its first figure. The Reel must open on something else. */
  report_says?: string;
  hook: {
    line: string;
    family?: string;
    /** What the viewer wants to know by second 3, as they would ask it. */
    question: string;
    rivals?: { line: string; family: string; why_not: string }[];
  };
  /** The second from which the viewer has the answer. null when it hadn't come by seen_to. */
  answer_from: number | null;
  /** The proper term, if there is one. */
  term?: string;
  sound: { voice?: string; effects?: string; music?: string };
  /** For somebody else's video: nobody could listen to it. */
  unheard?: boolean;
  beats: ReelBeat[];
  /** What the last picture shows, and how it answers the first. */
  last_picture?: string;
  figures?: { text: string; source: string; url: string; checked_on: string }[];
  /** Some numbers are invented. A beat then says "example" on screen. */
  made_up?: boolean;
}

export const LIMITS = {
  /** Instagram counts a skip in the first three seconds. */
  opening: 3,
  hookWords: 18,
  /** The answer can't arrive before this share of the video. */
  answerShare: 0.4,
  layouts: 3,
  /** The most of the video that one layout may fill. */
  layoutShare: 0.5,
  still: 3,
  moving: 5,
  wordsPerBeat: 12,
  /** Spoken words a second. Faster than this, captions can't be read. */
  speech: 3.2,
  endCard: 1,
  shortest: 15,
  longest: 60,
  rivals: 4,
  families: 3,
} as const;

export type Answer = "pass" | "fail" | "not seen" | "warn";
export interface Result {
  rule: string;
  answer: Answer;
  why: string[];
}

const wordsIn = (text: string): string[] => text.trim().split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word));
const holds = (text: string, part: string): boolean => text.toLowerCase().includes(part.toLowerCase());
const beatText = (beat: ReelBeat): string => [beat.say ?? "", ...(beat.words ?? [])].join(" ");
const DEFINES = /\b(means|is when|is the term for|is defined as|refers to)\b|^[A-Z][\w-]+( [\w-]+){0,2}: /;
const isEndCard = (beat: ReelBeat): boolean => /\b(end ?card|logo)\b/i.test(beat.layout);

const partly = ({ seen_to, seconds }: Storyboard): boolean => seen_to !== undefined && seen_to < seconds;

interface Rule {
  asks: string;
  /** True when the part that was watched can't answer it. */
  unseen?: (board: Storyboard) => boolean;
  /** Our own paperwork. Skipped for somebody else's video. */
  ours?: boolean;
  warn?: boolean;
  problems: (board: Storyboard) => string[];
}

export const RULES: Record<string, Rule> = {
  beats: {
    asks: "Does every second have something to see, with no gap?",
    problems: ({ beats, seconds, seen_to }) => [
      ...(beats[0]?.from === 0 ? [] : ["the first beat has to start at 0"]),
      ...beats.flatMap((beat, index) => [
        ...(beat.to > beat.from ? [] : [`the beat at ${beat.from} takes no time`]),
        ...(index > 0 && beat.from !== beats[index - 1]!.to ? [`a gap or an overlap at ${beat.from}`] : []),
        ...(beat.see?.trim() ? [] : [`nothing to see at ${beat.from}`]),
      ]),
      ...(beats.at(-1)?.to === (seen_to ?? seconds) ? [] : [`the beats end at ${beats.at(-1)?.to}, not ${seen_to ?? seconds}`]),
    ],
  },
  opening: {
    asks: "By second 3, has something new happened at least once after the first picture?",
    problems: ({ beats }) => {
      const early = beats.filter(({ from }) => from < LIMITS.opening);
      return early.length >= 2 ? [] : [`one picture for the whole of the first ${LIMITS.opening} seconds`];
    },
  },
  hook_line: {
    asks: `Is there one line of ${LIMITS.hookWords} words or fewer, seen or heard in the first two seconds?`,
    problems: ({ hook, beats }) => {
      const count = wordsIn(hook.line).length;
      const early = beats.filter(({ from }) => from < 2).map(beatText).join(" ");
      return [
        ...(count >= 1 && count <= LIMITS.hookWords ? [] : [`the line is ${count} words`]),
        ...(wordsIn(hook.line).every((word) => holds(early, word)) ? [] : ["the line isn't on screen or spoken before second 2"]),
      ];
    },
  },
  open_question: {
    asks: "Does the viewer have to stay for the answer?",
    unseen: (board) => partly(board) && board.answer_from === null,
    problems: ({ hook, answer_from, seconds }) => [
      ...(hook.question?.trim() ? [] : ["it doesn't say what the viewer wants to know"]),
      ...(answer_from === null ? ["it never says when the answer comes"] : []),
      ...(answer_from === null || answer_from >= seconds * LIMITS.answerShare
        ? []
        : [`the answer is there at second ${answer_from}, and the video runs ${seconds}. Hold it until second ${Math.ceil(seconds * LIMITS.answerShare)}`]),
    ],
  },
  term_late: {
    asks: "Does the picture come before any term or definition?",
    problems: ({ beats, term }) =>
      beats
        .filter(({ from }) => from < LIMITS.opening)
        .flatMap((beat) => [
          ...(term && holds(beatText(beat), term) ? [`"${term}" is there at second ${beat.from}`] : []),
          ...([beat.say ?? "", ...(beat.words ?? [])].some((text) => DEFINES.test(text)) ? [`a definition at second ${beat.from}`] : []),
        ]),
  },
  layouts: {
    asks: "Does the frame itself change, and not only what's written in it?",
    unseen: partly,
    problems: ({ beats, seconds }) => {
      const time = new Map<string, number>();
      for (const { layout, from, to } of beats) time.set(layout, (time.get(layout) ?? 0) + to - from);
      const [name, most] = [...time].sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
      return [
        ...(time.size >= LIMITS.layouts ? [] : [`${time.size} layouts, and it needs ${LIMITS.layouts}`]),
        ...(most <= seconds * LIMITS.layoutShare ? [] : [`"${name}" fills ${Math.round((most / seconds) * 100)}% of the video`]),
      ];
    },
  },
  pace: {
    asks: `Does something new happen every ${LIMITS.still} seconds, or every ${LIMITS.moving} while the picture keeps moving?`,
    problems: ({ beats }) =>
      beats
        .filter(({ from, to, moving }) => to - from > (moving ? LIMITS.moving : LIMITS.still))
        .map(({ from, to }) => `nothing new from ${from} to ${to}`),
  },
  sound: {
    asks: "Is there a voice, or sound made for the picture?",
    unseen: ({ unheard }) => unheard === true,
    problems: ({ sound }) => (sound.voice?.trim() || sound.effects?.trim() ? [] : ["it's silent"]),
  },
  speech: {
    asks: "Can every spoken line be said, and read, in its time?",
    problems: ({ beats }) =>
      beats
        .filter(({ say, from, to }) => say !== undefined && wordsIn(say).length > (to - from) * LIMITS.speech)
        .map(({ say, from, to }) => `${wordsIn(say!).length} words in ${+(to - from).toFixed(1)} seconds at ${from}`),
  },
  few_words: {
    asks: `Are there ${LIMITS.wordsPerBeat} words or fewer on screen at once, besides captions and the source?`,
    problems: ({ beats }) =>
      beats
        .map(({ from, words }) => ({ from, count: wordsIn((words ?? []).join(" ")).length }))
        .filter(({ count }) => count > LIMITS.wordsPerBeat)
        .map(({ from, count }) => `${count} words at second ${from}`),
  },
  ending: {
    asks: "Does it end on the picture that answers the first one, and not on a logo card?",
    unseen: partly,
    problems: ({ beats, last_picture }) => {
      const card = beats.filter(isEndCard).reduce((sum, { from, to }) => sum + to - from, 0);
      return [
        ...(last_picture?.trim() ? [] : ["it doesn't say what the last picture answers"]),
        ...(card <= LIMITS.endCard ? [] : [`${+card.toFixed(1)} seconds of end card`]),
      ];
    },
  },
  length: {
    asks: `Is it between ${LIMITS.shortest} and ${LIMITS.longest} seconds?`,
    warn: true,
    problems: ({ seconds }) => (seconds >= LIMITS.shortest && seconds <= LIMITS.longest ? [] : [`${seconds} seconds`]),
  },
  own_opening: {
    asks: "Does it open on something the report's page doesn't open with?",
    ours: true,
    problems: ({ report_says, hook }) => {
      if (!report_says?.trim()) return ["report_says is empty, so nobody can compare them"];
      const figures = report_says.match(/\d[\d,.]*/g)?.map((figure) => figure.replace(/[.,]$/, "")) ?? [];
      const hookFigures = hook.line.match(/\d[\d,.]*/g)?.map((figure) => figure.replace(/[.,]$/, "")) ?? [];
      return hookFigures.filter((figure) => figures.includes(figure)).map((figure) => `the hook gives away ${figure}, the page's own first figure`);
    },
  },
  point: {
    asks: "Is the talking point about one person, one moment and one thing you could photograph?",
    ours: true,
    problems: ({ point }) =>
      (["who", "moment", "thinks", "turns_out", "thing", "send_to"] as const).filter((part) => !point?.[part]?.trim()).map((part) => `no ${part}`),
  },
  rivals: {
    asks: `Did the hook beat at least ${LIMITS.rivals} others, of ${LIMITS.families} kinds?`,
    ours: true,
    problems: ({ hook }) => {
      const rivals = hook.rivals ?? [];
      const families = new Set([hook.family, ...rivals.map(({ family }) => family)].filter(Boolean));
      return [
        ...(rivals.length >= LIMITS.rivals ? [] : [`${rivals.length} rivals`]),
        ...(families.size >= LIMITS.families ? [] : [`${families.size} kinds of hook`]),
        ...rivals.filter(({ why_not }) => !why_not?.trim()).map(({ line }) => `no reason against "${line}"`),
      ];
    },
  },
  figures: {
    asks: "Does every real figure have a source and a date, and is every made-up one called an example on screen?",
    ours: true,
    problems: ({ figures, made_up, beats }) => [
      ...(figures ?? [])
        .filter(({ source, url, checked_on }) => !source?.trim() || !/^https:\/\//.test(url ?? "") || !/^\d{4}-\d\d-\d\d$/.test(checked_on ?? ""))
        .map(({ text }) => `"${text}" needs a source, its link and the day it was opened`),
      ...(made_up && !beats.some(({ words }) => holds((words ?? []).join(" "), "example")) ? ['made-up numbers, and no "example" on screen'] : []),
      ...(!made_up && !figures?.length ? ["no figures listed. If it has none, it isn't an infographic"] : []),
    ],
  },
};

export function checkReel(board: Storyboard): Result[] {
  return Object.entries(RULES)
    .filter(([, rule]) => !rule.ours || board.ours)
    .map(([rule, { problems, unseen, warn }]) => {
      if (unseen?.(board)) return { rule, answer: "not seen", why: [] };
      const why = problems(board);
      return { rule, answer: why.length === 0 ? "pass" : warn ? "warn" : "fail", why };
    });
}

export const passes = (results: Result[]): boolean => results.every(({ answer }) => answer !== "fail");
