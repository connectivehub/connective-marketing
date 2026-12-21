import type { SourceDoc } from "../../src/adapters/source";
import type { SourceRecord } from "../schemas/notion-databases";
import { excludeOffRecord } from "./exclude-off-record.ts";

// Records keyed by meeting id. A meeting already saved is left as it is, so running twice
// over the same notes creates each source once.
export function captureSources(
  saved: ReadonlyMap<string, SourceRecord>,
  docs: readonly SourceDoc[],
): Map<string, SourceRecord> {
  const records = new Map(saved);
  for (const doc of excludeOffRecord(docs)) {
    if (records.has(doc.id)) continue;
    records.set(doc.id, {
      id: `source-${doc.id}`,
      title: doc.title ?? "Untitled call",
      meeting_id: doc.id,
      started_at: doc.startedAt,
      off_record: false,
    });
  }
  return records;
}
