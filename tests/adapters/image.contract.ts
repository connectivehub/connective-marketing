import { describe, expect, it } from "vitest";
import type { ImageAdapter, ImageRequest, ImageResult } from "../../src/adapters/image";
import { expectFailure, expectInvalidInput, expectNonEmptyName, useNoNetwork } from "./support";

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

const ALL_KINDS: ImageRequest["kind"][] = ["carousel_slide", "stock", "generated"];

// `kinds` are the requests the adapter answers. A vendor serves only some of them.
export function runImageContract(makeAdapter: ImageFactory, kinds: ImageRequest["kind"][] = ALL_KINDS): void {
  describe("ImageAdapter contract", () => {
    useNoNetwork();

    const served = BASE[kinds[0]];

    it("exposes a non-empty name (T01b: every adapter exposes readonly name)", () => {
      expectNonEmptyName(makeAdapter());
    });

    it.each(kinds)(
      "render returns an image MediaRef for a %s request (T01b: happy path returns the documented shape)",
      async (kind) => {
        const adapter = makeAdapter();
        expectImageResult(await adapter.render(BASE[kind]), adapter.name);
      },
    );

    it.each(ALL_KINDS.filter((kind) => !kinds.includes(kind)))(
      "refuses a %s request it does not serve as unsupported (T10: any other kind is refused)",
      async (kind) => {
        const adapter = makeAdapter();
        await expectFailure(() => adapter.render(BASE[kind]), "unsupported", adapter.name);
      },
    );

    it("rejects a zero width with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter();
      await expectInvalidInput(adapter, () => adapter.render({ ...served, width: 0 }));
    });

    it("rejects a non-integer height with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter();
      await expectInvalidInput(adapter, () => adapter.render({ ...served, height: 1350.5 }));
    });

    if (kinds.includes("stock")) {
      it("rejects a stock request with no query with invalid_input (T01b: invalid input yields AdapterError)", async () => {
        const adapter = makeAdapter();
        await expectInvalidInput(adapter, () => adapter.render({ ...BASE.stock, query: " " }));
      });
    }

    if (kinds.includes("generated")) {
      it('marks a "generated" render as aiGenerated (T01b: ImageResult.aiGenerated)', async () => {
        expect((await makeAdapter().render(BASE.generated)).aiGenerated).toBe(true);
      });

      it("rejects a generated request with no prompt with invalid_input (T01b: invalid input yields AdapterError)", async () => {
        const adapter = makeAdapter();
        await expectInvalidInput(adapter, () => adapter.render({ ...BASE.generated, prompt: undefined }));
      });
    }

    if (kinds.includes("carousel_slide")) {
      it("rejects a carousel slide with no template with invalid_input (T01b: invalid input yields AdapterError)", async () => {
        const adapter = makeAdapter();
        await expectInvalidInput(adapter, () => adapter.render({ ...CAROUSEL, template: undefined }));
      });
    }
  });
}
