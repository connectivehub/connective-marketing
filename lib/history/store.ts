// The narrow store the importer writes through. A Notion-backed store can
// replace the in-memory one without touching the importer or its tests.

import type { HistoryPost } from "../schemas/types.ts";

export interface HistoryStore {
  all(): readonly HistoryPost[];
  /** Adds one record. Callers check for duplicates; the store does not. */
  add(post: HistoryPost): void;
}

export class InMemoryHistoryStore implements HistoryStore {
  private readonly posts: HistoryPost[] = [];

  all(): readonly HistoryPost[] {
    return this.posts.map((post) => ({ ...post }));
  }

  add(post: HistoryPost): void {
    this.posts.push({ ...post });
  }
}
