import { describe, expect, it } from "vitest";
import type { AssetStoreAdapter } from "../../src/adapters/asset-store";
import type { MediaRef } from "../../src/adapters/types";
import { expectInvalidInput, expectNonEmptyName, useNoNetwork } from "./support";

const PNG = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
const MP3 = new Uint8Array([73, 68, 51, 4, 0, 0, 0, 0]);

export type AssetStoreFactory = () => AssetStoreAdapter;

export function runAssetStoreContract(makeAdapter: AssetStoreFactory): void {
  describe("AssetStoreAdapter contract", () => {
    useNoNetwork();

    it("exposes a non-empty name (T01b: every adapter exposes readonly name)", () => {
      expectNonEmptyName(makeAdapter());
    });

    it("put returns a MediaRef that describes the stored bytes (T01b: happy path returns the documented shape)", async () => {
      const adapter = makeAdapter();
      const ref = await adapter.put("drafts/post-1/slide-1.png", PNG, "image/png");
      expect(ref.url.trim().length).toBeGreaterThan(0);
      expect(ref.mime).toBe("image/png");
      expect(ref.kind).toBe("image");
      expect(ref.bytes).toBe(PNG.byteLength);
    });

    it("put derives kind from the mime family (T01b: MediaRef.kind)", async () => {
      const adapter = makeAdapter();
      expect((await adapter.put("drafts/post-1/clip.mp3", MP3, "audio/mpeg")).kind).toBe("audio");
      expect((await adapter.put("drafts/post-1/clip.mp4", MP3, "video/mp4")).kind).toBe("video");
    });

    it("put to the same path twice is idempotent: same url, same bytes (T01b: idempotency where the interface implies it)", async () => {
      const adapter = makeAdapter();
      const first = await adapter.put("drafts/post-2/slide-1.png", PNG, "image/png");
      const second = await adapter.put("drafts/post-2/slide-1.png", PNG, "image/png");
      expect(second.url).toBe(first.url);
      expect(second.bytes).toBe(first.bytes);
    });

    it("put to two different paths gives two different urls (T01b: one MediaRef per stored asset)", async () => {
      const adapter = makeAdapter();
      const first = await adapter.put("drafts/post-3/a.png", PNG, "image/png");
      const second = await adapter.put("drafts/post-3/b.png", PNG, "image/png");
      expect(second.url).not.toBe(first.url);
    });

    it("getPublicUrl returns the same fetchable url twice for a stored asset (T01b: publishers need a fetchable URL)", async () => {
      const adapter = makeAdapter();
      const ref = await adapter.put("drafts/post-4/slide-1.png", PNG, "image/png");
      const first = await adapter.getPublicUrl(ref);
      const second = await adapter.getPublicUrl(ref);
      expect(typeof first).toBe("string");
      expect(first.trim().length).toBeGreaterThan(0);
      expect(second).toBe(first);
    });

    it("rejects an empty path with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter();
      await expectInvalidInput(adapter, () => adapter.put("  ", PNG, "image/png"));
    });

    it("rejects a mime outside image, video and audio with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter();
      await expectInvalidInput(adapter, () => adapter.put("drafts/post-5/notes.json", PNG, "application/json"));
    });

    it("rejects getPublicUrl for an asset it never stored (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter();
      const unknown: MediaRef = { url: "https://example.test/never-stored.png", mime: "image/png", kind: "image" };
      await expectInvalidInput(adapter, () => adapter.getPublicUrl(unknown));
    });
  });
}
