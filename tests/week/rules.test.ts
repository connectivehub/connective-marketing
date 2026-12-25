// The checklist itself: every rule can run, real verdicts come out right, and a judge can't be fooled.

import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { caseProblems, checkWeek, judgeBrief, problemsIn, RULE_FUNCTIONS, type Verdict } from "../../lib/week/check.ts";
import { readWeek, sha256 } from "../../lib/week/files.ts";
import { loadCases, loadRules, patternProblems, type Rule } from "../../lib/week/rules.ts";
import { makeWeek, options, rules, words } from "./helpers.ts";

describe("the checklist on Leon's real verdicts", () => {
  it.each(loadCases(["rules"]))("$expect: $text", (given) => {
    expect(caseProblems(given, rules, options.guardrails)).toEqual([]);
  });

  it("reports a rule that would pass a line he turned down", () => {
    const wrong = { text: "nothing wrong here", channel: "x" as const, expect: "fail" as const, rule: "voice.em-dash" };
    expect(caseProblems(wrong, rules, options.guardrails)[0]).toContain("passes a line Leon turned down");
  });
});

describe("loading rules", () => {
  const base = { id: "voice.x", gate: "voice", kind: "code", question: "Ok?", source: "s", date: "2026-12-25", forbid: ["a"] };
  const load = (rows: object[]) => {
    const folder = mkdtempSync(path.join(tmpdir(), "rules-"));
    writeFileSync(path.join(folder, "a.json"), JSON.stringify(rows));
    return () => loadRules([folder], new Set());
  };

  it("refuses the whole list when one rule can't run", () => {
    expect(load([base])).not.toThrow();
    expect(load([base, base])).toThrow("there twice");
    expect(load([{ ...base, forbid: undefined }])).toThrow("no pattern and no function");
    expect(load([{ ...base, forbid: ["("] }])).toThrow("can't be read");
    expect(load([{ ...base, gate: "edge" }])).toThrow("starts with it");
    expect(load([{ ...base, source: "" }])).toThrow("a source");
  });

  it("counts words, sentences and paragraphs", () => {
    const limits = { ...base, forbid: undefined, max_paragraphs: 1, max_sentences_per_paragraph: 2, max_words_per_sentence: 3 } as unknown as Rule;
    expect(patternProblems(limits, "One two. Three.")).toEqual([]);
    expect(patternProblems(limits, "One. Two. Three four five six.\n\nMore.")).toHaveLength(3);
  });
});

describe("the judge", () => {
  const question: Rule = { id: "interest.ok", gate: "interest", kind: "judge", question: "Fine to print?", source: "s", date: "2026-12-25" };
  const judged = { ...options, rules: [...options.rules, question] };
  const run = (verdict?: Partial<Verdict>, text = words.second): string => {
    const folder = makeWeek((week) => week.pieces.shift(), { second: text });
    if (verdict) {
      const full = { text_sha256: sha256(text), by: "a fresh session", answers: [{ rule: "interest.ok", answer: "yes", line: words.second }], ...verdict };
      writeFileSync(path.join(folder, "judge.json"), JSON.stringify({ second: full }));
    }
    return problemsIn(checkWeek(folder, readWeek(folder), judged)).join("\n");
  };

  it("passes on a yes with a real quote, and fails on no or unsure", () => {
    expect(run({})).toBe("");
    for (const answer of ["no", "unsure"] as const) {
      expect(run({ answers: [{ rule: "interest.ok", answer, line: words.second }] })).toContain(answer);
    }
  });

  it("doesn't count an answer that is missing, about older words, or quotes words that aren't there", () => {
    expect(run()).toContain("no judge has read this version");
    expect(run({ text_sha256: "older" })).toContain("no judge has read this version");
    expect(run({ answers: [] })).toContain("didn't answer");
    expect(run({ answers: [{ rule: "interest.ok", answer: "yes", line: "not in the post" }] })).toContain("isn't in the post");
  });

  it("isn't asked until the code rules pass", () => {
    expect(run({}, "synergy")).toContain("code rules come first");
  });

  it("gets the words and the questions, and nothing private about the post", () => {
    const folder = makeWeek((week) => (week.pieces[1]!.hot = { proof: "secret proof", reply: "secret reply" }));
    const brief = judgeBrief(folder, readWeek(folder), judged);
    expect(brief).toContain(words.second);
    expect(brief).toContain("Fine to print?");
    expect(brief).not.toContain("secret");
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
    expect(report!.results.map(({ rule }) => rule).sort()).toEqual(options.rules.map(({ id }) => id).sort());
    expect(RULE_FUNCTIONS.size).toBeGreaterThan(0);
  });
});
