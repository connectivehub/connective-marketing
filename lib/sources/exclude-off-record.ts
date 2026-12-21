import type { SourceDoc } from "../../src/adapters/source";

// capture-sources runs this before saving, so an off-record call is never stored.
export function excludeOffRecord(docs: readonly SourceDoc[]): SourceDoc[] {
  return docs.filter((doc) => doc.offRecord !== true);
}
