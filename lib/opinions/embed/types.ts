// Meaning, not shared words: one interface that turns a list of texts into a
// list of number vectors. E5 models expect a prefix that says which side of a
// comparison the text is on, so callers pass the kind and the embedder adds it.

/** `query` is a question someone asked; `passage` is a take or a position. */
export type EmbedKind = "query" | "passage";

export interface Embedder {
  /** The model that made the vectors, kept beside them so a change is noticed. */
  readonly model: string;
  /** How many numbers each vector holds. */
  readonly size: number;
  embed(texts: string[], kind: EmbedKind): Promise<number[][]>;
}

/** The prefix E5 models were trained with, so every embedder applies it the same way. */
export function withPrefix(text: string, kind: EmbedKind): string {
  return `${kind}: ${text}`;
}
