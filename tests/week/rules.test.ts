// The checklist itself: every rule can run, real verdicts come out right, and a judge can't be fooled.

import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { caseProblems, checkWeek, judgeBrief, problemsIn, RULE_FUNCTIONS, warningsIn, type Verdict } from "../../lib/week/check.ts";
import { readWeek, sha256 } from "../../lib/week/files.ts";
import { checkProblems, loadCases, loadRules, type Check, type Rule } from "../../lib/week/rules.ts";
import { makeWeek, options, rules, words } from "./helpers.ts";

describe("the checklist on lines with a known verdict", () => {
  it.each(loadCases(["skills/craft/gates"]))("$expect: $text", (given) => {
    expect(caseProblems(given, rules, options.guardrails)).toEqual([]);
  });

  it("speaks up when a rule misses its line, blocks a good one, or has the wrong level", () => {
    const given = { id: "T", place: "x", purpose: "teach", heat: "mild" as const, text: "fine words", expect: "block" as const, rule: "VOI-001" };
    const run = (change: object) => caseProblems({ ...given, ...change }, rules, options.guardrails).join();
    expect(run({})).toContain("misses a line");
    expect(run({ text: "synergy", expect: "pass", rule: null })).toContain("would block a line Leon didn't turn down");
    expect(run({ expect: "warn" })).toContain("should warn");
  });
});

describe("loading rules", () => {
  const applies = { place: ["any"], purpose: ["any"], heat: ["any"] };
  const base = { id: "A-1", gate: "voice", kind: "code", level: "block", applies, question: "Ok?", source: "s", date: "2026-12-25", check: { type: "absent", pattern: "a" } };
  const load = (rows: object[], functions = new Set<string>()) => {
    const folder = mkdtempSync(path.join(tmpdir(), "rules-"));
    writeFileSync(path.join(folder, "a.json"), JSON.stringify(rows));
    return () => loadRules([folder], functions);
  };

  it("refuses the whole list when one rule can't run", () => {
    expect(load([base])).not.toThrow();
    expect(load([base, base])).toThrow("an id of its own");
    expect(load([{ ...base, check: undefined }])).toThrow("a check we know");
    expect(load([{ ...base, check: { type: "vibes" } }])).toThrow("a check we know");
    expect(load([{ ...base, check: { type: "absent", pattern: "(" } }])).toThrow("can't be read");
    expect(load([{ ...base, check: { type: "function", name: "gone" } }])).toThrow('no function called "gone"');
    expect(load([{ ...base, gate: "interest" }])).toThrow("no gate");
    expect(load([{ ...base, applies: { ...applies, heat: [] } }])).toThrow("which heat");
    expect(load([base], new Set(["unused"]))).toThrow("no rule uses");
  });
});

