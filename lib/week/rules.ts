// The checklist every post has to pass. Each rule is a row in rules/*.json, here or in the
// private folder. A rule is code or a question for a judge. rules/README.md explains the format.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { CHANNELS, type Channel, type Piece } from "./types.ts";

export const GATES = ["complete", "safe", "true", "voice", "edge", "interest", "fresh", "locked"] as const;
export type Gate = (typeof GATES)[number];

export interface Rule {
  id: string;
  gate: Gate;
  kind: "code" | "judge";
  applies?: { channel?: Channel[]; purpose?: string[]; heat?: ("mild" | "hot")[] };
  /** Yes means it passes. */
  question: string;
  pass?: string[];
  fail?: string[];
  source: string;
  date: string;
  forbid?: string[];
  require?: string[];
  max_words_per_sentence?: number;
  max_sentences_per_paragraph?: number;
  max_paragraphs?: number;
  max_chars?: number;
}

export interface Case {
  text: string;
  channel: Channel;
  purpose?: string;
  heat?: "mild" | "hot";
  expect: "pass" | "fail";
  /** The rule a failing case has to fail on. */
  rule?: string;
}

const LIMITS = ["max_words_per_sentence", "max_sentences_per_paragraph", "max_paragraphs", "max_chars"] as const;
export const hasPattern = (rule: Rule): boolean =>
  rule.forbid !== undefined || rule.require !== undefined || LIMITS.some((limit) => rule[limit] !== undefined);

function readRows<T>(folder: string): { file: string; row: T }[] {
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .filter((file) => file.endsWith(".json"))
    .sort()
    .flatMap((file) => {
      const full = path.join(folder, file);
      const rows = JSON.parse(readFileSync(full, "utf8")) as T[];
      if (!Array.isArray(rows)) throw new Error(`${full} has to be a list`);
      return rows.map((row) => ({ file: full, row }));
    });
}

/** Reads every rule, and refuses the lot if one is broken. A rule that can't run can't protect. */
export function loadRules(folders: string[], functions: ReadonlySet<string>): Rule[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  const rules = folders.flatMap((folder) => readRows<Rule>(folder)).map(({ file, row }) => {
    const bad = (why: string) => problems.push(`${path.basename(file)}: ${row.id ?? "a rule with no id"} ${why}`);
    if (!GATES.includes(row.gate) || !row.id?.startsWith(`${row.gate}.`)) bad("needs a gate, and an id that starts with it");
    if (seen.has(row.id)) bad("is there twice");
    seen.add(row.id);
    if (!row.question?.trim() || !row.source?.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(row.date ?? "")) bad("needs a question, a source and a date");
    if (row.kind !== "code" && row.kind !== "judge") bad("has to be code or judge");
    if (row.kind === "code" && !hasPattern(row) && !functions.has(row.id)) bad("has no pattern and no function");
    if (row.kind === "judge" && hasPattern(row)) bad("is for a judge, so it can't have a pattern");
    for (const pattern of [...(row.forbid ?? []), ...(row.require ?? [])]) {
      try {
        new RegExp(pattern, "iu");
      } catch {
        bad(`has a pattern that can't be read: ${pattern}`);
      }
    }
    return row;
  });
  for (const id of functions) if (!seen.has(id)) problems.push(`${id} has a function and no row in rules/`);
  if (problems.length > 0) throw new Error(problems.join("\n"));
  return rules.sort((a, b) => GATES.indexOf(a.gate) - GATES.indexOf(b.gate));
}

export const loadCases = (folders: string[]): Case[] =>
  folders.flatMap((folder) => readRows<Case>(path.join(folder, "cases")).map(({ row }) => row)).map((row) => {
    if (!CHANNELS.includes(row.channel) || (row.expect === "fail" && !row.rule)) throw new Error(`a case can't be read: ${row.text}`);
    return row;
  });

export function ruleApplies(rule: Rule, piece: Pick<Piece, "channel" | "purpose" | "hot">): boolean {
  const { channel, purpose, heat } = rule.applies ?? {};
  return (
    (channel === undefined || channel.includes(piece.channel)) &&
    (purpose === undefined || purpose.includes(piece.purpose)) &&
    (heat === undefined || heat.includes(piece.hot === undefined ? "mild" : "hot"))
  );
}

/** Runs a rule's patterns and limits. Says what broke it, quoting the text. */
export function patternProblems(rule: Rule, text: string): string[] {
  const problems: string[] = [];
  for (const pattern of rule.forbid ?? []) {
    const match = new RegExp(pattern, "iu").exec(text);
    if (match) problems.push(`it has "${match[0].trim()}"`);
  }
  for (const pattern of rule.require ?? []) {
    if (!new RegExp(pattern, "iu").test(text)) problems.push(`nothing in it matches ${pattern}`);
  }
  const paragraphs = text.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
  const sentences = (part: string): string[] => part.split(/(?<=[.!?])\s+|\n/).filter((line) => line.trim());
  const over = (limit: number | undefined, count: number, what: string): void => {
    if (limit !== undefined && count > limit) problems.push(`${count} ${what}, over ${limit}`);
  };
  over(rule.max_chars, [...text].length, "characters");
  over(rule.max_paragraphs, paragraphs.length, "paragraphs");
  over(rule.max_sentences_per_paragraph, Math.max(0, ...paragraphs.map((part) => sentences(part).length)), "sentences in a paragraph");
  over(rule.max_words_per_sentence, Math.max(0, ...paragraphs.flatMap(sentences).map((line) => line.trim().split(/\s+/).length)), "words in a sentence");
  return problems;
}
