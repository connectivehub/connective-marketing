// T18: past posts from a CSV or JSON export become HistoryPost records.
//
// A post is identified by its normalised URL, and by its id when the export
// carries one, so importing the same file twice, or the same post from the other
// format, adds nothing. Every row is parsed and checked before the first record
// is written, so a bad row leaves the store untouched.

import { createHash } from "node:crypto";
import {
  HISTORY_SOURCES,
  IDENTITIES,
  PLATFORMS,
  type HistoryPost,
  type Identity,
  type Platform,
} from "../schemas/types.ts";
import { CsvParseError, parseCsv, type CsvRecord } from "./csv.ts";
import { normaliseUrl } from "./normalise.ts";
import type { HistoryStore } from "./store.ts";

export type HistoryImportFormat = "csv" | "json";

export interface HistoryImportResult {
  imported: HistoryPost[];
  /** Records already stored, or repeated earlier in the same file. */
  skipped: number;
}

export class HistoryImportError extends Error {
  readonly format: HistoryImportFormat;
  /** CSV: the physical line the row starts on. JSON: the entry's 1-based index. */
  readonly row: number;

  constructor(format: HistoryImportFormat, row: number, detail: string) {
    super(`history import failed at ${format === "json" ? "entry" : "row"} ${row}: ${detail}`);
    this.name = "HistoryImportError";
    this.format = format;
    this.row = row;
  }
}

const REQUIRED_COLUMNS = ["identity", "platform", "posted_at", "url", "text", "summary", "topic"];
const OPTIONAL_COLUMNS = ["id", "take_id", "rerun_of", "metrics", "source"];
const KNOWN_COLUMNS = new Set([...REQUIRED_COLUMNS, ...OPTIONAL_COLUMNS]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseAbsoluteUrl(value: string): URL | undefined {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url : undefined;
  } catch {
    return undefined;
  }
}

function derivedId(url: string): string {
  return `history-${createHash("sha1").update(normaliseUrl(url)).digest("hex").slice(0, 12)}`;
}

function toPost(raw: Record<string, unknown>, row: number, format: HistoryImportFormat): HistoryPost {
  const fail = (detail: string): never => {
    throw new HistoryImportError(format, row, detail);
  };

  const readRequired = (name: string): string => {
    const value = raw[name];
    if (value !== undefined && typeof value !== "string") fail(`${name} must be text`);
    const trimmed = typeof value === "string" ? value.trim() : "";
    if (trimmed === "") fail(`missing ${name}`);
    return trimmed;
  };

  const readOptional = (name: string): string | undefined => {
    const value = raw[name];
    if (value === undefined || value === null) return undefined;
    if (typeof value !== "string") fail(`${name} must be text`);
    const trimmed = typeof value === "string" ? value.trim() : "";
    return trimmed === "" ? undefined : trimmed;
  };

  const identity = readRequired("identity");
  if (!(IDENTITIES as readonly string[]).includes(identity)) {
    fail(`identity "${identity}" is not one of ${IDENTITIES.join(", ")}`);
  }
  const platform = readRequired("platform");
  if (!(PLATFORMS as readonly string[]).includes(platform)) {
    fail(`platform "${platform}" is not one of ${PLATFORMS.join(", ")}`);
  }

  const postedAt = readRequired("posted_at");
  if (!/^\d{4}-\d{2}-\d{2}/.test(postedAt) || Number.isNaN(Date.parse(postedAt))) {
    fail(`posted_at "${postedAt}" is not an ISO 8601 date`);
  }

  const url = readRequired("url");
  const parsedUrl = parseAbsoluteUrl(url);
  if (parsedUrl === undefined) fail(`url "${url}" is not an absolute link`);

  const text = readRequired("text");
  const summary = readRequired("summary");
  const topic = readRequired("topic");

  const source = readOptional("source");
  if (source !== undefined && !(HISTORY_SOURCES as readonly string[]).includes(source)) {
    fail(`source "${source}" is not one of ${HISTORY_SOURCES.join(", ")}`);
  }
  if (source !== undefined && source !== "import") {
    fail(`source "${source}" cannot be imported; the import path writes source "import"`);
  }

  let metrics: Record<string, number> | undefined;
  const rawMetrics = raw.metrics;
  if (rawMetrics !== undefined && rawMetrics !== null && rawMetrics !== "") {
    let parsedMetrics: unknown = rawMetrics;
    if (typeof rawMetrics === "string") {
      try {
        parsedMetrics = JSON.parse(rawMetrics);
      } catch {
        fail(`metrics "${rawMetrics}" is not valid JSON`);
      }
    }
    if (!isPlainObject(parsedMetrics)) fail("metrics must be an object of numbers");
    const numbers: Record<string, number> = {};
    for (const [name, value] of Object.entries(parsedMetrics as Record<string, unknown>)) {
      if (typeof value !== "number" || !Number.isFinite(value)) {
        fail(`metrics.${name} must be a number`);
      }
      numbers[name] = value as number;
    }
    metrics = numbers;
  }

  const id = readOptional("id") ?? derivedId(url);
  const takeId = readOptional("take_id");
  const rerunOf = readOptional("rerun_of");

  return {
    id,
    identity: identity as Identity,
    platform: platform as Platform,
    posted_at: postedAt,
    url,
    text,
    summary,
    topic,
    ...(takeId === undefined ? {} : { take_id: takeId }),
    ...(metrics === undefined ? {} : { metrics }),
    ...(rerunOf === undefined ? {} : { rerun_of: rerunOf }),
    source: "import",
  };
}

