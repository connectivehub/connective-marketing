import { FAKE_PROVIDER } from "../../src/adapters/providers/fake/common.ts";
import type { SourceAdapter, SourceDoc } from "../../src/adapters/source";
import type { SourceRecord } from "../schemas/types";
import { onlyUsable } from "./only-usable.ts";

// A real account's calls hold client names, and with no list none of them can be withheld,
// so nothing is asked of it until there is one.
export async function listCalls(
  source: SourceAdapter,
  since: string,
  blocklist: readonly string[],
): Promise<SourceDoc[]> {
  if (source.name !== FAKE_PROVIDER && blocklist.length === 0) {
    throw new Error(
      `GUARDRAIL_CLIENT_BLOCKLIST is blank. Set it before calls are read from ${source.name}.`,
    );
  }
  return source.listSince(since);
}

// Records keyed by meeting id. A meeting already saved is left as it is, so running twice
// over the same notes creates each source once.
export function captureSources(
  saved: ReadonlyMap<string, SourceRecord>,
  docs: readonly SourceDoc[],
): Map<string, SourceRecord> {
  const records = new Map(saved);
  for (const doc of onlyUsable(docs)) {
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
