// Everything already said, so a new week never repeats it. One private file, one row for each
// post, only ever added to. A later row with the same id replaces the earlier one.
//
// The match is on words, not meaning: the writer puts each post's point in one plain sentence,
// and reads the recent points before writing (`week -- past`). That catches a rewording. An
// agent reading the list catches the rest.

import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { textSimilarity } from "../history/normalise.ts";
import { readText } from "./files.ts";
import type { Approval, Channel, HookVariant, Piece, Week } from "./types.ts";

export interface PastRow {
  id: string;
  channel: Channel | string;
  /** YYYY-MM-DD it went out, or was turned down. */
  date: string;
  /** What it says, in one plain sentence. */
  point: string;
  state: "posted" | "approved" | "rejected";
  angle?: string;
  purpose?: string;
  heat?: "mild" | "hot";
  /** The one case, story or comparison it leans on. Used once, ever. */
  example?: string;
  text?: string;
  link?: string;
  results?: Record<string, number>;
  hook?: HookVariant;
  /** Why Leon turned it down, in his words. */
  reason?: string;
}

export const REST_DAYS = 90;
const SAME_POINT = 0.5;
const SAME_TEXT = 0.6;
const DAY_MS = 86_400_000;

export function readPast(file: string): PastRow[] {
  if (!existsSync(file)) return [];
  const rows = new Map<string, PastRow>();
  readFileSync(file, "utf8").split("\n").forEach((line, index) => {
    if (line.trim() === "") return;
    try {
      const row = JSON.parse(line) as PastRow;
      rows.set(row.id, { ...rows.get(row.id), ...row });
    } catch {
      throw new Error(`past.jsonl line ${index + 1} can't be read`);
    }
  });
  return [...rows.values()];
}

export function appendPast(file: string, rows: PastRow[]): void {
  if (rows.length > 0) appendFileSync(file, `${rows.map((row) => JSON.stringify(row)).join("\n")}\n`);
}

const same = (left: string | undefined, right: string | undefined, cutoff: number): boolean =>
  left !== undefined && right !== undefined && textSimilarity(left, right) >= cutoff;

const alike = (piece: Piece, text: string, row: PastRow): boolean =>
  same(piece.point, row.point, SAME_POINT) || same(text, row.text, SAME_TEXT);

/** The same point rests on its channel, unless it comes back with a new example. */
export function pointProblems(piece: Piece, text: string, past: readonly PastRow[], today: string): string[] {
  if (piece.example !== undefined) return [];
  return past.flatMap((row) => {
    const age = Math.max(0, (Date.parse(today) - Date.parse(row.date)) / DAY_MS);
    const repeats = row.state !== "rejected" && row.channel === piece.channel && age <= REST_DAYS && alike(piece, text, row);
    return repeats ? [`it makes the same point as ${row.id}, ${age} days ago, with no new example`] : [];
  });
}

export const exampleProblems = (piece: Piece, past: readonly PastRow[]): string[] =>
  past.filter((row) => row.state !== "rejected" && same(piece.example, row.example, SAME_TEXT)).map((row) => `its example was already used (${row.id})`);

export const rejectedProblems = (piece: Piece, text: string, past: readonly PastRow[]): string[] =>
  past.filter((row) => row.state === "rejected" && alike(piece, text, row)).map((row) => `Leon turned this down before (${row.id})`);

/** What the writer reads before writing a week. */
export function pastBrief(past: readonly PastRow[], today: string): string {
  const cutoff = Date.parse(today) - REST_DAYS * DAY_MS;
  const line = (row: PastRow): string => `- ${row.date} ${row.channel}: ${row.point}`;
  const recent = past.filter((row) => row.state !== "rejected" && Date.parse(row.date) >= cutoff);
  const examples = past.flatMap((row) => (row.state !== "rejected" && row.example ? [`- ${row.example}`] : []));
  const rejected = past.filter((row) => row.state === "rejected");
  return [
    `Said in the last ${REST_DAYS} days`, ...recent.map(line), "",
    "Examples already used", ...examples, "",
    "Turned down by Leon", ...rejected.map((row) => `${line(row)}${row.reason ? ` (${row.reason})` : ""}`),
  ].join("\n");
}

/** The rows a go adds: what he approved, and what he dropped. */
export function rowsFromGo(folder: string, week: Week, approval: Approval, dates: Record<string, string>): PastRow[] {
  return week.pieces.map((piece): PastRow => {
    const dropped = approval.dropped.includes(piece.id);
    const reason = approval.reasons?.[piece.id];
    return {
      id: `${week.id}/${piece.id}`,
      channel: piece.channel,
      date: dropped ? approval.at.slice(0, 10) : dates[piece.id]!,
      point: piece.point,
      state: dropped ? "rejected" : "approved",
      purpose: piece.purpose,
      heat: piece.hot === undefined ? "mild" : "hot",
      ...(piece.example === undefined ? {} : { example: piece.example }),
      ...(piece.hook === undefined ? {} : { hook: piece.hook }),
      text: readText(folder, piece.text),
      ...(dropped && reason ? { reason } : {}),
    };
  });
}
