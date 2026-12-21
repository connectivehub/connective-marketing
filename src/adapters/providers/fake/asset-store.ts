import type { AssetStoreAdapter } from "../../asset-store";
import type { MediaRef } from "../../types";
import { FAKE_PROVIDER, FakeBase, invalidInput } from "./common";

const KINDS: Record<string, MediaRef["kind"]> = { image: "image", video: "video", audio: "audio" };

export class FakeAssetStoreAdapter extends FakeBase implements AssetStoreAdapter {
  readonly name = FAKE_PROVIDER;
  private readonly objects = new Map<string, { data: Uint8Array; mime: string }>();

  // Writing the same path again replaces the bytes and returns the same URL.
  async put(path: string, data: Uint8Array, mime: string): Promise<MediaRef> {
    this.enter("put", { path, mime, bytes: data.byteLength });
    if (path.trim() === "" || path.startsWith("/")) {
      throw invalidInput(`path "${path}" must be relative and not empty`);
    }
    const kind = KINDS[mime.split("/")[0]];
    if (!kind) throw invalidInput(`mime "${mime}" is not an image, video or audio type`);
    this.objects.set(path, { data: new Uint8Array(data), mime });
    return { url: `memory://${path}`, mime, kind, bytes: data.byteLength };
  }

  async getPublicUrl(ref: MediaRef): Promise<string> {
    this.enter("getPublicUrl", ref);
    const stored = [...this.objects.keys()].some((path) => `memory://${path}` === ref.url);
    if (!stored) throw invalidInput(`no stored asset at ${ref.url}`);
    return ref.url;
  }
}