describe("each kind of check", () => {
  const list = path.join(mkdtempSync(path.join(tmpdir(), "words-")), "words.txt");
  writeFileSync(list, "# a note\nAcme Trading\n");
  const seeds = path.join(path.dirname(list), "seeds.jsonl");
  writeFileSync(seeds, `${JSON.stringify({ text: "Ask who fixes it.", state: "seed" })}\n`);
  const cases: [Check, string, string][] = [
    [{ type: "not_a_seed", file: seeds, states: ["seed"] }, "ask who fixes it. then write the name down", "ask who fixes it"],
    [{ type: "absent", pattern: "\\blah\\b", flags: "i" }, "it works", "it works Lah"],
    [{ type: "max_count", pattern: "!", max: 1 }, "hi!", "hi! there!"],
    [{ type: "starts_lower", max_words: 5 }, "I think so", "The model is fast"],
    [{ type: "short_run", max_words: 3, max_run: 2 }, "One two. Three four. Now a much longer one here.", "One. Two. Three."],
    [{ type: "max_words", max: 3 }, "one two three", "one two three four"],
    [{ type: "max_sentence_words", max: 3 }, "One two three. Four.", "One two three four."],
    [{ type: "max_paragraph_sentences", max: 1 }, "One.\n\nTwo.", "One. Two."],
    [{ type: "wordlist", file: list }, "a trading firm", "we met acme trading"],
  ];

  it.each(cases)("$type", (check, good, bad) => {
    const run = (text: string) => checkProblems(check as never, { text, fields: {}, batch: [] });
    expect(run(good)).toEqual([]);
    expect(run(bad)).toHaveLength(1);
  });

  // Intent: invisible-character stripping merged into the existing pattern checks.
  it.each<[Check, string]>([
    [{ type: "absent", pattern: "\\blah\\b", flags: "i" }, "it works l\u200Bah"],
    [{ type: "max_count", pattern: "\\bwe think\\b", max: 1 }, "we think so, and we th\u00ADink again"],
    [{ type: "not_a_seed", file: seeds, states: ["seed"] }, "ask wh\u2060o fixes it"],
  ])("$type reads past a character nobody can see", (check, hidden) => {
    expect(checkProblems(check as never, { text: hidden, fields: {}, batch: [] })).toHaveLength(1);
  });

  it("reads fields on the post, and counts across the week", () => {
    const hot = { heat: "hot", hot: { reply: "One. Two. Three.", proof: " " } };
    const other = { heat: "hot" };
    const run = (check: Check, fields: object, batch = [hot, other]) => checkProblems(check as never, { text: "", fields: fields as never, batch });
    expect(run({ type: "field_present", field: "hot.proof" }, hot)).toHaveLength(1);
    expect(run({ type: "field_present", field: "hot.reply" }, hot)).toEqual([]);
    expect(run({ type: "field_max_sentences", field: "hot.reply", max: 2 }, hot)).toHaveLength(1);
    expect(run({ type: "field_in", field: "heat", values: ["mild"] }, hot)).toHaveLength(1);
    expect(run({ type: "batch_max", field: "heat", value: "hot", max: 1 }, hot)).toEqual([]);
    expect(run({ type: "batch_max", field: "heat", value: "hot", max: 1 }, other)).toHaveLength(1);
  });
});

