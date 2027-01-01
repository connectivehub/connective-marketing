// Reads the hook tests out of the past posts: which of two openings held people longer.
// skills/produce/infographic-reels/testing.md says how a test is run, and why these numbers.

import type { PastRow } from "./past.ts";

/** Below this many people reached on either side, a pair says nothing. */
export const MIN_REACH = 100;
/** One side has to hold people this much longer than the other to win. */
export const MARGIN = 0.1;
/** Wins, or losses, before a kind of hook is taken up or dropped. */
export const DECIDED = 3;

export interface Side {
  kind: string;
  line: string;
  reach: number | null;
  /** Average seconds watched, over the video's length. */
  held: number | null;
}

export interface Pair {
  test: string;
  channel: string;
  a: Side;
  b: Side;
  winner: "a" | "b" | null;
  /** Why there is no winner. */
  why?: string;
}

export interface Tally {
  kind: string;
  against: string;
  wins: number;
  losses: number;
  verdict: "take up" | "drop" | "keep testing";
}

const number = (value: number | undefined): number | null => (typeof value === "number" && value >= 0 ? value : null);

function side(row: PastRow): Side {
  const results = row.results ?? {};
  const seconds = number(results.seconds);
  const watched = number(results.avg_watch);
  return {
    kind: row.hook!.kind,
    line: row.hook!.line,
    reach: number(results.reach),
    held: seconds && watched !== null ? watched / seconds : null,
  };
}

function judgePair(a: Side, b: Side): Pick<Pair, "winner" | "why"> {
  if (a.reach === null || b.reach === null || a.held === null || b.held === null) return { winner: null, why: "numbers missing" };
  if (Math.min(a.reach, b.reach) < MIN_REACH) return { winner: null, why: `under ${MIN_REACH} reached on one side` };
  const [high, low] = a.held >= b.held ? [a.held, b.held] : [b.held, a.held];
  if (high === 0 || (high - low) / high < MARGIN) return { winner: null, why: "too close to call" };
  return { winner: a.held > b.held ? "a" : "b" };
}

/** Every test with both sides posted, and how each challenging kind has done. */
export function hookResults(past: readonly PastRow[]): { pairs: Pair[]; tallies: Tally[] } {
  const tests = new Map<string, PastRow[]>();
  for (const row of past) {
    if (row.hook === undefined || row.state === "rejected") continue;
    tests.set(row.hook.test, [...(tests.get(row.hook.test) ?? []), row]);
  }
  const pairs = [...tests].flatMap(([test, rows]): Pair[] => {
    const one = rows.find((row) => row.hook!.variant === "a");
    const two = rows.find((row) => row.hook!.variant === "b");
    if (one === undefined || two === undefined) return [];
    const a = side(one);
    const b = side(two);
    return [{ test, channel: one.channel, a, b, ...judgePair(a, b) }];
  });

  const tallies = new Map<string, Tally>();
  for (const { a, b, winner } of pairs) {
    const key = `${b.kind}\n${a.kind}`;
    const tally = tallies.get(key) ?? { kind: b.kind, against: a.kind, wins: 0, losses: 0, verdict: "keep testing" as const };
    if (winner === "b") tally.wins += 1;
    if (winner === "a") tally.losses += 1;
    tally.verdict = tally.wins >= DECIDED && tally.wins > tally.losses ? "take up" : tally.losses >= DECIDED && tally.losses > tally.wins ? "drop" : "keep testing";
    tallies.set(key, tally);
  }
  return { pairs, tallies: [...tallies.values()] };
}

const percent = (value: number | null): string => (value === null ? "?" : `${Math.round(value * 100)}%`);
const shown = (name: string, { kind, line, reach, held }: Side): string => `  ${name}  ${kind}: "${line}"  reached ${reach ?? "?"}, held ${percent(held)}`;

export function showHooks({ pairs, tallies }: ReturnType<typeof hookResults>): string {
  if (pairs.length === 0) return "No hook test has both sides posted yet.";
  return [
    ...pairs.flatMap((pair) => [
      `${pair.test} on ${pair.channel}: ${pair.winner === null ? `no winner, ${pair.why}` : `${pair.winner} won`}`,
      shown("a", pair.a),
      shown("b", pair.b),
    ]),
    "",
    ...tallies.map(({ kind, against, wins, losses, verdict }) => `${kind} against ${against}: ${wins} won, ${losses} lost. ${verdict}`),
  ].join("\n");
}
