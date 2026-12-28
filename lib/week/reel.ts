// A week's post whose video is drawn from a storyboard: the Reel check, and every word the video says or shows.
import { checkReel, type Storyboard } from "../reels/check.ts";
import { inside, readText } from "./files.ts";
import type { Piece, Week } from "./types.ts";

export const readStoryboard = (folder: string, file: string): Storyboard =>
  JSON.parse(readText(folder, file)) as Storyboard;

/** For the gates: the hook line, what's drawn and what the voice says. */
export function reelWords(folder: string, piece: Piece): string[] {
  if (piece.video?.storyboard === undefined) return [];
  const { hook, beats } = readStoryboard(folder, piece.video.storyboard);
  return [hook.line, ...beats.flatMap(({ say, words }) => [...(words ?? []), ...(say ? [say] : [])])];
}

export function reelProblems(folder: string, week: Week): string[] {
  return week.pieces.flatMap(({ id, video }) =>
    video?.storyboard === undefined
      ? []
      : checkReel(readStoryboard(folder, video.storyboard))
          .filter(({ answer }) => answer === "fail")
          .map(({ rule, why }) => `${id}: ${rule}. ${why.join(". ")}`),
  );
}
