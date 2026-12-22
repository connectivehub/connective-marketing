// Bringing takes in. A file of takes is read one entry at a time, so a bad entry
// is refused with its id and the reason while the good ones still go in, and the
// same file imported twice changes nothing. Real take files will name clients, so
// every entry goes past the guardrail blocklist first, and a refusal names the
// take, never the client.

import { checkClientName } from "../guardrails/checks.ts";
import {
  IDENTITIES,
  TAKE_CATEGORIES,
  TAKE_SOURCE_TYPES,
  TAKE_STATUSES,
  type TakeBankEntry,
} from "../schemas/types.ts";
import type { OpinionPosition, OpinionStore, PositionTake } from "./types.ts";

export interface RefusedEntry {
  /** The entry's id when it had one, so the owner can find it in the file. */
  id: string | null;
  /** 1-based place in the file. */
  index: number;
  reason: string;
}

export interface TakeImportResult {
  imported: TakeBankEntry[];
  /** Entries already stored with exactly these words, so the file was imported before. */
  unchanged: number;
  refused: RefusedEntry[];
}

export interface PositionImportResult {
  imported: OpinionPosition[];
  unchanged: number;
  refused: RefusedEntry[];
}

export interface ExportImportResult {
  takes: TakeImportResult;
  positions: PositionImportResult;
  links: number;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

function textList(value: unknown, allowed: readonly string[]): string[] | string {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) return "is not a list";
  const wrong = value.find((item) => typeof item !== "string" || !allowed.includes(item));
  return wrong === undefined ? (value as string[]) : `holds ${String(wrong)}, which is not one of ${allowed.join(", ")}`;
}

type TakeCheck = { take: TakeBankEntry & Record<string, unknown> } | { reason: string };

/** One entry of an import file, checked field by field against TakeBankEntry. */
function readTakeEntry(entry: unknown): TakeCheck {
  if (!isPlainObject(entry)) return { reason: "is not an object" };
  const id = text(entry.id);
  if (id === null) return { reason: "has no id" };
  const words = text(entry.words);
  if (words === null) return { reason: `take ${id} has no words` };
  if (entry.speaker !== "Leon") return { reason: `take ${id}: speaker must be "Leon"` };
  const date = text(entry.date);
  if (date === null || !ISO_DATE.test(date)) return { reason: `take ${id}: date must be YYYY-MM-DD` };
  const sourceRef = text(entry.source_ref);
  if (sourceRef === null) return { reason: `take ${id} has no source_ref` };
  const sourceType = text(entry.source_type);
  if (sourceType === null || !(TAKE_SOURCE_TYPES as readonly string[]).includes(sourceType)) {
    return { reason: `take ${id}: source_type must be one of ${TAKE_SOURCE_TYPES.join(", ")}` };
  }
  const topic = text(entry.topic);
  if (topic === null) return { reason: `take ${id} has no topic` };
  const stance = text(entry.stance);
  if (stance === null) return { reason: `take ${id} has no stance` };
  if (!Number.isInteger(entry.heat) || (entry.heat as number) < 0 || (entry.heat as number) > 10) {
    return { reason: `take ${id}: heat must be a whole number from 0 to 10` };
  }
  const status = text(entry.status);
  if (status === null || !(TAKE_STATUSES as readonly string[]).includes(status)) {
    return { reason: `take ${id}: status must be one of ${TAKE_STATUSES.join(", ")}` };
  }
  const identities = textList(entry.identities, IDENTITIES);
  if (typeof identities === "string") return { reason: `take ${id}: identities ${identities}` };
  const categories = textList(entry.categories, TAKE_CATEGORIES);
  if (typeof categories === "string") return { reason: `take ${id}: categories ${categories}` };

  const extra: Record<string, unknown> = {};
  if (entry.pillar !== undefined) {
    if (typeof entry.pillar !== "string" || !["", "market", "organisation", "upkeep", "shop"].includes(entry.pillar)) {
      return { reason: `take ${id}: pillar must be market, organisation, upkeep or shop` };
    }
    extra.pillar = entry.pillar;
  }
  if (entry.tool !== undefined) {
    if (text(entry.tool) === null) return { reason: `take ${id}: tool must be a name` };
    extra.tool = entry.tool;
  }
  for (const key of ["kill_reason", "replaces"] as const) {
    if (entry[key] !== undefined && typeof entry[key] !== "string") {
      return { reason: `take ${id}: ${key} must be text` };
    }
  }

  return {
    take: {
      ...extra,
      id,
      words,
      speaker: "Leon",
      date,
      source_ref: sourceRef,
      source_type: sourceType as TakeBankEntry["source_type"],
      topic,
      stance,
      heat: entry.heat as number,
      status: status as TakeBankEntry["status"],
      ...(typeof entry.kill_reason === "string" ? { kill_reason: entry.kill_reason } : {}),
      ...(typeof entry.replaces === "string" ? { replaces: entry.replaces } : {}),
      identities: identities as TakeBankEntry["identities"],
      categories: categories as TakeBankEntry["categories"],
    },
  };
}

export async function importTakes(
  input: unknown,
  store: OpinionStore,
  options: { blocklist?: string[] } = {},
): Promise<TakeImportResult> {
  const blocklist = options.blocklist ?? [];
  if (!Array.isArray(input)) throw new Error("A take file is a JSON list of takes.");
  const result: TakeImportResult = { imported: [], unchanged: 0, refused: [] };

  for (const [index, entry] of input.entries()) {
    const checked = readTakeEntry(entry);
    if ("reason" in checked) {
      const rawId = isPlainObject(entry) ? text(entry.id) : null;
      result.refused.push({ id: rawId, index: index + 1, reason: checked.reason });
      continue;
    }
    const nameCheck = checkClientName([checked.take.words, checked.take.stance], blocklist);
    if (!nameCheck.pass) {
      result.refused.push({
        id: checked.take.id,
        index: index + 1,
        reason: `take ${checked.take.id} names a client on the blocklist`,
      });
      continue;
    }
    const existing = await store.getTake(checked.take.id);
    if (existing && JSON.stringify(existing) === JSON.stringify(checked.take)) {
      result.unchanged += 1;
      continue;
    }
    await store.saveTake(checked.take);
    result.imported.push(checked.take);
  }

  return result;
}

/** Reads the plain JSON files an export writes back into a store. */
export async function importOpinionExport(
  files: { takes: unknown; positions: unknown; links: unknown },
  store: OpinionStore,
  options: { blocklist?: string[] } = {},
): Promise<ExportImportResult> {
  const takes = await importTakes(files.takes, store, options);
  const positions: PositionImportResult = { imported: [], unchanged: 0, refused: [] };

  if (!Array.isArray(files.positions)) throw new Error("An export's positions file is a JSON list.");
  for (const [index, entry] of files.positions.entries()) {
    if (!isPlainObject(entry) || text(entry.id) === null) {
      positions.refused.push({ id: isPlainObject(entry) ? text(entry.id) : null, index: index + 1, reason: "is not a position" });
      continue;
    }
    const position = entry as unknown as OpinionPosition;
    const existing = await store.getPosition(position.id);
    if (existing && JSON.stringify(existing) === JSON.stringify(position)) {
      positions.unchanged += 1;
      continue;
    }
    await store.savePosition(position, { restore: true });
    positions.imported.push(position);
  }

  if (!Array.isArray(files.links)) throw new Error("An export's links file is a JSON list.");
  let links = 0;
  for (const entry of files.links as PositionTake[]) {
    await store.linkTake(entry.position_id, entry.take_id, entry.closeness);
    links += 1;
  }

  return { takes, positions, links };
}
