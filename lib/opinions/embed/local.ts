// The real embedder: a small multilingual model that runs on this machine, with
// nothing sent anywhere and no key to hold. @huggingface/transformers is loaded
// only inside the first embed() call, so importing this file, running the app or
// running the tests never downloads the model.

import { withPrefix, type Embedder, type EmbedKind } from "./types.ts";

export const LOCAL_MODEL = "Xenova/multilingual-e5-small";
export const LOCAL_SIZE = 384;

type FeatureExtractor = (
  texts: string[],
  options: { pooling: "mean"; normalize: boolean },
) => Promise<{ tolist(): number[][] }>;

export function createLocalEmbedder(model: string = LOCAL_MODEL): Embedder {
  let loading: Promise<FeatureExtractor> | null = null;

  async function load(): Promise<FeatureExtractor> {
    const { pipeline } = await import("@huggingface/transformers");
    return (await pipeline("feature-extraction", model)) as unknown as FeatureExtractor;
  }

  return {
    model,
    size: LOCAL_SIZE,
    async embed(texts: string[], kind: EmbedKind): Promise<number[][]> {
      if (texts.length === 0) return [];
      loading ??= load();
      const extract = await loading;
      const output = await extract(
        texts.map((text) => withPrefix(text, kind)),
        { pooling: "mean", normalize: true },
      );
      return output.tolist();
    },
  };
}
