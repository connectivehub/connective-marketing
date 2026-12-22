// A stand-in embedder for unit tests: no model, no download, no network. It
// spreads a text's characters into a fixed number of buckets, so the same text
// always gives the same vector and texts that share no letters stay apart.

import { withPrefix, type Embedder, type EmbedKind } from "./types.ts";

export const FAKE_MODEL = "fake";
export const FAKE_SIZE = 32;

function bucketOf(codePoint: number): number {
  return (codePoint * 2654435761) % FAKE_SIZE;
}

export function fakeVector(text: string): number[] {
  const vector = new Array<number>(FAKE_SIZE).fill(0);
  for (const character of text.toLowerCase()) {
    vector[bucketOf(character.codePointAt(0) ?? 0)] += 1;
  }
  const length = Math.hypot(...vector);
  return length === 0 ? vector : vector.map((value) => value / length);
}

export function createFakeEmbedder(): Embedder {
  return {
    model: FAKE_MODEL,
    size: FAKE_SIZE,
    async embed(texts: string[], kind: EmbedKind): Promise<number[][]> {
      return texts.map((text) => fakeVector(withPrefix(text, kind)));
    },
  };
}