function postsFromCsv(content: string): HistoryPost[] {
  let records: CsvRecord[];
  try {
    records = parseCsv(content);
  } catch (error) {
    if (error instanceof CsvParseError) {
      throw new HistoryImportError("csv", error.line, error.message);
    }
    throw error;
  }

  const headerRecord = records[0];
  if (headerRecord === undefined || headerRecord.fields.every((field) => field.trim() === "")) {
    throw new HistoryImportError("csv", 1, "the file has no header row");
  }

  const columns = headerRecord.fields.map((field) => field.trim().toLowerCase());
  for (const column of columns) {
    if (!KNOWN_COLUMNS.has(column)) {
      throw new HistoryImportError("csv", 1, `unknown column "${column}"`);
    }
    if (columns.filter((candidate) => candidate === column).length > 1) {
      throw new HistoryImportError("csv", 1, `column "${column}" appears twice`);
    }
  }
  for (const required of REQUIRED_COLUMNS) {
    if (!columns.includes(required)) {
      throw new HistoryImportError("csv", 1, `missing column "${required}"`);
    }
  }

  const posts: HistoryPost[] = [];
  for (const record of records.slice(1)) {
    if (record.fields.every((field) => field.trim() === "")) continue;
    const raw: Record<string, unknown> = {};
    for (const [position, column] of columns.entries()) {
      const value = record.fields[position];
      if (value !== undefined) raw[column] = value;
    }
    posts.push(toPost(raw, record.line, "csv"));
  }
  return posts;
}

function postsFromJson(content: string): HistoryPost[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new HistoryImportError("json", 1, "the file is not valid JSON");
  }

  const entries = Array.isArray(parsed)
    ? parsed
    : isPlainObject(parsed) && Array.isArray(parsed.posts)
      ? parsed.posts
      : undefined;
  if (entries === undefined) {
    throw new HistoryImportError("json", 1, 'expected an array of posts, or an object with a "posts" array');
  }
  if (entries.length === 0) {
    throw new HistoryImportError("json", 1, "the file holds no posts");
  }

  return entries.map((entry, index) => {
    const row = index + 1;
    if (!isPlainObject(entry)) {
      throw new HistoryImportError("json", row, "a post must be an object");
    }
    for (const key of Object.keys(entry)) {
      if (!KNOWN_COLUMNS.has(key)) {
        throw new HistoryImportError("json", row, `unknown field "${key}"`);
      }
    }
    return toPost(entry, row, "json");
  });
}

function writeAll(posts: HistoryPost[], store: HistoryStore): HistoryImportResult {
  const knownUrls = new Set(store.all().map((post) => normaliseUrl(post.url)));
  const knownIds = new Set(store.all().map((post) => post.id));
  const imported: HistoryPost[] = [];
  let skipped = 0;

  for (const post of posts) {
    const url = normaliseUrl(post.url);
    if (knownUrls.has(url) || knownIds.has(post.id)) {
      skipped += 1;
      continue;
    }
    knownUrls.add(url);
    knownIds.add(post.id);
    store.add(post);
    imported.push(post);
  }

  return { imported, skipped };
}

export function importHistoryCsv(content: string, store: HistoryStore): HistoryImportResult {
  return writeAll(postsFromCsv(content), store);
}

export function importHistoryJson(content: string, store: HistoryStore): HistoryImportResult {
  return writeAll(postsFromJson(content), store);
}

export function importHistory(
  format: HistoryImportFormat,
  content: string,
  store: HistoryStore,
): HistoryImportResult {
  return format === "csv" ? importHistoryCsv(content, store) : importHistoryJson(content, store);
}
