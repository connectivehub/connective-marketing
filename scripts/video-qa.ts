// L1 video QA on a rendered mp4 or mov: ffprobe metadata and ffmpeg black/freeze/silence/loudness filters.
//
//   npm run qa:video -- <video.mp4> [--vertical] [--min-duration <sec>] [--max-duration <sec>] [--json]
//
// Needs ffmpeg and ffprobe on PATH. Exit code: 0 pass or warn, 1 fail, 2 wrong call.

import { parseArgs } from "node:util";
import { formatL1Report, FfmpegMissingError, runL1VideoQa } from "../lib/video-qa/l1.ts";
import { positive, refuse } from "./ig-tools/input.ts";

const USAGE =
  "usage: npm run qa:video -- <video.mp4|video.mov> [--vertical] [--min-duration <seconds>] [--max-duration <seconds>] [--json]";

let args;
try {
  args = parseArgs({
    allowPositionals: true,
    options: {
      vertical: { type: "boolean" },
      "min-duration": { type: "string" },
      "max-duration": { type: "string" },
      json: { type: "boolean" },
    },
  });
} catch {
  refuse(USAGE);
}

const { values, positionals } = args;
const [file, ...extra] = positionals;
if (extra.length > 0 || !file) refuse(USAGE);
const lower = file.toLowerCase();
if (!lower.endsWith(".mp4") && !lower.endsWith(".mov")) refuse("only .mp4 and .mov files are supported");

const minDuration = positive(values["min-duration"], USAGE);
const maxDuration = positive(values["max-duration"], USAGE);

try {
  const report = runL1VideoQa(file, {
    vertical: values.vertical === true,
    ...(minDuration !== undefined ? { minDuration } : {}),
    ...(maxDuration !== undefined ? { maxDuration } : {}),
  });
  console.log(values.json ? JSON.stringify(report, null, 2) : formatL1Report(report));
  process.exitCode = report.verdict === "fail" ? 1 : 0;
} catch (error) {
  if (error instanceof FfmpegMissingError) refuse(error.message);
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(2);
}