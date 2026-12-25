import { readFileSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { readPngSize } from "../../lib/carousel/png";
import { renderCarousel, SLIDE_HEIGHT, SLIDE_WIDTH, type CarouselAssetStore, type CarouselDraft } from "../../lib/carousel/render";
import type { CarouselSlide } from "../../lib/carousel/template";

const SAMPLE_DRAFT = JSON.parse(
  readFileSync(path.join(process.cwd(), "templates", "carousel", "sample-draft.json"), "utf8"),
) as CarouselDraft;

const RED_DOT =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==";

const TEST_TIMEOUT = 90_000;

function slide(overrides: Partial<CarouselSlide> & { text: string }): CarouselSlide {
  return { heading: "", photo_query: "", ...overrides };
}

function fakeStore() {
  const store: CarouselAssetStore = {
    put: async (assetPath, data, mime) => ({ url: `memory://${assetPath}`, mime, kind: "image", bytes: data.byteLength }),
  };
  const put = vi.spyOn(store, "put");
  return { store, put };
}

describe("carousel render of the sample draft (T09 done when: renders 6 PNGs from a sample draft)", () => {
  let put: ReturnType<typeof fakeStore>["put"];
  let slides: Awaited<ReturnType<typeof renderCarousel>>;

  beforeAll(async () => {
    const fake = fakeStore();
    put = fake.put;
    slides = await renderCarousel(SAMPLE_DRAFT, { store: fake.store });
  }, TEST_TIMEOUT);

  it("writes one PNG per slide through the asset store adapter", () => {
    expect(slides).toHaveLength(6);
    expect(put.mock.calls.map(([assetPath, , mime]) => [assetPath, mime])).toEqual([
      ["slide-01.png", "image/png"],
      ["slide-02.png", "image/png"],
      ["slide-03.png", "image/png"],
      ["slide-04.png", "image/png"],
      ["slide-05.png", "image/png"],
      ["slide-06.png", "image/png"],
    ]);
    for (const rendered of slides) expect(rendered.ref).toMatchObject({ mime: "image/png", kind: "image" });
  });

  it("renders every slide at exactly 1080x1350 as the PNG header reports it", () => {
    expect([SLIDE_WIDTH, SLIDE_HEIGHT]).toEqual([1080, 1350]);
    const written = new Map(put.mock.calls.map(([assetPath, data]) => [assetPath, data]));
    for (const rendered of slides) {
      const size = readPngSize(written.get(rendered.path)!);
      expect({ slide: rendered.slide, ...size }).toEqual({ slide: rendered.slide, width: 1080, height: 1350 });
    }
  });

  it("puts each slide's own text on that slide", () => {
    expect(slides.map((rendered) => rendered.text)).toMatchSnapshot();
    for (const rendered of slides) {
      expect(rendered.text).toContain(SAMPLE_DRAFT.slides[rendered.slide - 1].text);
    }
  });

  it("hides the photo block on slides with no photo URL, as the data-none rule intends", () => {
    expect(slides.map((rendered) => rendered.photoVisible)).toEqual([false, false, false, false, false, false]);
  });

  it("paints the photo block when the slide carries an inline image and a credit", async () => {
    const draft: CarouselDraft = {
      slides: [slide({ text: "A slide with a photo.", photo_url: RED_DOT, photo_credit: "Photo: Studio Example" })],
    };
    const [rendered] = await renderCarousel(draft, { store: fakeStore().store });
    expect(rendered.photoVisible).toBe(true);
    expect(rendered.text).toContain("Photo: Studio Example");
  }, TEST_TIMEOUT);
});

describe("carousel render escaping (T09: HTML-escape slot values)", () => {
  it("renders markup in a draft as text, not as markup", async () => {
    const draft: CarouselDraft = {
      slides: [
        slide({ heading: "Cheap <build>", text: "Ask <em>who</em> maintains it & who pays." }),
        slide({ text: "Second <img src=x onerror=alert(1)> slide." }),
      ],
    };
    const rendered = await renderCarousel(draft, { store: fakeStore().store });
    expect(rendered[0].text).toBe("1/2 Cheap <build> Ask <em>who</em> maintains it & who pays.");
    expect(rendered[1].text).toBe("2/2 Second <img src=x onerror=alert(1)> slide.");
  }, TEST_TIMEOUT);

  it("keeps braces in slide copy literal rather than substituting them again", async () => {
    const draft: CarouselDraft = {
      slides: [slide({ text: "Save {{this}} for your next quote, says {{signoff}}.", signoff: "TK Ong" })],
    };
    const [rendered] = await renderCarousel(draft, { store: fakeStore().store });
    expect(rendered.text).toBe("1/1 Save {{this}} for your next quote, says {{signoff}}. TK Ong");
  }, TEST_TIMEOUT);
});

describe("carousel render refusals (T09: refuse rather than render something wrong)", () => {
  it("refuses a remote photo URL instead of rendering an empty grey box, and names the slide", async () => {
    const fake = fakeStore();
    const draft: CarouselDraft = {
      slides: [slide({ text: "First slide." }), slide({ text: "Second.", photo_url: "https://images.example.test/x.jpg" })],
    };
    await expect(renderCarousel(draft, { store: fake.store })).rejects.toThrow(
      "slide 2: photo_url must be an inline \"data:image/…\" URL",
    );
    expect(fake.put.mock.calls.map(([assetPath]) => assetPath)).toEqual(["slide-01.png"]);
  }, TEST_TIMEOUT);

  it("refuses copy that only fits by squashing the photo, and stores nothing", async () => {
    const copy = [
      "The trouble starts six months later.",
      "Things break when nobody is looking.",
      "The cheap build gets expensive fast.",
      "Ask who maintains this in month six.",
      "Ask who answers the call at midnight.",
    ];
    const text = Array.from({ length: 14 }, (_, index) => copy[index % copy.length]).join(" ");
    const draft = (photo: boolean): CarouselDraft => ({
      slides: [slide({ heading: "Who looks after it?", text, ...(photo ? { photo_url: RED_DOT } : {}) })],
    });

    const bare = fakeStore();
    const [withoutPhoto] = await renderCarousel(draft(false), { store: bare.store });
    expect(withoutPhoto).toMatchObject({ width: 1080, height: 1350 });

    const fake = fakeStore();
    await expect(renderCarousel(draft(true), { store: fake.store })).rejects.toThrow(
      "slide 1 does not fit 1080x1350",
    );
    expect(fake.put).not.toHaveBeenCalled();
  }, TEST_TIMEOUT);

  it("refuses a slide whose text does not fit 1080x1350, and names the slide", async () => {
    const fake = fakeStore();
    const draft: CarouselDraft = {
      slides: [slide({ text: "The trouble starts six months later. ".repeat(120) })],
    };
    await expect(renderCarousel(draft, { store: fake.store })).rejects.toThrow(
      "slide 1 does not fit 1080x1350",
    );
    expect(fake.put).not.toHaveBeenCalled();
  }, TEST_TIMEOUT);
});

describe("carousel render network isolation (T09: the renderer makes no network request)", () => {
  let server: Server;
  let templateDir = "";
  let templatePath = "";
  let hits = 0;

  beforeAll(async () => {
    server = createServer((_request, response) => {
      hits += 1;
      response.writeHead(200, { "content-type": "image/png" }).end();
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    if (address === null || typeof address === "string") throw new Error("test server has no port");

    templateDir = await mkdtemp(path.join(os.tmpdir(), "carousel-template-"));
    templatePath = path.join(templateDir, "index.html");
    await writeFile(
      templatePath,
      `<!doctype html><html><head><meta charset="utf-8"><style>
body { margin:0; width:1080px; height:1350px; }
.slide { width:1080px; height:1350px; }
img { width:200px; height:200px; }
</style></head><body><section class="slide">
<img src="http://127.0.0.1:${address.port}/photo.png" alt="">
<p>{{text}}</p>
</section></body></html>`,
    );
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
    if (templateDir) await rm(templateDir, { recursive: true, force: true });
  });

  it("renders a page that asks a server for an image without ever letting the request out", async () => {
    const rendered = await renderCarousel(
      { slides: [slide({ text: "A slide whose template wants a remote image." })] },
      { store: fakeStore().store, templatePath },
    );
    expect(rendered[0]).toMatchObject({ width: 1080, height: 1350 });
    expect(rendered[0].text).toBe("A slide whose template wants a remote image.");
    expect(hits).toBe(0);
  }, TEST_TIMEOUT);
});
