import { describe, expect, it } from "vitest";
import { FakeAssetStoreAdapter } from "../../src/adapters/providers/fake/asset-store";
import { adapterErrorFrom, useNoNetwork } from "./support";
import { runAssetStoreContract } from "./asset-store.contract";

runAssetStoreContract(() => new FakeAssetStoreAdapter());

const PNG = new Uint8Array([137, 80, 78, 71]);
const BIGGER_PNG = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

describe("fake asset store adapter (T01b: fake implementations)", () => {
  useNoNetwork();

  it("returns a stable memory:// url for the stored path (T01b: fake asset store)", async () => {
    const ref = await new FakeAssetStoreAdapter().put("drafts/post-1/slide-1.png", PNG, "image/png");
    expect(ref.url).toBe("memory://drafts/post-1/slide-1.png");
  });

  it("replaces the bytes when the same path is written again, keeping the url (T01b: fake asset store)", async () => {
    const adapter = new FakeAssetStoreAdapter();
    const first = await adapter.put("drafts/post-1/slide-1.png", PNG, "image/png");
    const second = await adapter.put("drafts/post-1/slide-1.png", BIGGER_PNG, "image/png");
    expect(second.url).toBe(first.url);
    expect(second.bytes).toBe(8);
  });

  it("records every put and getPublicUrl call (T01b: records its calls so tests can assert on them)", async () => {
    const adapter = new FakeAssetStoreAdapter();
    const ref = await adapter.put("drafts/post-2/slide-1.png", PNG, "image/png");
    await adapter.getPublicUrl(ref);
    expect(adapter.calls.map((call) => call.method)).toEqual(["put", "getPublicUrl"]);
    expect(adapter.calls[0].input).toEqual({ path: "drafts/post-2/slide-1.png", mime: "image/png", bytes: 4 });
  });

  it("fails with the seeded AdapterError and keeps its retryable flag (T01b: can be told to fail with a given AdapterError)", async () => {
    const adapter = new FakeAssetStoreAdapter();
    adapter.failWith = { provider: "fake", code: "auth", message: "no drive token", retryable: false };
    const error = await adapterErrorFrom(() => adapter.put("drafts/post-3/slide-1.png", PNG, "image/png"));
    expect(error.code).toBe("auth");
    expect(error.retryable).toBe(false);
  });
});
