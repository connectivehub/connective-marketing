// Intent: the four scripts in scripts/ig-tools run as the skill pages write them, with plain
// `node` and nothing installed. The rules they apply are tested beside each tool.

import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

const folder = mkdtempSync(path.join(tmpdir(), "ig-tools-"));
const file = (name: string, text: string): string => {
  writeFileSync(path.join(folder, name), text);
  return path.join(folder, name);
};
const run = (tool: string, args: string[], input = "") =>
  spawnSync(process.execPath, [`scripts/ig-tools/${tool}.ts`, ...args], { encoding: "utf8", input });

const REELS = "account\tmedian\tviews\thook\n@small\t11000\t412000\tnobody tells you your first 30 flop\n@unread\t800\tlots\tthe quote nobody opened\n";

describe("beats.ts", () => {
  it("times a script file, byte-order mark and all, at the rate asked for", () => {
    const script = file("script.txt", "\uFEFFThis meeting has a meter.\r\n");
    const done = run("beats", [script, "--wpm", "300", "--json"]);

    expect(done.status).toBe(0);
    expect(JSON.parse(done.stdout)).toMatchObject({ words: 5, seconds: 1, beats: [{ text: "This meeting has a meter." }] });
  });

  it.each([
    ["a script with no words", ["-"], "\n\n"],
    ["a file that isn't there", ["no-such-script.txt"], ""],
    ["a target that isn't a number", ["-", "--target", "soon"], "This meeting has a meter."],
    ["a flag it doesn't have", ["-", "--speed", "2"], "This meeting has a meter."],
  ])("exits 2 for %s", (_, args, input) => {
    expect(run("beats", args, input).status).toBe(2);
  });
});

describe("caption.ts", () => {
  it("exits 0 for a caption with nothing to fix, and 1 for one over the hashtag cap", () => {
    expect(run("caption", ["-"], "A quote waited 4 days.").status).toBe(0);

    const over = run("caption", ["-"], "A quote waited 4 days.\n\n#a #b #c #d #e #f");
    expect(over.status).toBe(1);
    expect(over.stdout).toContain("VERDICT  FIX");
  });

  it("takes search terms separated by commas", () => {
    const done = run("caption", ["-", "--keywords", "quote, invoice"], "A quote waited 4 days.");

    expect(done.stdout).toContain("1 of 2 present, 1 before the cut. Missing: invoice");
  });
});

describe("swipe.ts", () => {
  it("prints the ranking, saves the page asked for, and lists what it skipped", () => {
    const page = path.join(folder, "pages", "swipe.md");
    const done = run("swipe", [file("reels.tsv", REELS), "--out", page]);

    expect(done.status).toBe(0);
    expect(done.stdout).toContain("@small");
    expect(done.stderr).toContain('skipped  line 3: views is "lots"');
    expect(readFileSync(page, "utf8")).toContain("## 37.5x  @small");
  });

  it("exits 2, and saves nothing, when no row can be used", () => {
    const page = path.join(folder, "empty.md");

    expect(run("swipe", ["-", "--out", page], "account\tviews\thook\n@unread\tlots\ta hook\n").status).toBe(2);
    expect(existsSync(page)).toBe(false);
  });
});

describe("strip.ts", () => {
  const PASTED = "Check the to\u200Btal\u00A0before you send.\n";
  const CLEAN = "Check the total before you send.\n";

  it("prints the clean text, and leaves the file alone", () => {
    const draft = file("draft.txt", PASTED);
    const done = run("strip", [draft]);

    expect([done.status, done.stdout]).toEqual([0, CLEAN]);
    expect(done.stderr).toContain("took out U+200B x1, U+00A0 x1");
    expect(readFileSync(draft, "utf8")).toBe(PASTED);
  });

  it("rewrites the file with --write", () => {
    const draft = file("write.txt", PASTED);

    expect(run("strip", [draft, "--write"]).status).toBe(0);
    expect(readFileSync(draft, "utf8")).toBe(CLEAN);
  });

  it("refuses --write without a file to write", () => {
    expect(run("strip", ["-", "--write"], PASTED).status).toBe(2);
  });
});