describe("the judge", () => {
  const question: Rule = {
    id: "J-1", gate: "company", kind: "judge", level: "block", applies: { place: ["any"], purpose: ["any"], heat: ["any"] },
    question: "Fine to print?", pass_example: "yes", fail_example: "no", source: "s", date: "2026-12-25",
  };
  const judged = { ...options, rules: [...options.rules, question] };
  const run = (verdict?: Partial<Verdict>, text = words.second): string => {
    const folder = makeWeek((week) => week.pieces.shift(), { second: text });
    if (verdict) {
      const full = { text_sha256: sha256(text), by: "a fresh session", answers: [{ rule: "J-1", answer: "yes", line: words.second }], ...verdict };
      writeFileSync(path.join(folder, "judge.json"), JSON.stringify({ second: full }));
    }
    return problemsIn(checkWeek(folder, readWeek(folder), judged)).join("\n");
  };

  it("passes on a yes with a real quote, and fails on no or unsure", () => {
    expect(run({})).toBe("");
    for (const answer of ["no", "unsure"] as const) {
      expect(run({ answers: [{ rule: "J-1", answer, line: words.second }] })).toContain(answer);
    }
  });

  it("doesn't count an answer that is missing, about older words, or quotes words that aren't there", () => {
    expect(run()).toContain("no judge has read this version");
    expect(run({ text_sha256: "older" })).toContain("no judge has read this version");
    expect(run({ answers: [] })).toContain("didn't answer");
    expect(run({ answers: [{ rule: "J-1", answer: "yes", line: "not in the post" }] })).toContain("isn't in the post");
  });

  it("isn't asked until the code rules pass", () => {
    expect(run({}, "synergy")).toContain("code rules come first");
  });

  it("only warns when the rule is a warning", () => {
    const folder = makeWeek((week) => week.pieces.shift());
    const soft = { ...options, rules: [...options.rules, { ...question, level: "warn" as const }] };
    const answers = [{ rule: "J-1", answer: "no", line: words.second }];
    writeFileSync(path.join(folder, "judge.json"), JSON.stringify({ second: { text_sha256: sha256(words.second), by: "j", answers } }));
    const reports = checkWeek(folder, readWeek(folder), soft);
    expect(problemsIn(reports)).toEqual([]);
    expect(warningsIn(reports)[0]).toContain("J-1");
  });

  it("gets the words, what they rest on, and only the questions for that post", () => {
    const folder = makeWeek((week) => {
      week.pieces[1]!.basis = "he said it on 25 December";
      week.pieces[1]!.hot = { proof: "the proof", reply: "the reply" };
    });
    const onlyX = { ...judged, rules: [{ ...question, applies: { ...question.applies, place: ["x"] } }] };
    const brief = judgeBrief(folder, readWeek(folder), onlyX);
    for (const part of [words.second, "Fine to print?", "he said it on 25 December", "the proof", "Answer: J-1"]) expect(brief).toContain(part);
    expect(brief.match(/Answer: J-1/g)).toHaveLength(1);
    const pieces = readWeek(folder).pieces;
    const answer = (answers: object[]) => writeFileSync(path.join(folder, "judge.json"), JSON.stringify({ [pieces[1]!.id]: { text_sha256: sha256(words.second), by: "j", answers } }));
    answer([{ rule: "J-1", answer: "yes", line: "x" }]);
    expect(judgeBrief(folder, readWeek(folder), onlyX)).not.toContain(words.second);
    // A rule added after the post was judged is asked by itself.
    const later = { ...onlyX, rules: [...onlyX.rules, { ...onlyX.rules[0]!, id: "J-2" }] };
    expect(judgeBrief(folder, readWeek(folder), later)).toMatch(/Answer: J-2$/m);
  });
});

describe("the report", () => {
  it("drops a post after two rewrites, and doesn't count the same words twice", () => {
    const folder = makeWeek((week) => week.pieces.shift());
    const attempt = (text: string) => {
      writeFileSync(path.join(folder, "2-second.txt"), text);
      const reports = checkWeek(folder, readWeek(folder), options);
      writeFileSync(path.join(folder, "report.json"), JSON.stringify(reports));
      return reports[0]!;
    };
    expect(attempt("synergy one").drop).toBe(false);
    expect(attempt("synergy one").failed_versions).toHaveLength(1);
    expect(attempt("synergy two").drop).toBe(false);
    expect(attempt("synergy three").drop).toBe(true);
    expect(attempt(words.second)).toMatchObject({ passed: true, drop: false });
  });

  it("has a result for every rule that applies", () => {
    const folder = makeWeek();
    const [report] = checkWeek(folder, readWeek(folder), options);
    const forAny = options.rules.filter(({ applies }) => applies.heat.includes("any") && !applies.video).map(({ id }) => id);
    expect(report!.results.map(({ rule }) => rule).sort()).toEqual(forAny.sort());
    expect(RULE_FUNCTIONS.size).toBeGreaterThan(0);
  });
});

describe("a rule's list", () => {
  it("is found from the rule's own folder, wherever the private folder sits", () => {
    const root = mkdtempSync(path.join(tmpdir(), "private-"));
    mkdirSync(path.join(root, "gates"));
    writeFileSync(path.join(root, "words.txt"), "secret\n");
    const rule = {
      id: "T-1", gate: "company", kind: "code", level: "block", applies: { place: ["any"], purpose: ["any"], heat: ["any"] },
      question: "?", source: "test", date: "2026-12-27", check: { type: "wordlist", file: "../words.txt" },
    };
    writeFileSync(path.join(root, "gates", "t.json"), JSON.stringify([rule]));
    expect(loadRules([path.join(root, "gates")], new Set())[0]?.check).toMatchObject({ file: path.join(root, "words.txt") });
  });
});
