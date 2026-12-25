// Makes a week's videos with Remotion. Runs wherever the private folder is, so nothing Leon
// hasn't approved ever reaches GitHub.

import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import chromium from "@sparticuz/chromium";
import { inside } from "../lib/week/files.ts";
import type { Week } from "../lib/week/types.ts";

const entryPoint = path.join(path.dirname(fileURLToPath(import.meta.url)), "src/index.ts");
const COMPOSITIONS = { infographic: "Infographic", drama: "Drama" } as const;

/** Remotion fetches its own browser, except on Linux, where one comes with npm. */
const browser = async (): Promise<string | null> => (process.platform === "linux" ? await chromium.executablePath() : null);

export async function buildVideos(folder: string, week: Week): Promise<void> {
  // Two posts can share a video. It's made once.
  const pieces = week.pieces.filter(
    ({ video }, index, all) => video !== undefined && all.findIndex((other) => other.video?.file === video.file) === index,
  );
  if (pieces.length === 0) return;
  // The week's folder is the public folder of the bundle, so a drama can name its clips.
  const serveUrl = await bundle({ entryPoint, publicDir: path.resolve(folder), webpackOverride: (config) => config });
  const browserExecutable = await browser();
  for (const { id, video } of pieces) {
    const outputLocation = inside(folder, video!.file);
    mkdirSync(path.dirname(outputLocation), { recursive: true });
    const inputProps = video!.props;
    const composition = await selectComposition({ serveUrl, id: COMPOSITIONS[video!.kind], inputProps, browserExecutable });
    await renderMedia({ serveUrl, composition, inputProps, codec: "h264", crf: 20, outputLocation, browserExecutable });
    console.log(`built    ${id} ${video!.file}, ${(composition.durationInFrames / composition.fps).toFixed(1)} seconds`);
  }
}
