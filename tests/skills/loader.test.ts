// Intents from T03 and the skill loader ticket: every skill file is readable by
// its repository path, front matter is stripped, stages and personas resolve to
// their files, bad input fails clearly, and nothing in skills/ is written.

import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  createSkillLoader,
  PERSONAS,
  STAGES,
  type SkillFile,
} from "../../lib/skills/loader.ts";

const REPO = process.cwd();
const SKILLS = path.join(REPO, "skills");

const tempRoots: string[] = [];

function tempRepo(files: Record<string, string>): string {
  const root = mkdtempSync(path.join(tmpdir(), "skills-loader-"));
  tempRoots.push(root);
  for (const [relative, text] of Object.entries(files)) {
    const target = path.join(root, ...relative.split("/"));
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, text, "utf8");
  }
  return root;
}

function treeSnapshot(dir: string): Array<[string, string]> {
  const files: Array<[string, string]> = [];
  const walk = (current: string) => {
    for (const entry of readdirSync(current).sort()) {
      const full = path.join(current, entry);
      if (statSync(full).isDirectory()) walk(full);
      else files.push([path.relative(dir, full).split(path.sep).join("/"), readFileSync(full, "utf8")]);
    }
  };
  walk(dir);
  return files;
}

function paths(files: SkillFile[]): string[] {
  return files.map((file) => file.path);
}

