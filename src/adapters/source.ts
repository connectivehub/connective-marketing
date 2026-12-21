// Call notes: Granola, Notion meeting notes.
export interface SourceDoc {
  id: string;
  startedAt: string;
  title?: string;
  transcript: string;
  speakers?: string[];
  offRecord?: boolean;
}

export interface SourceAdapter {
  readonly name: string;
  listSince(sinceIso: string): Promise<SourceDoc[]>;
  get(id: string): Promise<SourceDoc>;
}
