// Ranks Reels somebody collected by how far each beat its own account. Raw views aren't
// evidence: 400,000 is a quiet day for a big account and a find for a small one. Ported from
// skills/ig-viral/swipe.py in instagram-agent-skill (MIT): see scripts/ig-tools/NOTICE.

import { stripInvisible } from "../guardrails/text.ts";

export interface Reel {
  account: string;
  views: number;
  /** The account's usual recent views, which is the better of the two baselines. */
  median: number | null;
  followers: number | null;
  /** The Reel's first line, in their words. */
  hook: string;
  /** Where to watch it. */
  link?: string;
}

export interface Ranked extends Reel {
  /** What the views were divided by. */
  against: "median" | "followers" | null;
  /** Views over that baseline. Null when the row has neither. */
  outlier: number | null;
  words: number;
}

export interface SwipeFile {
  reels: Ranked[];
  accounts: number;
  /** Median hook length in the top and bottom third by multiple. */
  topWords: number;
  bottomWords: number;
}

/** "412,000", "48k" and "1.2M" as the apps show them. Anything else is refused, not guessed. */
function count(cell: string): number | null {
  const match = /^(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*([kmb])?$/i.exec(cell.trim());
  if (!match) return null;
  const [, digits, suffix] = match;
  // Without a suffix a point can only be a slip, such as "1.200" for twelve hundred.
  if (!suffix && digits!.includes(".")) return null;
  const scale = { k: 1e3, m: 1e6, b: 1e9 }[suffix?.toLowerCase() as "k" | "m" | "b"] ?? 1;
  return Math.round(Number(digits!.replaceAll(",", "")) * scale);
}

const DEFAULT_COLUMNS = ["account", "followers", "views", "hook"];

/**
 * A tab-separated file, one Reel a row. A first row naming at least `views` and `hook` sets
 * the columns. Lines that start with # are notes.
 */
export function readReels(tsv: string): { reels: Reel[]; skipped: string[] } {
  const lines = stripInvisible(tsv.replace(/^\uFEFF/, ""))
    .split(/\r?\n/)
    .map((line, index) => ({ line, number: index + 1 }))
    .filter(({ line }) => line.trim() && !line.trimStart().startsWith("#"));
  const head = (lines[0]?.line ?? "").split("\t").map((cell) => cell.trim().toLowerCase());
  const named = head.includes("views") && head.includes("hook");
  const columns = named ? head : DEFAULT_COLUMNS;

  const reels: Reel[] = [];
  const skipped: string[] = [];
  for (const { line, number } of lines.slice(named ? 1 : 0)) {
    const cells = line.split("\t");
    const row = Object.fromEntries(columns.map((column, index) => [column, (cells[index] ?? "").trim()]));
    const views = count(row.views ?? "");
    const unread = ["median", "followers"].find((column) => row[column] && count(row[column]) === null);
    if (!views) skipped.push(`line ${number}: views is "${row.views ?? ""}"`);
    else if (!row.hook) skipped.push(`line ${number}: no hook`);
    else if (unread) skipped.push(`line ${number}: ${unread} is "${row[unread]}"`);
    else reels.push({ account: row.account ?? "", views, median: count(row.median ?? ""), followers: count(row.followers ?? ""), hook: row.hook, ...(row.link ? { link: row.link } : {}) });
  }
  return { reels, skipped };
}

function middle(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const half = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[half]! : (sorted[half - 1]! + sorted[half]!) / 2;
}

// A multiple of followers and a multiple of the median don't compare, so they aren't mixed.
const ORDER = { median: 0, followers: 1, none: 2 } as const;

/**
 * Only the posts that beat their own account's usual views by `times` or more. A multiple of
 * followers doesn't count: it isn't what that account usually gets.
 */
export function outliers(reels: readonly Reel[], times: number): Reel[] {
  return reels.filter((reel) => reel.median !== null && reel.median > 0 && reel.views / reel.median >= times);
}

export function rankReels(reels: readonly Reel[]): SwipeFile {
  const ranked = reels
    .map((reel): Ranked => {
      const against = reel.median ? "median" : reel.followers ? "followers" : null;
      const outlier = against ? Math.round((reel.views / reel[against]!) * 100) / 100 : null;
      return { ...reel, against, outlier, words: reel.hook.split(/\s+/).filter(Boolean).length };
    })
    .sort((a, b) => ORDER[a.against ?? "none"] - ORDER[b.against ?? "none"] || (b.outlier ?? 0) - (a.outlier ?? 0));
  const third = Math.max(1, Math.floor(ranked.length / 3));
  return {
    reels: ranked,
    accounts: new Set(ranked.map(({ account }) => account)).size,
    topWords: middle(ranked.slice(0, third).map(({ words }) => words)),
    bottomWords: middle(ranked.slice(-third).map(({ words }) => words)),
  };
}

const multiple = (reel: Ranked): string => (reel.outlier === null ? "?" : `${reel.outlier.toFixed(1)}x`);
const views = (value: number): string => value.toLocaleString("en-US");
const BASELINE = { median: "usual views", followers: "followers", none: "nothing" } as const;

export function showSwipe(file: SwipeFile): string {
  const head = `SWIPE FILE · ${file.reels.length} reels · ${file.accounts} accounts`;
  return [
    head,
    "=".repeat(78),
    ...file.reels.flatMap((reel) => [
      `  ${multiple(reel).padStart(7)}  of ${BASELINE[reel.against ?? "none"].padEnd(12)} ${reel.account.slice(0, 24).padEnd(24)} ${views(reel.views).padStart(11)}`,
      `           "${reel.hook}"`,
    ]),
    "-".repeat(78),
    `  Median hook length: top third ${file.topWords} words, bottom third ${file.bottomWords} words.`,
    ...(file.reels.some(({ against }) => against !== "median")
      ? ["  Rows without a median rank below the rest. Add each account's usual views to compare them."]
      : []),
    "  A batch collected by hand is a lead, not proof. Collect from several accounts before you believe it.",
  ].join("\n");
}

export function swipeMarkdown(file: SwipeFile): string {
  return [
    "# Swipe file",
    "",
    `${file.reels.length} reels across ${file.accounts} accounts, ranked by multiple of the account's usual views.`,
    "",
    ...file.reels.flatMap((reel) => [
      `## ${multiple(reel)}${reel.account ? `  ${reel.account}` : ""}`,
      "",
      `- views: ${views(reel.views)}, against ${reel.against ? `${views(reel[reel.against]!)} ${BASELINE[reel.against]}` : "nothing"}`,
      `- hook (${reel.words} words): "${reel.hook}"`,
      ...(reel.link ? [`- link: ${reel.link}`] : []),
      "",
    ]),
  ].join("\n");
}
