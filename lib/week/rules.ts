// The checklist every post has to pass. Each rule is a row in skills/craft/gates/*.json, or in
// the private folder's gates/. A rule is code or a question for a judge. The README there
// explains the format.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { containsName, readings, stripInvisible, tokenize } from "../guardrails/text.ts";

export const GATES = ["complete", "safe", "true", "voice", "edge", "company", "fresh"] as const;
export type Gate = (typeof GATES)[number];

export interface Applies {
  place: string[];
  purpose: string[];
  heat: string[];
  /** Only posts with this kind of video. */
  video?: string[];
}

export type Check =
  | { type: "absent"; pattern: string; flags?: string }
  | { type: "max_count"; pattern: string; max: number; flags?: string }
  | { type: "starts_lower"; max_words: number }
  | { type: "short_run"; max_words: number; max_run: number }
  | { type: "max_words" | "max_sentence_words" | "max_paragraph_sentences"; max: number }
  | { type: "wordlist"; file: string }
  | { type: "guardrail"; name: string }
  | { type: "field_in"; field: string; values: string[] }
  | { type: "field_present"; field: string }
  | { type: "field_max_sentences"; field: string; max: number }
  | { type: "batch_max"; field: string; value: string; max: number }
  | { type: "not_a_seed"; file: string; states: string[] }
  | { type: "function"; name: string };

export interface Rule {
  id: string;
  gate: Gate;
  kind: "code" | "judge";
  level: "block" | "warn";
  applies: Applies;
  /** Yes means it passes. */
  question: string;
  check?: Check;
  pass_example?: string;
  fail_example?: string;
  source: string;
  date: string;
}

/** A line Leon gave a verdict on. `pass` means nothing may block it. */
export interface Case {
  id: string;
  place: string;
  purpose: string | null;
  heat: "mild" | "hot";
  text: string;
  expect: "pass" | "warn" | "block";
  rule: string | null;
}

const PATTERN_TYPES = ["absent", "max_count"];
const TYPES = [
  ...PATTERN_TYPES, "starts_lower", "short_run", "max_words", "max_sentence_words", "max_paragraph_sentences", "wordlist",
  "guardrail", "field_in", "field_present", "field_max_sentences", "batch_max", "not_a_seed", "function",
];

const isFile = (folder: string, name: string): boolean => existsSync(path.join(folder, name));

/** Reads every rule, and refuses the lot if one is broken. A rule that can't run can't protect. */
export function loadRules(folders: string[], functions: ReadonlySet<string>): Rule[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  const used = new Set<string>();
  const rules = folders.filter(existsSync).flatMap((folder) =>
    readdirSync(folder).filter((file) => file.endsWith(".json")).sort().flatMap((file) => {
      const rows = JSON.parse(readFileSync(path.join(folder, file), "utf8")) as Rule[];
      for (const row of rows) {
        const bad = (why: string) => problems.push(`${file}: ${row.id ?? "a rule with no id"} ${why}`);
        if (!row.id || seen.has(row.id)) bad("needs an id of its own");
        seen.add(row.id);
        if (!GATES.includes(row.gate)) bad(`has no gate called "${row.gate}"`);
        if (row.level !== "block" && row.level !== "warn") bad("has to block or warn");
        if (!row.question?.trim() || !row.source?.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(row.date ?? "")) bad("needs a question, a source and a date");
        for (const part of ["place", "purpose", "heat"] as const) if (!row.applies?.[part]?.length) bad(`doesn't say which ${part}`);
        if (row.kind === "judge" ? row.check !== undefined : !TYPES.includes(row.check?.type ?? "")) bad("needs a check we know if it's code, and none if it's for a judge");
        const check = row.check;
        if (check?.type === "function") {
          used.add(check.name);
          if (!functions.has(check.name)) bad(`has no function called "${check.name}"`);
        }
        // A list is named from the folder its rule sits in, so the same rules work wherever the private folder is.
        if (check?.type === "wordlist" || check?.type === "not_a_seed") check.file = path.resolve(folder, check.file);
        if ((check?.type === "wordlist" || check?.type === "not_a_seed") && !existsSync(check.file)) bad("has a list that isn't there");
        if (check?.type === "absent" || check?.type === "max_count") {
          try {
            new RegExp(check.pattern, check.flags ?? "");
          } catch {
            bad("has a pattern that can't be read");
          }
        }
      }
      return rows;
    }),
  );
  for (const name of functions) if (!used.has(name)) problems.push(`${name} is a function that no rule uses`);
  if (problems.length > 0) throw new Error(problems.join("\n"));
  return rules.sort((a, b) => GATES.indexOf(a.gate) - GATES.indexOf(b.gate));
}

