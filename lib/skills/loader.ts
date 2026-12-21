// Reads the skill tree every marketing job starts from: skills/router.md and
// the stage folders beneath it. Read-only: no writes, no network, no vendor.

import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { IDENTITIES, type Identity } from "../schemas/types.ts";

export const STAGES = ["capture", "mine", "judge", "produce", "publish", "learn"] as const;
export type Stage = (typeof STAGES)[number];

export const PERSONAS = IDENTITIES;
export type Persona = Identity;

// The judge and produce skills read identity files; the other stages do not.
const PERSONA_STAGES: readonly Stage[] = ["judge", "produce"];

/** The folder identity files live under, whatever the stage. */
const PERSONA_FOLDER_ROOT = "produce";

const SKILLS_FOLDER = "skills";

export interface SkillFile {
  /** Repository-relative path, always with forward slashes. */
  path: string;
  /** The file's text with any front matter removed and LF line endings. */
  body: string;
  /** Heading text in the order it appears, ignoring fenced code blocks. */
  headings: string[];
}

export interface SkillResolution {
  stage: Stage;
  /** Null when the stage was resolved without a persona. */
  persona: Persona | null;
  /** The stage's own SKILL.md. */
  skill: SkillFile;
  /** The persona's bible.md; empty without a persona. */
  bibles: SkillFile[];
  /** Every markdown file in the persona's folder, bible first; empty without a persona. */
  files: SkillFile[];
}

export interface SkillLoaderOptions {
  /** Repository root that holds the skills folder. Defaults to the working directory. */
  root?: string;
}

export interface SkillLoader {
  /** The repository root every path is reported against. */
  readonly root: string;
  /** Every markdown file under skills/, including router.md, sorted by path. */
  list(): SkillFile[];
  /** One file, by its path relative to the skills folder ("produce/SKILL.md"). */
  read(filePath: string): SkillFile;
  /** The stage skill plus, where the stage uses one, the persona's bible and folder files. */
  resolve(stage: string, persona?: string | null): SkillResolution;
}

function isStage(value: unknown): value is Stage {
  return typeof value === "string" && (STAGES as readonly string[]).includes(value);
}

function isPersona(value: unknown): value is Persona {
  return typeof value === "string" && (PERSONAS as readonly string[]).includes(value);
}

// connective_labs -> connective-labs, the folder name the repo uses.
function personaFolder(persona: Persona): string {
  return persona.replace(/_/g, "-");
}

export function createSkillLoader(options: SkillLoaderOptions = {}): SkillLoader {
  const root = path.resolve(options.root ?? process.cwd());
  const skillsDir = path.join(root, SKILLS_FOLDER);

  if (!isDirectory(skillsDir)) {
    throw new Error(`no skills folder at ${skillsDir}; pass the repository root that holds it`);
  }

  const toRepoPath = (absolute: string): string =>
    path.relative(root, absolute).split(path.sep).join("/");

  const parse = (absolute: string): SkillFile => {
    const relative = toRepoPath(absolute);
    const body = stripFrontMatter(readText(absolute, relative), relative).replace(/^\n+/, "").trimEnd();
    return { path: relative, body, headings: headingsOf(body) };
  };

  const readFromSkills = (relativeToSkills: string): SkillFile => {
    if (relativeToSkills.trim() === "") {
      throw new Error('expected a skill file path relative to the skills folder, got ""');
    }
    const target = path.resolve(skillsDir, relativeToSkills);
    if (!isInside(skillsDir, target)) {
      throw new Error(`refusing path outside the skills folder: "${relativeToSkills}"`);
    }
    if (!target.toLowerCase().endsWith(".md")) {
      throw new Error(`only markdown files are skills, got "${relativeToSkills}"`);
    }
    if (!isFile(target)) {
      throw new Error(`no skill file at ${toRepoPath(target)}`);
    }
    return parse(target);
  };

  const list = (): SkillFile[] =>
    markdownFiles(skillsDir)
      .map(parse)
      .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));

  const resolve = (stage: string, persona?: string | null): SkillResolution => {
    if (!isStage(stage)) {
      throw new Error(`unknown stage "${stage}"; expected one of ${STAGES.join(", ")}`);
    }
    if (persona === undefined || persona === null) {
      return { stage, persona: null, skill: readFromSkills(`${stage}/SKILL.md`), bibles: [], files: [] };
    }
    if (!isPersona(persona)) {
      throw new Error(`unknown persona "${persona}"; expected one of ${PERSONAS.join(", ")}`);
    }
    if (!PERSONA_STAGES.includes(stage)) {
      throw new Error(
        `stage "${stage}" has no persona files; personas apply to ${PERSONA_STAGES.join(", ")}`,
      );
    }

    const folder = `${PERSONA_FOLDER_ROOT}/${personaFolder(persona)}`;
    const bible = readFromSkills(`${folder}/bible.md`);
    const files = markdownFiles(path.join(skillsDir, folder))
      .map(parse)
      .sort((a, b) => (a.path === bible.path ? -1 : b.path === bible.path ? 1 : a.path < b.path ? -1 : 1));

    return { stage, persona, skill: readFromSkills(`${stage}/SKILL.md`), bibles: [bible], files };
  };

  return { root, list, read: readFromSkills, resolve };
}

function readText(absolute: string, relative: string): string {
  const text = readFileSync(absolute, "utf8").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  if (text.trim() === "") throw new Error(`${relative} is empty`);
  return text;
}

// A file that starts with a "---" line is front matter until the next "---".
function stripFrontMatter(text: string, relative: string): string {
  const lines = text.split("\n");
  if (lines[0]?.trim() !== "---") return text;
  const close = lines.findIndex((line, index) => index > 0 && line.trim() === "---");
  if (close === -1) {
    throw new Error(`${relative}: front matter opens with "---" on line 1 but never closes`);
  }
  return lines.slice(close + 1).join("\n");
}

function headingsOf(body: string): string[] {
  const headings: string[] = [];
  let fence: string | null = null;
  for (const line of body.split("\n")) {
    const marker = /^\s*(```+|~~~+)/.exec(line)?.[1];
    if (marker) {
      if (fence === null) fence = marker[0]!;
      else if (marker[0] === fence) fence = null;
      continue;
    }
    if (fence !== null) continue;
    const heading = /^#{1,6}\s+(.*?)\s*#*\s*$/.exec(line);
    if (heading) headings.push(heading[1]!.trim());
  }
  return headings;
}

function markdownFiles(dir: string): string[] {
  const found: string[] = [];
  const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  );
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...markdownFiles(full));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".md")) found.push(full);
  }
  return found;
}

function isInside(parent: string, target: string): boolean {
  const relative = path.relative(parent, target);
  return relative !== "" && !relative.startsWith("..") && !path.isAbsolute(relative);
}

function isDirectory(target: string): boolean {
  try {
    return statSync(target).isDirectory();
  } catch {
    return false;
  }
}

function isFile(target: string): boolean {
  try {
    return statSync(target).isFile();
  } catch {
    return false;
  }
}
