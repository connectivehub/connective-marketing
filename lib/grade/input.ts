// Checks a draft that arrives as untrusted JSON (MCP or CLI) and states the same rules as
// the JSON schema the MCP tools publish. Error messages name fields, never their values,
// so a client name in a rejected draft is not echoed back.

import { DRAFT_FORMATS, IDENTITIES, PLATFORMS } from "../schemas/types.ts";
import { findRubric } from "./rubrics/index.ts";
import type { GradeHistoryPost, GradeInput } from "./types.ts";

export const INPUT_LIMITS = {
  text: 100_000,
  shortString: 500,
  bio: 5_000,
  links: 50,
  history: 2_000,
} as const;

export class GradeInputError extends Error {
  constructor(
    readonly code: "invalid_input" | "unknown_rubric",
    message: string,
  ) {
    super(message);
    this.name = "GradeInputError";
  }
}

const string = (description: string, maxLength: number) => ({ type: "string", maxLength, description });

export const GRADE_INPUT_SCHEMA = {
  type: "object",
  properties: {
    text: { ...string("The draft as it would be published.", INPUT_LIMITS.text), minLength: 1 },
    platform: { type: "string", enum: [...PLATFORMS] },
    identity: { type: "string", enum: [...IDENTITIES] },
    format: { type: "string", enum: [...DRAFT_FORMATS], description: "Defaults to text." },
    topic: string("What the draft is about.", INPUT_LIMITS.shortString),
    postDate: {
      type: "string",
      pattern: "^\\d{4}-\\d{2}-\\d{2}$",
      description: "Intended publish date, YYYY-MM-DD. Needed for policy posts while an election period is set.",
    },
    rubric: string("A name from list_rubrics. Defaults to default.", INPUT_LIMITS.shortString),
    history: {
      type: "array",
      maxItems: INPUT_LIMITS.history,
      description: "Past posts to check the draft against. Without them, repeats are not checked.",
      items: {
        type: "object",
        properties: {
          text: string("The past post.", INPUT_LIMITS.text),
          id: string("Its id.", INPUT_LIMITS.shortString),
          url: string("Its URL.", INPUT_LIMITS.shortString),
          summary: string("A one-line summary.", INPUT_LIMITS.text),
          topic: string("Its topic.", INPUT_LIMITS.shortString),
          posted_at: string("When it was posted, ISO 8601.", INPUT_LIMITS.shortString),
        },
        required: ["text"],
      },
    },
    bio: string("The page bio, checked for TK Ong's fictional disclosure.", INPUT_LIMITS.bio),
    links: {
      type: "array",
      maxItems: INPUT_LIMITS.links,
      items: { type: "string", pattern: "^https?://\\S+$", maxLength: INPUT_LIMITS.shortString },
      description: "Source URLs behind the post's factual claims (the draft notes), not links shown in the post.",
    },
    isPolicyPost: { type: "boolean", description: "Marks the draft as policy content whatever its wording." },
    isDivisive: { type: "boolean", description: "Marks the draft as a divisive take, which no wording reveals." },
    layer2: { type: "boolean", description: "Ask the judge model for a taste verdict after Layer 1 passes." },
  },
  required: ["text", "platform", "identity"],
  additionalProperties: false,
} as const;

type JsonObject = Record<string, unknown>;

