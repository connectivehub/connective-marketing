import { describe, expect, it } from "vitest";
import type { ImageRequest } from "../../src/adapters/image";
import { FakeImageAdapter } from "../../src/adapters/providers/fake/image";
import { adapterErrorFrom, useNoNetwork } from "./support";
import { runImageContract } from "./image.contract";

runImageContract(() => new FakeImageAdapter());

const GENERATED: ImageRequest = {
  kind: "generated",
  prompt: "an abstract orange field",
  width: 1080,
  height: 1350,
};
const STOCK: ImageRequest = { kind: "stock", query: "city skyline at dusk", width: 1080, height: 1350 };

describe("fake image adapter (T01b: fake implementations)", () => {
  useNoNetwork();

  it("labels a generated image as AI and a stock image as not (T01b: ImageResult.aiGenerated)", async () => {
    const adapter = new FakeImageAdapter();
    expect((await adapter.render(GENERATED)).aiGenerated).toBe(true);
    expect((await adapter.render(STOCK)).aiGenerated).toBe(false);
  });

  it("credits a stock image (T01b: ImageResult.credit)", async () => {
    expect((await new FakeImageAdapter().render(STOCK)).credit).toBe("fake credit");
  });

  it("records every render with its request (T01b: records its calls so tests can assert on them)", async () => {
    const adapter = new FakeImageAdapter();
    await adapter.render(GENERATED);
    expect(adapter.calls).toEqual([{ method: "render", input: GENERATED }]);
  });

  it("gives the same url for the same request (T01b: deterministic)", async () => {
    const first = await new FakeImageAdapter().render(GENERATED);
    const second = await new FakeImageAdapter().render(GENERATED);
    expect(second.media.url).toBe(first.media.url);
  });

  it("fails with the seeded AdapterError and keeps its retryable flag (T01b: can be told to fail with a given AdapterError)", async () => {
    const adapter = new FakeImageAdapter();
    adapter.failWith = { provider: "fake", code: "auth", message: "no key", retryable: false };
    const error = await adapterErrorFrom(() => adapter.render(GENERATED));
    expect(error.code).toBe("auth");
    expect(error.retryable).toBe(false);
  });
});
