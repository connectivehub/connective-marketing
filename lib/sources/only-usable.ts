import type { SourceDoc } from "../../src/adapters/source";

// Every place a call comes in filters through this before saving or reading it, so only a
// call Leon marked is kept.
export function onlyUsable(docs: readonly SourceDoc[]): SourceDoc[] {
  return docs.filter((doc) => doc.usable);
}
