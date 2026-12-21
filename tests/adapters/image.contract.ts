import { describe, expect, it } from "vitest";
import type { ImageAdapter, ImageRequest, ImageResult } from "../../src/adapters/image";
import { expectInvalidInput, expectNonEmptyName, useNoNetwork } from "./support";

const CAROUSEL: ImageRequest = {
  kind: "carousel_slide",
  template: "carousel-default",
  slots: { headline: "A calm headline" },
  width: 1080,
  height: 1350,
};

const BASE: Record<ImageRequest["kind"], ImageRequest> = {
  carousel_slide: CAROUSEL,
  stock: { kind: "stock", query: "city skyline at dusk", width: 1080, height: 1350 },
  generated: { kind: "generated", prompt: "an abstract orange field", width: 1080, height: 1350 },
};

export type ImageFactory = () => ImageAdapter;

function expectImageResult(result: ImageResult, provider: string): void {
  expect(typeof result.media.url).toBe("string");
  expect(result.media.url.trim().length).toBeGreaterThan(0);
  expect(result.media.kind).toBe("image");
  expect(result.media.mime.startsWith("image/")).toBe(true);
  expect(typeof result.aiGenerated).toBe("boolean");
  expect(result.provider).toBe(provider);
}

export function runImageContract(makeAdapter: ImageFactory): void {
  describe("ImageAdapter contract", () => {
    useNoNetwork();

    it("exposes a non-empty name (T01b: every adapter exposes readonly name)", () => {
      expectNonEmptyName(makeAdapter());
    });

    it.each(["carousel_slide", "stock", "generated"] as const)(
      "render returns an image MediaRef for a %s request (T01b: happy path returns the documented shape)",
      async (kind) => {
        const adapter = makeAdapter();
        expectImageResult(await adapter.render(BASE[kind]), adapter.name);
      },
    );

    it('marks a "generated" render as aiGenerated (T01b: ImageResult.aiGenerated)', async () => {
      expect((await makeAdapter().render(BASE.generated)).aiGenerated).toBe(true);
    });

    it("rejects a zero width with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter();
      await expectInvalidInput(adapter, () => adapter.render({ ...CAROUSEL, width: 0 }));
    });

    it("rejects a non-integer height with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter();
      await expectInvalidInput(adapter, () => adapter.render({ ...CAROUSEL, height: 1350.5 }));
    });

    it("rejects a stock request with no query with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter();
      await expectInvalidInput(adapter, () => adapter.render({ ...BASE.stock, query: " " }));
    });

    it("rejects a generated request with no prompt with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter();
      await expectInvalidInput(adapter, () => adapter.render({ ...BASE.generated, prompt: undefined }));
    });

    it("rejects a carousel slide with no template with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter();
      await expectInvalidInput(adapter, () => adapter.render({ ...CAROUSEL, template: undefined }));
    });
  });
}
