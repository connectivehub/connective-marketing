// Makes a week's videos: with video/reel/reel.py where a piece has a script, and with Remotion for the rest. Runs wherever the private folder is, so nothing Leon
// hasn't approved ever reaches GitHub.

import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { inside } from "../lib/week/files.ts";
import type { Piece, Week } from "../lib/week/types.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const entryPoint = path.join(here, "src/index.ts");
const COMPOSITIONS = { infographic: "Infographic", drama: "Drama" } as const;

/** Remotion fetches its own browser, except on Linux, where one comes with npm. */
const browser = async (): Promise<string | null> =>
  process.platform === "linux" ? await (await import("@sparticuz/chromium")).default.executablePath() : null;

export async function buildVideos(folder: string, week: Week): Promise<void> {
  // Two posts can share a video. It's made once.
  const pieces = week.pieces.filter(
    ({ video }, index, all) => video !== undefined && all.findIndex((other) => other.video?.file === video.file) === index,
  );
  for (const { video } of pieces.filter(({ video }) => video!.script !== undefined)) {
    const out = inside(folder, video!.file);
    mkdirSync(path.dirname(out), { recursive: true });
    execFileSync("python3", [path.join(here, "reel/reel.py"), inside(folder, video!.script!), out], { stdio: "inherit" });
  }
  for (const { video } of pieces.filter(({ video }) => video!.storyboard !== undefined)) {
    const { render } = await import("./reel-build.ts");
    await render(path.dirname(inside(folder, video!.storyboard!)), inside(folder, video!.file));
  }
  await buildWithRemotion(folder, pieces.filter(({ video }) => video!.script === undefined && video!.storyboard === undefined));
}

// Loaded only when a piece needs it, so a week of scripts builds with nothing installed.
async function buildWithRemotion(folder: string, pieces: Piece[]): Promise<void> {
  if (pieces.length === 0) return;
  const { bundle } = await import("@remotion/bundler");
  const { renderMedia, selectComposition } = await import("@remotion/renderer");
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
