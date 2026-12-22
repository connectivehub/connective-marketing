// Call notes: Granola, Notion meeting notes.
export interface SourceDoc {
  id: string;
  startedAt: string;
  title?: string;
  /** Empty when the call is not usable: an adapter does not ask for those words. */
  transcript: string;
  speakers?: string[];
  /** The title holds "[use]" and does not mark the call off the record. */
  usable: boolean;
  offRecord?: boolean;
}

export interface SourceAdapter {
  readonly name: string;
  listSince(sinceIso: string): Promise<SourceDoc[]>;
  get(id: string): Promise<SourceDoc>;
}
