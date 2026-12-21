import type { MediaRef } from "./types";

// Publishers need a fetchable URL, so every stored asset has one.
export interface AssetStoreAdapter {
  readonly name: string;
  put(path: string, data: Uint8Array, mime: string): Promise<MediaRef>;
  getPublicUrl(ref: MediaRef): Promise<string>;
}