afterEach(() => {
  for (const root of tempRoots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe("skill loader: the real skills tree", () => {
  const loader = createSkillLoader({ root: REPO });

  it("lists every markdown skill by its repository path, so a caller can find any of them", () => {
    const listed = paths(loader.list());
    expect(listed).toEqual(
      expect.arrayContaining([
        "skills/router.md",
        "skills/capture/SKILL.md",
        "skills/mine/SKILL.md",
        "skills/judge/SKILL.md",
        "skills/judge/divisive-takes/SKILL.md",
        "skills/produce/SKILL.md",
        "skills/produce/character-bible.md",
        "skills/produce/leon/bible.md",
        "skills/produce/connective-labs/bible.md",
        "skills/produce/tk-ong/bible.md",
        "skills/produce/tk-ong/platforms/x.md",
        "skills/publish/SKILL.md",
        "skills/learn/SKILL.md",
      ]),
    );
  });

  it("reports forward-slash paths with no backslashes, so a path works on every OS", () => {
    for (const file of loader.list()) {
      expect(file.path).toMatch(/^skills\/(?:[^\\/]+\/)*[^\\/]+\.md$/);
    }
  });

  it("reads every listed file back to the same path through read()", () => {
    for (const file of loader.list()) {
      const relativeToSkills = file.path.slice("skills/".length);
      expect(loader.read(relativeToSkills).path).toBe(file.path);
    }
  });

  it("keeps each body free of front matter and of CRLF line endings", () => {
    for (const file of loader.list()) {
      expect(file.body.trim()).not.toBe("");
      expect(file.body.startsWith("---")).toBe(false);
      expect(file.body).not.toMatch(/\r/);
    }
  });

  it("reports the headings a file actually carries, in the file's own text", () => {
    for (const file of loader.list()) {
      expect(file.headings.length).toBeGreaterThan(0);
      for (const heading of file.headings) {
        expect(file.body).toContain(heading);
      }
    }
  });

  it("resolves every stage to its own SKILL.md and no persona", () => {
    const expected: Array<[string, string]> = [
      ["capture", "skills/capture/SKILL.md"],
      ["mine", "skills/mine/SKILL.md"],
      ["judge", "skills/judge/SKILL.md"],
      ["produce", "skills/produce/SKILL.md"],
      ["publish", "skills/publish/SKILL.md"],
      ["learn", "skills/learn/SKILL.md"],
    ];
    expect([...STAGES]).toEqual(expected.map(([stage]) => stage));
    for (const [stage, skillPath] of expected) {
      const resolution = loader.resolve(stage);
      expect(resolution.stage).toBe(stage);
      expect(resolution.persona).toBeNull();
      expect(resolution.skill.path).toBe(skillPath);
      expect(resolution.bibles).toEqual([]);
      expect(resolution.files).toEqual([]);
    }
  });

  it("resolves each persona to its hyphenated folder's bible, with the bible listed first", () => {
    const expected: Array<[string, string]> = [
      ["leon", "skills/produce/leon/bible.md"],
      ["connective_labs", "skills/produce/connective-labs/bible.md"],
      ["tk_ong", "skills/produce/tk-ong/bible.md"],
    ];
    expect([...PERSONAS]).toEqual(expected.map(([persona]) => persona));
    for (const [persona, biblePath] of expected) {
      const resolution = loader.resolve("produce", persona);
      expect(resolution.persona).toBe(persona);
      expect(resolution.skill.path).toBe("skills/produce/SKILL.md");
      expect(paths(resolution.bibles)).toEqual([biblePath]);
      expect(resolution.files[0]?.path).toBe(biblePath);
    }
  });

  it("lists the persona's whole folder, so a producer can load voice and platform files too", () => {
    const resolution = loader.resolve("produce", "tk_ong");
    expect(paths(resolution.files)).toEqual(
      expect.arrayContaining([
        "skills/produce/tk-ong/bible.md",
        "skills/produce/tk-ong/language.md",
        "skills/produce/tk-ong/look.md",
        "skills/produce/tk-ong/voice.md",
        "skills/produce/tk-ong/platforms/instagram.md",
      ]),
    );
  });

  it("lends the judge stage the same bibles, because its bible check reads them", () => {
    const resolution = loader.resolve("judge", "tk_ong");
    expect(resolution.skill.path).toBe("skills/judge/SKILL.md");
    expect(paths(resolution.bibles)).toEqual(["skills/produce/tk-ong/bible.md"]);
  });

  it("rejects an unknown stage and names the stages that exist", () => {
    expect(() => loader.resolve("broadcast")).toThrow(/unknown stage "broadcast"/);
    expect(() => loader.resolve("broadcast")).toThrow(/capture, mine, judge, produce, publish, learn/);
  });

  it("rejects an unknown persona and names the personae that exist", () => {
    expect(() => loader.resolve("produce", "tk-ong")).toThrow(/unknown persona "tk-ong"/);
    expect(() => loader.resolve("produce", "someone")).toThrow(/leon, connective_labs, tk_ong/);
  });

  it("rejects a persona on a stage that has no persona files, rather than inventing one", () => {
    expect(() => loader.resolve("capture", "leon")).toThrow(/stage "capture" has no persona files/);
  });

  it("refuses a read that would leave the skills folder", () => {
    expect(() => loader.read("../package.json")).toThrow(/outside the skills folder/);
    expect(() => loader.read("produce/../../package.json")).toThrow(/outside the skills folder/);
    expect(() => loader.read(path.join(REPO, "package.json"))).toThrow(/outside the skills folder/);
    expect(() => loader.read("")).toThrow(/expected a skill file path relative to the skills folder/);
  });

  it("refuses a non-markdown file and a missing skill file with a clear error", () => {
    expect(() => loader.read("router.txt")).toThrow(/only markdown files/);
    expect(() => loader.read("produce/nobody/SKILL.md")).toThrow(/no skill file at skills\/produce\/nobody\/SKILL.md/);
  });

  it("never writes to the skills tree, so one job cannot change what the next job reads", () => {
    const before = treeSnapshot(SKILLS);
    const list = loader.list();
    for (const file of list) loader.read(file.path.slice("skills/".length));
    loader.resolve("produce", "tk_ong");
    expect(treeSnapshot(SKILLS)).toEqual(before);
  });
});

describe("skill loader: front matter in a folder the test owns", () => {
  it("removes front matter and CRLF endings so the body starts at the first real line", () => {
    const root = tempRepo({
      "skills/router.md":
        "---\r\ntitle: Router\r\nmodel: none\r\n---\r\n\r\n# Router\r\n\r\nIntro.\r\n\r\n## Steps\r\n\r\n1. Go.\r\n",
    });
    const file = createSkillLoader({ root }).read("router.md");
    expect(file.path).toBe("skills/router.md");
    expect(file.body).toBe("# Router\n\nIntro.\n\n## Steps\n\n1. Go.");
    expect(file.headings).toEqual(["Router", "Steps"]);
  });

  it("keeps a body untouched when there is no front matter", () => {
    const root = tempRepo({ "skills/router.md": "# Plain\n\nText.\n" });
    const file = createSkillLoader({ root }).read("router.md");
    expect(file.body).toBe("# Plain\n\nText.");
    expect(file.headings).toEqual(["Plain"]);
  });

  it("ignores a heading-like line inside a fenced code block", () => {
    const root = tempRepo({
      "skills/router.md": "# Real\n\n```sh\n# not a heading\n```\n\n## Also real\n\n~~~\n## also not\n~~~\n",
    });
    expect(createSkillLoader({ root }).read("router.md").headings).toEqual(["Real", "Also real"]);
  });

  it("drops closing hashes and trailing spaces from a heading", () => {
    const root = tempRepo({ "skills/router.md": "# Title ##   \n\nBody.\n" });
    expect(createSkillLoader({ root }).read("router.md").headings).toEqual(["Title"]);
  });

  it("fails clearly when front matter opens and never closes", () => {
    const root = tempRepo({ "skills/router.md": "---\ntitle: Router\n# Router\n" });
    expect(() => createSkillLoader({ root }).read("router.md")).toThrow(
      /skills\/router\.md: front matter opens with "---" on line 1 but never closes/,
    );
  });

  it("fails clearly when the root has no skills folder", () => {
    const root = tempRepo({});
    expect(() => createSkillLoader({ root })).toThrow(/no skills folder at .*skills/);
  });

  it("lists the bible before a persona file whose name sorts ahead of it", () => {
    const root = tempRepo({
      "skills/produce/SKILL.md": "# Produce\n",
      "skills/produce/leon/avatar.md": "# Avatar\n",
      "skills/produce/leon/bible.md": "# Bible\n",
    });
    expect(paths(createSkillLoader({ root }).resolve("produce", "leon").files)).toEqual([
      "skills/produce/leon/bible.md",
      "skills/produce/leon/avatar.md",
    ]);
  });

  it("reads the tree the given root points at, so a test or deployed app can supply its own", () => {
    const root = tempRepo({
      "skills/publish/SKILL.md": "# Custom publish\n",
      "skills/produce/SKILL.md": "# Custom produce\n",
      "skills/produce/tk-ong/bible.md": "# Custom bible\n",
    });
    const loader = createSkillLoader({ root });
    expect(paths(loader.list())).toEqual([
      "skills/produce/SKILL.md",
      "skills/produce/tk-ong/bible.md",
      "skills/publish/SKILL.md",
    ]);
    const resolution = loader.resolve("publish", undefined);
    expect(resolution.skill.body).toBe("# Custom publish");
    expect(loader.resolve("produce", "tk_ong").bibles[0]?.body).toBe("# Custom bible");
  });
});