export const loadCases = (folders: string[]): Case[] =>
  folders.filter((folder) => isFile(folder, "cases.jsonl")).flatMap((folder) =>
    readFileSync(path.join(folder, "cases.jsonl"), "utf8").split("\n").filter((line) => line.trim()).map((line) => {
      const row = JSON.parse(line) as Case;
      if (!["pass", "warn", "block"].includes(row.expect) || !row.text || (row.expect !== "pass" && !row.rule)) throw new Error(`case ${row.id} can't be read`);
      return row;
    }),
  );

const matches = (allowed: string[], value: string | null): boolean => allowed.includes("any") || (value !== null && allowed.includes(value));

export const ruleApplies = ({ applies }: Rule, place: string, purpose: string | null, heat: string, video?: string): boolean =>
  matches(applies.place, place) && matches(applies.purpose, purpose) && matches(applies.heat, heat) &&
  (applies.video === undefined || (video !== undefined && applies.video.includes(video)));

const wordsIn = (text: string): string[] => text.trim().split(/\s+/).filter(Boolean);
const paragraphsIn = (text: string): string[] => text.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
const sentencesIn = (text: string): string[] => text.split(/(?<=[.!?])\s+|\n+/).map((line) => line.trim()).filter(Boolean);
const field = (fields: Record<string, unknown>, name: string): unknown =>
  name.split(".").reduce<unknown>((value, key) => (value as Record<string, unknown> | undefined)?.[key], fields);

/** What a check looks at. `fields` is the post's row, and `batch` is every row in the week. */
export interface Subject {
  text: string;
  fields: Record<string, unknown>;
  batch: Record<string, unknown>[];
}

/** Runs a check that needs only the text and the fields. Says what broke it, quoting the text. */
export function checkProblems(check: Exclude<Check, { type: "guardrail" | "function" }>, { text, fields, batch }: Subject): string[] {
  const over = (count: number, max: number, what: string): string[] => (count > max ? [`${count} ${what}, over ${max}`] : []);
  switch (check.type) {
    case "absent": {
      for (const reading of readings(text)) {
        const match = new RegExp(check.pattern, check.flags ?? "").exec(reading);
        if (match) return [`it has "${match[0].trim()}"`];
      }
      return [];
    }
    case "max_count": {
      const flags = check.flags ?? "";
      return over([...stripInvisible(text).matchAll(new RegExp(check.pattern, flags.includes("g") ? flags : `${flags}g`))].length, check.max, `of "${check.pattern}"`);
    }
    case "starts_lower":
      return wordsIn(text).length <= check.max_words && /^\p{Lu}/u.test(text) && !/^I\b/.test(text) ? [`a short one that starts with "${wordsIn(text)[0]}"`] : [];
    case "short_run": {
      let run = 0;
      let longest = 0;
      for (const sentence of sentencesIn(text)) longest = Math.max(longest, (run = wordsIn(sentence).length <= check.max_words ? run + 1 : 0));
      return over(longest, check.max_run, "short sentences in a row");
    }
    case "max_words":
      return over(wordsIn(text).length, check.max, "words");
    case "max_sentence_words":
      return over(Math.max(0, ...sentencesIn(text).map((line) => wordsIn(line).length)), check.max, "words in a sentence");
    case "max_paragraph_sentences":
      return over(Math.max(0, ...paragraphsIn(text).map((part) => sentencesIn(part).length)), check.max, "sentences in a paragraph");
    case "wordlist": {
      const names = readFileSync(check.file, "utf8").split("\n").map((line) => line.trim()).filter((line) => line && !line.startsWith("#"));
      const tokens = tokenize(text);
      return names.filter((name) => containsName(tokens, name)).map((name) => `it has "${name}"`);
    }
    case "not_a_seed": {
      const plain = (line: string): string => stripInvisible(line).toLowerCase().replace(/[^a-z0-9$]+/g, " ").trim();
      const seeds = readFileSync(check.file, "utf8").split("\n").filter((line) => line.trim()).map((line) => JSON.parse(line) as { text: string; state: string });
      return seeds.some((seed) => check.states.includes(seed.state) && plain(seed.text) === plain(text)) ? ["it's one saved line and nothing else"] : [];
    }
    case "field_in":
      return check.values.includes(String(field(fields, check.field))) ? [] : [`${check.field} is "${String(field(fields, check.field))}"`];
    case "field_present":
      return String(field(fields, check.field) ?? "").trim() ? [] : [`${check.field} is empty`];
    case "field_max_sentences":
      return over(sentencesIn(String(field(fields, check.field) ?? "")).length, check.max, `sentences in ${check.field}`);
    case "batch_max": {
      const same = batch.filter((row) => field(row, check.field) === check.value);
      return same.length > check.max && same.indexOf(fields) >= check.max ? [`${same.length} posts with ${check.field} "${check.value}", over ${check.max}`] : [];
    }
  }
}
