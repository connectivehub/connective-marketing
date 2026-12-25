// Renders one Draft's slides[] through templates/carousel/index.html to PNG
// (T09). Chromium is the renderer; assets leave through the injected asset
// store, so nothing here knows where files are kept.

import { readFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import { readPngSize, SLIDE_HEIGHT, SLIDE_WIDTH } from "./png";
import { photoUrl, slideHtml, type CarouselDraft } from "./template";

export { SLIDE_HEIGHT, SLIDE_WIDTH };
export type { CarouselDraft, CarouselSlide } from "./template";

export interface MediaRef {
  url: string;
  mime: string;
  kind: "image" | "video" | "audio";
  bytes?: number;
}

export interface CarouselAssetStore {
  put(path: string, data: Uint8Array, mime: string): Promise<MediaRef>;
}

export interface RenderedSlide {
  slide: number;
  path: string;
  ref: MediaRef;
  width: number;
  height: number;
  text: string;
  photoVisible: boolean;
}

export interface RenderCarouselOptions {
  store: CarouselAssetStore;
  keyPrefix?: string;
  templatePath?: string;
}

export const DEFAULT_TEMPLATE_PATH = path.join("templates", "carousel", "index.html");

export async function renderCarousel(
  draft: CarouselDraft,
  options: RenderCarouselOptions,
): Promise<RenderedSlide[]> {
  const slides = draft.slides ?? [];
  if (slides.length === 0) {
    throw new Error("a carousel render needs at least one slide");
  }

  const template = await readFile(options.templatePath ?? DEFAULT_TEMPLATE_PATH, "utf8");
  const keyPrefix = (options.keyPrefix ?? "").replace(/^\/+|\/+$/g, "");
  const browser = await chromium.launch({ headless: true });
  const rendered: RenderedSlide[] = [];

  try {
    const page = await browser.newPage({
      viewport: { width: SLIDE_WIDTH, height: SLIDE_HEIGHT },
      deviceScaleFactor: 1,
    });
    // T09: the renderer makes no network request. Whatever the page asks for,
    // it never leaves the machine.
    await page.route("**/*", (route) => route.abort());

    for (const [index, slide] of slides.entries()) {
      const slideNumber = index + 1;
      const inlinePhoto = photoUrl(slide, slideNumber);
      await page.setContent(slideHtml(template, slide, index, slides.length), { waitUntil: "load" });
      await page.evaluate((hidePhoto) => {
        const photo = document.querySelector<HTMLElement>(".photo");
        if (!photo) return;
        if (hidePhoto) photo.setAttribute("data-none", "");
        // The photo is a flex item, so it would shrink to make long copy fit and
        // hide the overflow from the fit check below. Keep its template height.
        photo.style.flexShrink = "0";
      }, inlinePhoto === "");

      const measured = await page.evaluate(() => {
        const element = document.querySelector(".slide");
        if (!element) return null;
        return { width: element.scrollWidth, height: element.scrollHeight };
      });
      if (!measured) throw new Error("carousel template has no .slide element");
      if (measured.width > SLIDE_WIDTH || measured.height > SLIDE_HEIGHT) {
        throw new Error(
          `slide ${slideNumber} does not fit ${SLIDE_WIDTH}x${SLIDE_HEIGHT}: content needs ${measured.width}x${measured.height}, so shorten the text`,
        );
      }

      const element = await page.$(".slide");
      if (!element) throw new Error("carousel template has no .slide element");
      const png = new Uint8Array(await element.screenshot({ type: "png" }));
      const { width, height } = readPngSize(png);
      if (width !== SLIDE_WIDTH || height !== SLIDE_HEIGHT) {
        throw new Error(`slide ${slideNumber} rendered at ${width}x${height}, expected ${SLIDE_WIDTH}x${SLIDE_HEIGHT}`);
      }

      const snapshot = await page.evaluate(() => {
        const slideElement = document.querySelector(".slide");
        const photo = document.querySelector(".photo");
        return {
          text: (slideElement?.textContent ?? "").replace(/\s+/g, " ").trim(),
          photoVisible: photo ? getComputedStyle(photo).display !== "none" : false,
        };
      });

      const assetPath = `${keyPrefix ? `${keyPrefix}/` : ""}slide-${String(slideNumber).padStart(2, "0")}.png`;
      const ref = await options.store.put(assetPath, png, "image/png");
      rendered.push({
        slide: slideNumber,
        path: assetPath,
        ref,
        width,
        height,
        text: snapshot.text,
        photoVisible: snapshot.photoVisible,
      });
    }
  } finally {
    await browser.close();
  }

  return rendered;
}
