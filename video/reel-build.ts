// Draws one Reel from its folder: storyboard.json and scenes.tsx, with cues.json and voice.wav if they're there.
// The folder is private, so nothing about the piece is read from or written to this repo.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import type { Storyboard } from "../lib/reels/check.ts";
import { framesToCompare, leftovers } from "../lib/reels/leftovers.ts";
import { effectsWithFiles, type FileCue } from "../lib/reels/sound.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = <T>(file: string, none: T): T => (existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as T) : none);
const ffmpeg = (...args: string[]) => execFileSync("ffmpeg", ["-v", "error", "-y", ...args], { stdio: "inherit" });

const browser = async (): Promise<string | null> =>
  process.env.REEL_BROWSER ?? (process.platform === "linux" ? await (await import("@sparticuz/chromium")).default.executablePath() : null);

async function open(folder: string, safeBox = false) {
  const dir = path.resolve(folder);
  const board = JSON.parse(readFileSync(path.join(dir, "storyboard.json"), "utf8")) as Storyboard;
  const audio: string[] = [];
  const cuesPath = path.join(dir, "cues.json");
  const sfxCuesPath = path.join(dir, "sfx-cues.json");
  if (existsSync(cuesPath) || existsSync(sfxCuesPath)) {
    const cues = read(cuesPath, [] as Parameters<typeof effectsWithFiles>[0]);
    const fileCues = read(sfxCuesPath, [] as FileCue[]);
    writeFileSync(
      path.join(dir, "effects.wav"),
      effectsWithFiles(cues, fileCues, board.seconds, (rel) => readFileSync(path.join(dir, rel))),
    );
    audio.push("effects.wav");
  }
  if (existsSync(path.join(dir, "voice.wav"))) audio.push("voice.wav");
  const serveUrl = await bundle({
    entryPoint: path.join(here, "src/index.ts"),
    publicDir: dir,
    webpackOverride: (config) => ({
      ...config,
      resolve: {
        ...config.resolve,
        alias: { ...config.resolve?.alias, "reel-scenes": path.join(dir, "scenes.tsx"), "reel-kit": path.join(here, "src/reel") },
        // scenes.tsx sits outside this repo, and takes its packages from here.
        modules: [path.join(here, "../node_modules"), "node_modules"],
      },
    }),
  });
  const inputProps = { board, audio, spoken: read<Record<string, number>>(path.join(dir, "voice.json"), {}), safeBox };
  const browserExecutable = await browser();
  const composition = await selectComposition({ serveUrl, id: "Reel", inputProps, browserExecutable });
  return { dir, board, serveUrl, inputProps, browserExecutable, composition };
}

/** The sheet of stills that build.md asks for, small, as a phone shows them. */
export async function look(folder: string, safeBox = false): Promise<void> {
  const { dir, board, serveUrl, inputProps, browserExecutable, composition } = await open(folder, safeBox);
  const last = composition.durationInFrames - 1;
  const seconds = [0, 0.5, 1, 2, 3];
  for (let at = 5; at < board.seconds - 0.1; at += 2) seconds.push(at);
  const frames = [...seconds.map((at) => Math.min(last, Math.round(at * composition.fps))), last];
  const stills = path.join(os.tmpdir(), `reel-stills-${board.id}`);
  rmSync(stills, { recursive: true, force: true });
  mkdirSync(stills, { recursive: true });
  for (const [index, frame] of frames.entries()) {
    const output = path.join(stills, `${String(index).padStart(2, "0")}.png`);
    await renderStill({ serveUrl, composition, frame, output, inputProps, browserExecutable });
  }
  const columns = 5;
  ffmpeg("-i", path.join(stills, "%02d.png"), "-vf", `scale=270:480,tile=${columns}x${Math.ceil(frames.length / columns)}:padding=8:color=0x888888`, "-frames:v", "1", path.join(dir, safeBox ? "sheet-box.png" : "sheet.png"));
  console.log(`${frames.length} stills on ${path.join(dir, safeBox ? "sheet-box.png" : "sheet.png")}`);
}

/** The video, at the loudness and in the format build.md asks for, and its cover. */
export async function render(folder: string, out?: string): Promise<void> {
  const { dir, board, serveUrl, inputProps, browserExecutable, composition } = await open(folder);
  const file = out ?? path.join(dir, `${board.id}.mp4`);
  const raw = path.join(os.tmpdir(), `${board.id}-raw.mp4`);
  await renderMedia({ serveUrl, composition, inputProps, codec: "h264", crf: 16, outputLocation: raw, browserExecutable, colorSpace: "bt709", enforceAudioTrack: true, concurrency: 1 });
  mkdirSync(path.dirname(file), { recursive: true });
  ffmpeg("-i", raw, "-af", "loudnorm=I=-14:TP=-2:LRA=11,aresample=48000,alimiter=limit=0.7:level=false", "-ar", "48000", "-ac", "2", "-c:a", "aac", "-b:a", "160k",
    "-vf", "scale=in_range=auto:out_range=tv,format=yuv420p", "-c:v", "libx264", "-profile:v", "high", "-crf", "18",
    "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-movflags", "+faststart", file);
  await renderStill({ serveUrl, composition, frame: 20, output: path.join(path.dirname(file), "cover.png"), inputProps, browserExecutable });
  console.log(`built    ${file}`);

  // Is anything left on screen that should have gone? The video above is drawn by one page, so a stuck piece stays put until
  // something covers it, and a look every second finds it. With more pages at once it would flicker, and every frame would need checking.
  const small = (input: string[], filter = "") => new Uint8Array(execFileSync("ffmpeg", ["-v", "error", ...input, "-vf", `${filter}scale=270:480:flags=area,format=gray`, "-frames:v", "1", "-f", "rawvideo", "-"]));
  const still = path.join(os.tmpdir(), `${board.id}-compare.png`);
  const frames = framesToCompare(board.beats, composition.fps).filter((frame) => frame < composition.durationInFrames);
  let bad = 0;
  for (const frame of frames) {
    await renderStill({ serveUrl, composition, frame, output: still, inputProps, browserExecutable });
    const [spot] = leftovers(small(["-i", file], `select=eq(n\\,${frame}),`), small(["-i", still]), 270);
    if (!spot) continue;
    bad++;
    console.error(`FAIL     ${(frame / composition.fps).toFixed(1)} s: something is on screen that shouldn't be, near ${spot.x * 4} across and ${spot.y * 4} down`);
  }
  if (bad) process.exitCode = 1;
  else console.log(`clean    ${frames.length} frames match their stills`);
}
