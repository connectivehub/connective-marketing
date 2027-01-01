// Reads a week's folder and freezes it. Pure file reading and hashing, no network.

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { CHANNELS, DAYS, type Approval, type Batch, type FrozenPiece, type Release, type Sent, type Week } from "./types.ts";

export class WeekError extends Error {
  constructor(readonly problems: string[]) {
    super(problems.join("\n"));
    this.name = "WeekError";
  }
}

export const sha256 = (data: string | Buffer): string => createHash("sha256").update(data).digest("hex");

function readJson<T>(file: string): T {
  try {
    return JSON.parse(readFileSync(file, "utf8")) as T;
  } catch (error) {
    throw new WeekError([`${path.basename(file)} can't be read: ${(error as Error).message}`]);
  }
}

/** Keeps every path in week.json inside the week's own folder. */
export function inside(folder: string, relative: string): string {
  const root = path.resolve(folder);
  const full = path.resolve(root, relative);
  if (!full.startsWith(root + path.sep)) throw new WeekError([`${relative} is outside the week's folder`]);
  return full;
}

/** A hook test only reads cleanly when both sides go out in one week, alike in all but the opening. */
function hookProblems(folder: string, week: Week): string[] {
  const tests = new Map<string, Week["pieces"]>();
  for (const piece of week.pieces) {
    if (piece.hook === undefined) continue;
    const { test, variant, kind, line } = piece.hook;
    if (!test || !kind?.trim() || !line?.trim() || (variant !== "a" && variant !== "b")) {
      return [`${piece.id}: a hook needs a test, a variant "a" or "b", a kind and its line`];
    }
    tests.set(test, [...(tests.get(test) ?? []), piece]);
  }
  return [...tests].flatMap(([test, sides]) => {
    const problem = (why: string): string[] => [`hook test ${test}: ${why}`];
    const [one, two] = sides;
    if (sides.length !== 2 || one!.hook!.variant === two!.hook!.variant) return problem('it needs one "a" and one "b" in the same week');
    if (one!.channel !== two!.channel) return problem("both sides go on the same channel");
    if (one!.time !== two!.time) return problem("both sides go out at the same time of day");
    if (one!.hook!.line.trim() === two!.hook!.line.trim()) return problem("the two first lines are the same");
    // Sending skips a post whose words Buffer already holds.
    if (readText(folder, one!.text) === readText(folder, two!.text)) return problem("the two captions are the same, so one would be taken for a copy");
    return [];
  });
}

export function readWeek(folder: string): Week {
  const week = readJson<Week>(path.join(folder, "week.json"));
  const problems: string[] = [];
  if (!week.id) problems.push("week.json has no id");
  if (!week.source) problems.push("week.json has no source");
  if (!Array.isArray(week.pieces) || week.pieces.length === 0) {
    throw new WeekError([...problems, "week.json has no pieces"]);
  }
  const seen = new Set<string>();
  for (const piece of week.pieces) {
    const name = piece.id || "a piece with no id";
    if (!piece.id || seen.has(piece.id)) problems.push(`${name}: every piece needs its own id`);
    seen.add(piece.id);
    if (!CHANNELS.includes(piece.channel)) problems.push(`${name}: unknown channel "${piece.channel}"`);
    if (!DAYS.includes(piece.day)) problems.push(`${name}: unknown day "${piece.day}"`);
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(piece.time ?? "")) problems.push(`${name}: time must be HH:MM`);
    if (!piece.purpose) problems.push(`${name}: no purpose`);
    if (!piece.point?.trim()) problems.push(`${name}: no point, in one plain sentence`);
    if (!piece.text || !existsSync(inside(folder, piece.text))) problems.push(`${name}: no text file`);
  }
  if (problems.length === 0) problems.push(...hookProblems(folder, week));
  if (problems.length > 0) throw new WeekError(problems);
  return week;
}

export function readText(folder: string, relative: string): string {
  return readFileSync(inside(folder, relative), "utf8").replace(/\r\n/g, "\n").trim();
}

/** Takes the fingerprint of the exact words, videos, channels and times. */
export function freeze(folder: string, week: Week): Batch {
  const missing: string[] = [];
  const pieces = week.pieces.map((piece): FrozenPiece => {
    const frozen: FrozenPiece = {
      id: piece.id,
      channel: piece.channel,
      day: piece.day,
      time: piece.time,
      ai_label: piece.ai_label === true,
      sensitive: piece.sensitive === true,
      hot: piece.hot !== undefined,
      text_sha256: sha256(readText(folder, piece.text)),
    };
    if (piece.video === undefined) return frozen;
    const file = inside(folder, piece.video.file);
    if (!existsSync(file)) {
      missing.push(`${piece.id}: ${piece.video.file} hasn't been built`);
      return frozen;
    }
    return { ...frozen, file: piece.video.file, file_sha256: sha256(readFileSync(file)) };
  });
  if (missing.length > 0) throw new WeekError(missing);
  return { week: week.id, pieces, fingerprint: sha256(JSON.stringify([week.id, pieces])) };
}

export function readBatch(folder: string): Batch | undefined {
  const file = path.join(folder, "batch.json");
  return existsSync(file) ? readJson<Batch>(file) : undefined;
}

export function readApproval(folder: string): Approval | undefined {
  const file = path.join(folder, "approval.json");
  return existsSync(file) ? readJson<Approval>(file) : undefined;
}

export function readRelease(folder: string): Release {
  return readJson<Release>(path.join(folder, "release.json"));
}

export function readSent(folder: string): Sent[] {
  const file = path.join(folder, "sent.json");
  return existsSync(file) ? readJson<Sent[]>(file) : [];
}
