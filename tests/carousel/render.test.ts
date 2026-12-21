import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readPngSize } from "../../lib/carousel/png";
import { renderCarousel, SLIDE_HEIGHT, SLIDE_WIDTH, type CarouselDraft } from "../../lib/carousel/render";

const SAMPLE_DRAFT = JSON.parse(
  readFileSync(path.join(process.cwd(), "templates", "carousel", "sample-draft.json"), "utf8"),
) as CarouselDraft;

const RED_DOT =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==";

const TEST_TIMEOUT = 90_000;

function memoryStore() {
  const assets = new Map<string, { data: Uint8Array; mime: string; url: string }>();
  return {
    assets,
    async put(assetPath: string, data: Uint8Array, mime: string) {
      const url = `memory://assets/${assetPath}`;
      assets.set(assetPath, { data, mime, url });
      return { url, mime, kind: "image" as const, bytes: data.byteLength };
    },
  };
}

describe("carousel render of the sample draft (T09 done when: renders 6 PNGs from a sample draft)", () => {
  let store: ReturnType<typeof memoryStore>;
  let slides: Awaited<ReturnType<typeof renderCarousel>>;

  beforeAll(async () => {
    store = memoryStore();
    slides = await renderCarousel(SAMPLE_DRAFT, { store });
  }, TEST_TIMEOUT);

  it("writes one PNG per slide through the injected store", () => {
    expect(slides).toHaveLength(6);
    expect(store.assets.size).toBe(6);
    expect([...store.assets.keys()]).toEqual([
      "slide-01.png",
      "slide-02.png",
      "slide-03.png",
      "slide-04.png",
      "slide-05.png",
      "slide-06.png",
    ]);
    for (const asset of store.assets.values()) expect(asset.mime).toBe("image/png");
  });

  it("renders every slide at exactly 1080x1350 as the PNG header reports it", () => {
    expect([SLIDE_WIDTH, SLIDE_HEIGHT]).toEqual([1080, 1350]);
    for (const slide of slides) {
      const size = readPngSize(store.assets.get(slide.path)!.data);
      expect({ slide: slide.slide, ...size }).toEqual({ slide: slide.slide, width: 1080, height: 1350 });
    }
  });

  it("puts each slide's own text on that slide", () => {
    expect(slides.map((slide) => slide.text)).toMatchSnapshot();
    for (const slide of slides) {
      expect(slide.text).toContain(SAMPLE_DRAFT.slides[slide.slide - 1].text);
    }
  });

  it("hides the photo block on slides with no photo URL, as the data-none rule intends", () => {
    expect(slides.map((slide) => slide.photoVisible)).toEqual([false, false, false, false, false, false]);
  });

  it("treats a photo URL supplied by the stock picker as the visible photo block", async () => {
    const withPhoto = {
      slides: [{ text: "A slide with a photo.", photo_url: RED_DOT, photo_credit: "Photo: Studio Example" }],
    } satisfies CarouselDraft;
    const [slide] = await renderCarousel(withPhoto, { store: memoryStore() });
    expect(slide.photoVisible).toBe(true);
    expect(slide.text).toContain("Photo: Studio Example");
  }, TEST_TIMEOUT);
});

describe("carousel render escaping (T09: HTML-escape slot values)", () => {
  it("renders markup in a draft as text, not as markup", async () => {
    const draft = {
      slides: [
        { heading: "Cheap <build>", text: "Ask <em>who</em> maintains it & who pays." },
        { text: "Second <img src=x onerror=alert(1)> slide." },
      ],
    } satisfies CarouselDraft;
    const rendered = await renderCarousel(draft, { store: memoryStore() });
    expect(rendered[0].text).toBe("1/2 Cheap <build> Ask <em>who</em> maintains it & who pays.");
    expect(rendered[1].text).toBe("2/2 Second <img src=x onerror=alert(1)> slide.");
  }, TEST_TIMEOUT);
});

describe("carousel render network isolation (T09: the renderer makes no network request)", () => {
  let server: Server;
  let hits = 0;
  let photoUrl = "";

  beforeAll(async () => {
    server = createServer((_request, response) => {
      hits += 1;
      response.writeHead(200, { "content-type": "image/png" }).end();
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    if (address === null || typeof address === "string") throw new Error("test server has no port");
    photoUrl = `http://127.0.0.1:${address.port}/photo.png`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  });

  it("renders the slide but never lets its remote photo request leave the page", async () => {
    const draft = {
      slides: [{ text: "A slide with a remote photo.", photo_url: photoUrl }],
    } satisfies CarouselDraft;
    const [slide] = await renderCarousel(draft, { store: memoryStore() });
    expect(slide.width).toBe(1080);
    expect(slide.text).toBe("1/1 A slide with a remote photo.");
    expect(hits).toBe(0);
  }, TEST_TIMEOUT);
});
