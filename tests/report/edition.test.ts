// Intent: a reader never sees working notes, and a held chapter closes up without leaving a wrong pointer.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { type EditionPlan, placeExhibits, readEdition, readerText } from "../../lib/report/edition.ts";

const chapter = (n: number, body: string) =>
  `---\nmade: 2027-01-01\n---\n\n## Chapter ${n}: Title ${n}\n\n*One line ${n}.*\n\n**The view.**\n\n${body}\n\n---\n\n## Notes, not for the report\n\n- private note\n`;

function folder(bodies: Record<number, string>, listed: number[], more: Partial<EditionPlan> = {}) {
  const dir = mkdtempSync(join(tmpdir(), "edition-"));
  for (const [n, body] of Object.entries(bodies)) writeFileSync(join(dir, `chapter-0${n}.md`), chapter(Number(n), body));
  writeFileSync(join(dir, "front-pages.md"), "# The Report\n\n*What it covers. Early 2027.*\n\n## Before you read\n\nHello.\n");
  writeFileSync(join(dir, "back-pages.md"), "## About this report\n\nWho we are.\n\n### Important notice\n\n1. Notice.\n");
  writeFileSync(join(dir, "edition.json"), JSON.stringify({ slug: "x", title: "X", edition: "First", period: "Q1", open: 1, chapters: listed.map((n) => `chapter-0${n}.md`), ...more }));
  return dir;
}

describe("readEdition", () => {
  it("closes up the numbers when a chapter is held, in the text too", () => {
    const e = readEdition(folder({ 1: "See chapter 3.", 2: "Held.", 3: "Back to chapter 1." }, [1, 3]));
    expect(e.parts.map((p) => [p.n, p.title])).toEqual([[1, "Title 1"], [2, "Title 3"]]);
    expect(e.parts[0].body).toBe("See chapter 2.");
  });

  it("fails when the text points to a chapter that isn't in the edition", () => {
    expect(() => readEdition(folder({ 1: "See chapter 2.", 2: "Held." }, [1]))).toThrow(/chapter 2/);
  });

  it("gives each chapter its own picture by file name, where the plan puts it, and fails when only some have one", () => {
    const dir = folder({ 1: "One.", 2: "Held.", 3: "Three." }, [1, 3], { pictures: { "chapter-03": { place: "margin" } } });
    expect(readEdition(dir).parts.map((p) => p.picture)).toEqual([undefined, undefined]);
    mkdirSync(join(dir, "pictures"));
    writeFileSync(join(dir, "pictures", "chapter-03.jpg"), "");
    expect(() => readEdition(dir)).toThrow(/chapter-01\.jpg/);
    writeFileSync(join(dir, "pictures", "chapter-01.jpg"), "");
    expect(readEdition(dir).parts.map((p) => p.picture)).toEqual([
      { file: join(dir, "pictures", "chapter-01.jpg"), place: "band" },
      { file: join(dir, "pictures", "chapter-03.jpg"), place: "margin" },
    ]);
  });

  it("fails when a picture is placed in a chapter that is held back", () => {
    expect(() => readEdition(folder({ 1: "One.", 2: "Held." }, [1], { pictures: { "chapter-02": { place: "side" } } }))).toThrow(/chapter-02/);
  });

  it("leaves out file headers and working notes", () => {
    expect(readerText(chapter(1, "Body."))).not.toMatch(/made:|private note/);
  });
});

describe("placeExhibits", () => {
  it("fails when a marked exhibit isn't drawn", () => {
    expect(() => placeExhibits("[Exhibit 4]", tmpdir(), (svg) => svg)).toThrow(/Exhibit 4/);
  });
});