export function isRecord(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function fail(message: string): never {
  throw new GradeInputError("invalid_input", message);
}

function readString(value: unknown, field: string, max: number): string {
  if (typeof value !== "string") fail(`${field} must be a string`);
  if (value.length > max) fail(`${field} is over ${max} characters`);
  return value;
}

function readOneOf<T extends string>(value: unknown, field: string, allowed: readonly T[]): T {
  if (!(allowed as readonly unknown[]).includes(value)) fail(`${field} must be one of ${allowed.join(", ")}`);
  return value as T;
}

function readBoolean(value: unknown, field: string): boolean {
  if (typeof value !== "boolean") fail(`${field} must be true or false`);
  return value;
}

function readList<T>(value: unknown, field: string, max: number, item: (entry: unknown, at: string) => T): T[] {
  if (!Array.isArray(value)) fail(`${field} must be an array`);
  if (value.length > max) fail(`${field} has more than ${max} entries`);
  return value.map((entry, index) => item(entry, `${field}[${index}]`));
}

function readDate(value: unknown): string {
  const date = readString(value, "postDate", INPUT_LIMITS.shortString);
  // Date rolls 2026-02-30 over into March, so compare the round trip.
  const parsed = new Date(`${date}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsed.getTime()) || !parsed.toISOString().startsWith(date)) {
    fail("postDate must be a real date as YYYY-MM-DD");
  }
  return date;
}

const HISTORY_FIELDS = ["text", "id", "url", "summary", "topic", "posted_at"] as const;

// History entries may carry more (a whole HistoryPost record); the rest is ignored.
function readHistoryPost(entry: unknown, at: string): GradeHistoryPost {
  if (!isRecord(entry)) fail(`${at} must be an object`);
  const post: Partial<GradeHistoryPost> = {};
  for (const field of HISTORY_FIELDS) {
    if (entry[field] !== undefined) post[field] = readString(entry[field], `${at}.${field}`, INPUT_LIMITS.text);
  }
  if (post.text === undefined) fail(`${at}.text is required`);
  return post as GradeHistoryPost;
}

function readLink(entry: unknown, at: string): string {
  const link = readString(entry, at, INPUT_LIMITS.shortString);
  if (!/^https?:\/\/\S+$/.test(link)) fail(`${at} must be an http or https URL`);
  return link;
}

export function parseGradeInput(value: unknown): GradeInput {
  if (!isRecord(value)) fail("input must be a JSON object");
  const known = Object.keys(GRADE_INPUT_SCHEMA.properties);
  const unknown = Object.keys(value).filter((key) => !known.includes(key));
  if (unknown.length > 0) fail(`unknown field(s): ${unknown.join(", ")}`);
  const missing = GRADE_INPUT_SCHEMA.required.filter((key) => value[key] === undefined);
  if (missing.length > 0) fail(`missing required field(s): ${missing.join(", ")}`);

  const text = readString(value.text, "text", INPUT_LIMITS.text);
  if (text.trim() === "") fail("text is empty");

  const input: GradeInput = {
    text,
    platform: readOneOf(value.platform, "platform", PLATFORMS),
    identity: readOneOf(value.identity, "identity", IDENTITIES),
  };
  if (value.format !== undefined) input.format = readOneOf(value.format, "format", DRAFT_FORMATS);
  if (value.topic !== undefined) input.topic = readString(value.topic, "topic", INPUT_LIMITS.shortString);
  if (value.postDate !== undefined) input.postDate = readDate(value.postDate);
  if (value.rubric !== undefined) {
    input.rubric = readString(value.rubric, "rubric", INPUT_LIMITS.shortString);
    if (findRubric(input.rubric) === undefined) {
      throw new GradeInputError("unknown_rubric", "unknown rubric; list_rubrics names the ones that exist");
    }
  }
  if (value.history !== undefined) {
    input.history = readList(value.history, "history", INPUT_LIMITS.history, readHistoryPost);
  }
  if (value.bio !== undefined) input.bio = readString(value.bio, "bio", INPUT_LIMITS.bio);
  if (value.links !== undefined) input.links = readList(value.links, "links", INPUT_LIMITS.links, readLink);
  if (value.isPolicyPost !== undefined) input.isPolicyPost = readBoolean(value.isPolicyPost, "isPolicyPost");
  if (value.isDivisive !== undefined) input.isDivisive = readBoolean(value.isDivisive, "isDivisive");
  if (value.layer2 !== undefined) input.layer2 = readBoolean(value.layer2, "layer2");
  return input;
}
