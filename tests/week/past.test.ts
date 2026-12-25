// Nothing gets said twice by accident, and a line Leon turned down never comes back.

import { appendFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { readText, readWeek } from "../../lib/week/files.ts";
import { appendPast, exampleProblems, pastBrief, pointProblems, readPast, rejectedProblems, rowsFromGo, type PastRow } from "../../lib/week/past.ts";
import { makeWeek } from "./helpers.ts";

const today = "2027-01-04";
const row = (change: Partial<PastRow> = {}): PastRow => ({
  id: "old", channel: "x", date: "2026-12-01", state: "posted", point: "A mistake nobody notices costs far more than a crash", ...change,
});

function problems(past: PastRow[], example?: string): string {
  const folder = makeWeek((week) => example && (week.pieces[1]!.example = example));
  const piece = readWeek(folder).pieces[1]!;
  const text = readText(folder, piece.text);
  return [...pointProblems(piece, text, past, today), ...exampleProblems(piece, past), ...rejectedProblems(piece, text, past)].join("\n");
}

describe("the check against past posts", () => {
  it("stops the same point on the same channel inside 90 days", () => {
    expect(problems([row()])).toContain("same point as old, 34 days ago");
    expect(problems([row({ date: "2026-09-01" })])).toBe("");
    expect(problems([row({ channel: "linkedin" })])).toBe("");
    expect(problems([row({ point: "Owners should ask who answers the phone" })])).toBe("");
  });

  it("lets the same point back with a new example, and never the same example", () => {
    expect(problems([row({ example: "the late lorry" })], "a printer that ordered double")).toBe("");
    expect(problems([row({ example: "the late lorry", channel: "linkedin", date: "2024-01-01", point: "x" })], "The late lorry")).toContain("already used");
  });

  it("never brings back what Leon turned down, however old, on any channel", () => {
    const rejected = row({ state: "rejected", date: "2025-01-01", channel: "linkedin" });
    expect(problems([rejected], "a new example")).toContain("Leon turned this down");
  });
});

describe("the file", () => {
  it("only grows, and a later row with the same id wins", () => {
    const file = path.join(mkdtempSync(path.join(tmpdir(), "past-")), "past.jsonl");
    expect(readPast(file)).toEqual([]);
    appendPast(file, [row({ state: "approved" })]);
    appendFileSync(file, `${JSON.stringify({ id: "old", state: "posted", results: { likes: 3 } })}\n`);
    expect(readPast(file)).toEqual([row({ results: { likes: 3 } })]);
    appendFileSync(file, "not json\n");
    expect(() => readPast(file)).toThrow("line 3");
  });

  it("gets a row for each post after a go, with his reason for a dropped one", () => {
    const folder = makeWeek();
    const approval = {
      fingerprint: "f", said: "go, drop 1", at: "2027-01-04T20:15:00+08:00", dropped: ["first"], reasons: { first: "too dry" }, sensitive: [], start: "2027-01-11",
    };
    const rows = rowsFromGo(folder, readWeek(folder), approval, { second: "2027-01-13" });
    expect(rows[0]).toMatchObject({ id: "test/w01/first", state: "rejected", reason: "too dry", date: "2027-01-04" });
    expect(rows[1]).toMatchObject({ id: "test/w01/second", state: "approved", date: "2027-01-13" });
    expect(pastBrief(rows, today)).toContain("too dry");
  });
});
