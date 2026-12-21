// npm run render:carousel — renders templates/carousel/sample-draft.json into renders/.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { renderCarousel, type CarouselAssetStore, type CarouselDraft } from "../lib/carousel/render";

const OUT_DIR = path.resolve("renders");
const SAMPLE_DRAFT = path.resolve("templates", "carousel", "sample-draft.json");

// The store the renderer gets here writes to disk; the pipeline plugs the real
// AssetStoreAdapter into the same shape.
const diskStore: CarouselAssetStore = {
  async put(assetPath, data, mime) {
    const file = path.join(OUT_DIR, assetPath);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, data);
    return { url: file, mime, kind: "image" as const, bytes: data.byteLength };
  },
};

const draft = JSON.parse(await readFile(SAMPLE_DRAFT, "utf8")) as CarouselDraft;
const slides = await renderCarousel(draft, { store: diskStore });

for (const slide of slides) {
  console.log(`${slide.path}  ${slide.width}x${slide.height}  ${slide.ref.bytes} bytes`);
}
console.log(`rendered ${slides.length} slide(s) into ${OUT_DIR}`);
