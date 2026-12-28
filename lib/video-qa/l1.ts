// L1 video QA: ffprobe stream checks and ffmpeg filter output, with pure parsers for tests.
// skills/produce/short-video.md and skills/produce/infographic-reels/build.md describe when to run it.

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

export type CheckStatus = "pass" | "warn" | "fail";

export interface L1Thresholds {
  /** Target integrated loudness (LUFS). Warn when farther than loudnessWarnLu from this. */
  targetIntegratedLufs: number;
  loudnessWarnLu: number;
  /** True peak (dBTP) at or above this fails. */
  truePeakFailDbtp: number;
  /** 9:16 width:height tolerance (relative). */
  verticalAspectTolerance: number;
  /** blackdetect segments at least this long (seconds) warn. */
  blackWarnSeconds: number;
  /** blackdetect segments at least this long fail. */
  blackFailSeconds: number;
  /** freezedetect segments at least this long warn. */
  freezeWarnSeconds: number;
  freezeFailSeconds: number;
  /** silencedetect segments at least this long warn. */
  silenceWarnSeconds: number;
  silenceFailSeconds: number;
}

export const DEFAULT_L1_THRESHOLDS: L1Thresholds = {
  targetIntegratedLufs: -14,
  loudnessWarnLu: 2,
  truePeakFailDbtp: -1,
  verticalAspectTolerance: 0.02,
  blackWarnSeconds: 0.35,
  blackFailSeconds: 0.75,
  freezeWarnSeconds: 1.25,
  freezeFailSeconds: 2,
  silenceWarnSeconds: 1,
  silenceFailSeconds: 2.5,
};

export interface TimedSegment {
  start: number;
  end: number;
  duration: number;
}

export interface Ebur128Summary {
  integratedLufs: number | null;
  loudnessRangeLu: number | null;
  truePeakDbtp: number | null;
}

export interface VideoStreamInfo {
  width: number;
  height: number;
  fps: number | null;
  durationSeconds: number | null;
  hasAudio: boolean;
  /** width / height */
  aspectRatio: number | null;
}

export interface L1Check {
  id: string;
  status: CheckStatus;
  detail: string;
}

export interface L1ParsedAnalysis {
  stream: VideoStreamInfo;
  black: TimedSegment[];
  freeze: TimedSegment[];
  silence: TimedSegment[];
  loudness: Ebur128Summary;
}

export interface L1EvaluateInput extends L1ParsedAnalysis {
  vertical?: boolean;
  minDuration?: number;
  maxDuration?: number;
  thresholds?: L1Thresholds;
}

export interface L1Report extends L1ParsedAnalysis {
  file: string;
  checks: L1Check[];
  verdict: CheckStatus;
}

export class FfmpegMissingError extends Error {
  readonly binary: "ffmpeg" | "ffprobe";
  constructor(binary: "ffmpeg" | "ffprobe", cause?: NodeJS.ErrnoException) {
    super(
      cause?.code === "ENOENT"
        ? `${binary} was not found on PATH. Install ffmpeg (which includes ffprobe) and try again.`
        : `${binary} failed: ${cause?.message ?? "unknown error"}`,
    );
    this.name = "FfmpegMissingError";
    this.binary = binary;
  }
}

const num = (text: string | undefined): number | null => {
  if (text === undefined || text.trim() === "") return null;
  const value = Number(text);
  return Number.isFinite(value) ? value : null;
};

/** Parses ffmpeg blackdetect lines from stderr. */
export function parseBlackDetect(stderr: string): TimedSegment[] {
  const segments: TimedSegment[] = [];
  const re = /black_start:([\d.]+)\s+black_end:([\d.]+)\s+black_duration:([\d.]+)/g;
  for (const match of stderr.matchAll(re)) {
    const start = num(match[1]);
    const end = num(match[2]);
    const duration = num(match[3]);
    if (start === null || end === null || duration === null) continue;
    segments.push({ start, end, duration });
  }
  return segments;
}

/** Parses ffmpeg freezedetect lines from stderr. */
export function parseFreezeDetect(stderr: string): TimedSegment[] {
  const segments: TimedSegment[] = [];
  let openStart: number | null = null;
  let pendingEnd: number | null = null;
  for (const line of stderr.split("\n")) {
    const startMatch = /freeze_start:\s*([\d.]+)/.exec(line);
    if (startMatch) {
      openStart = num(startMatch[1]);
      continue;
    }
    const endMatch = /freeze_end:\s*([\d.]+)/.exec(line);
    if (endMatch) {
      pendingEnd = num(endMatch[1]);
      continue;
    }
    const durationMatch = /freeze_duration:\s*([\d.]+)/.exec(line);
    if (durationMatch && pendingEnd !== null) {
      const duration = num(durationMatch[1]);
      if (duration !== null) {
        const start = openStart ?? pendingEnd - duration;
        segments.push({ start, end: pendingEnd, duration });
      }
      openStart = null;
      pendingEnd = null;
    }
  }
  return segments.sort((a, b) => a.start - b.start);
}

/** Parses ffmpeg silencedetect lines from stderr. */
export function parseSilenceDetect(stderr: string): TimedSegment[] {
  const open = new Map<number, number>();
  const segments: TimedSegment[] = [];
  for (const line of stderr.split("\n")) {
    const startMatch = /silence_start:\s*([\d.]+)/.exec(line);
    if (startMatch) {
      const start = num(startMatch[1]);
      if (start !== null) open.set(start, start);
      continue;
    }
    const endMatch = /silence_end:\s*([\d.]+)\s*\|\s*silence_duration:\s*([\d.]+)/.exec(line);
    if (endMatch) {
      const end = num(endMatch[1]);
      const duration = num(endMatch[2]);
      if (end === null || duration === null) continue;
      const start = end - duration;
      segments.push({ start, end, duration });
    }
  }
  return segments.sort((a, b) => a.start - b.start);
}

/** Parses ffmpeg ebur128 filter summary from stderr. */
export function parseEbur128(stderr: string): Ebur128Summary {
  let integratedLufs: number | null = null;
  let loudnessRangeLu: number | null = null;
  let truePeakDbtp: number | null = null;

  for (const line of stderr.split("\n")) {
    const iMatch = /\bI:\s*(-?[\d.]+)\s*LUFS\b/.exec(line);
    if (iMatch && integratedLufs === null) integratedLufs = num(iMatch[1]);

    const summaryI = /Integrated loudness:\s*I:\s*(-?[\d.]+)\s*LUFS/i.exec(line);
    if (summaryI) integratedLufs = num(summaryI[1]);

    const lraMatch = /\bLRA:\s*([\d.]+)\s*LU\b/.exec(line);
    if (lraMatch) loudnessRangeLu = num(lraMatch[1]);

    const tpMatch = /\b(?:TP|TPK|FTPK):\s*(-?[\d.]+)\s*dB(?:TP|FS)?\b/i.exec(line);
    if (tpMatch) {
      const peak = num(tpMatch[1]);
      if (peak !== null) truePeakDbtp = peak;
    }
  }

  return { integratedLufs, loudnessRangeLu, truePeakDbtp };
}

function parseFps(rate: string | undefined): number | null {
  if (!rate || rate === "0/0") return null;
  const [numPart, denPart] = rate.split("/");
  const n = Number(numPart);
  const d = denPart ? Number(denPart) : 1;
  if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) return null;
  return n / d;
}

/** Builds stream info from ffprobe -print_format json output. */
export function probeFromFfprobeJson(raw: unknown): VideoStreamInfo {
  const data = raw as {
    streams?: {
      codec_type?: string;
      width?: number;
      height?: number;
      avg_frame_rate?: string;
      r_frame_rate?: string;
    }[];
    format?: { duration?: string };
  };
  const streams = data.streams ?? [];
  const video = streams.find((s) => s.codec_type === "video");
  const hasAudio = streams.some((s) => s.codec_type === "audio");
  const width = video?.width ?? 0;
  const height = video?.height ?? 0;
  const fps = parseFps(video?.avg_frame_rate) ?? parseFps(video?.r_frame_rate);
  const durationSeconds = num(data.format?.duration);
  const aspectRatio = width > 0 && height > 0 ? width / height : null;
  return { width, height, fps, durationSeconds, hasAudio, aspectRatio };
}

export function isVertical916(
  width: number,
  height: number,
  tolerance = DEFAULT_L1_THRESHOLDS.verticalAspectTolerance,
): boolean {
  if (width <= 0 || height <= 0) return false;
  const target = 9 / 16;
  const ratio = width / height;
  return Math.abs(ratio - target) <= tolerance;
}

function worst(statuses: CheckStatus[]): CheckStatus {
  if (statuses.includes("fail")) return "fail";
  if (statuses.includes("warn")) return "warn";
  return "pass";
}

function segmentStatus(
  segments: TimedSegment[],
  warnAt: number,
  failAt: number,
  label: string,
): L1Check {
  const longest = segments.reduce((max, s) => Math.max(max, s.duration), 0);
  if (longest >= failAt) {
    return {
      id: label,
      status: "fail",
      detail: `longest ${label} segment is ${longest.toFixed(2)}s (fail at ${failAt}s)`,
    };
  }
  if (longest >= warnAt) {
    return {
      id: label,
      status: "warn",
      detail: `longest ${label} segment is ${longest.toFixed(2)}s (warn at ${warnAt}s)`,
    };
  }
  if (segments.length > 0) {
    return { id: label, status: "pass", detail: `${segments.length} short ${label} segment(s), all under warn threshold` };
  }
  return { id: label, status: "pass", detail: `no ${label} segments flagged` };
}

/** Scores parsed probe and filter output without calling ffmpeg. */
export function evaluateL1Report(input: L1EvaluateInput): { checks: L1Check[]; verdict: CheckStatus } {
  const t = input.thresholds ?? DEFAULT_L1_THRESHOLDS;
  const checks: L1Check[] = [];
  const { stream } = input;

  if (stream.width <= 0 || stream.height <= 0) {
    checks.push({ id: "video_stream", status: "fail", detail: "no video stream or missing width/height" });
  } else {
    checks.push({
      id: "video_stream",
      status: "pass",
      detail: `${stream.width}x${stream.height}${stream.fps ? ` @ ${stream.fps.toFixed(3)} fps` : ""}`,
    });
  }

  if (!stream.hasAudio) {
    checks.push({ id: "audio_stream", status: "fail", detail: "no audio stream" });
  } else {
    checks.push({ id: "audio_stream", status: "pass", detail: "audio stream present" });
  }

  if (input.vertical) {
    const ok = isVertical916(stream.width, stream.height, t.verticalAspectTolerance);
    checks.push({
      id: "vertical_aspect",
      status: ok ? "pass" : "fail",
      detail: ok
        ? `aspect ${stream.aspectRatio?.toFixed(4) ?? "?"} is 9:16 within tolerance`
        : `aspect ${stream.aspectRatio?.toFixed(4) ?? "?"} is not 9:16 (expected width:height ≈ 0.5625)`,
    });
  }

  if (input.minDuration !== undefined || input.maxDuration !== undefined) {
    const d = stream.durationSeconds;
    if (d === null) {
      checks.push({ id: "duration", status: "fail", detail: "duration unknown" });
    } else {
      let status: CheckStatus = "pass";
      const parts: string[] = [`${d.toFixed(2)}s`];
      if (input.minDuration !== undefined && d < input.minDuration) {
        status = "fail";
        parts.push(`under minimum ${input.minDuration}s`);
      }
      if (input.maxDuration !== undefined && d > input.maxDuration) {
        status = "fail";
        parts.push(`over maximum ${input.maxDuration}s`);
      }
      checks.push({ id: "duration", status, detail: parts.join(", ") });
    }
  }

  checks.push(segmentStatus(input.black, t.blackWarnSeconds, t.blackFailSeconds, "black"));
  checks.push(segmentStatus(input.freeze, t.freezeWarnSeconds, t.freezeFailSeconds, "freeze"));
  checks.push(segmentStatus(input.silence, t.silenceWarnSeconds, t.silenceFailSeconds, "silence"));

  const { integratedLufs, truePeakDbtp } = input.loudness;
  if (integratedLufs === null) {
    checks.push({ id: "loudness_integrated", status: "warn", detail: "integrated LUFS not found in ebur128 output" });
  } else {
    const delta = Math.abs(integratedLufs - t.targetIntegratedLufs);
    checks.push({
      id: "loudness_integrated",
      status: delta > t.loudnessWarnLu ? "warn" : "pass",
      detail: `integrated ${integratedLufs.toFixed(1)} LUFS (target ${t.targetIntegratedLufs}, warn if ±${t.loudnessWarnLu} LU)`,
    });
  }

  if (truePeakDbtp === null) {
    checks.push({ id: "true_peak", status: "warn", detail: "true peak not found in ebur128 output" });
  } else {
    const clipping = truePeakDbtp >= t.truePeakFailDbtp;
    checks.push({
      id: "true_peak",
      status: clipping ? "fail" : "pass",
      detail: `true peak ${truePeakDbtp.toFixed(1)} dBTP (fail at or above ${t.truePeakFailDbtp} dBTP)`,
    });
  }

  return { checks, verdict: worst(checks.map((c) => c.status)) };
}

function runFfmpegFilters(file: string): { black: string; freeze: string; silence: string; loudness: string } {
  const base = ["-hide_banner", "-nostats", "-i", file];
  const capture = (extra: string[]): string => {
    const result = spawnSync("ffmpeg", ["-v", "info", ...base, ...extra, "-f", "null", "-"], { encoding: "utf8" });
    const err = result.error as NodeJS.ErrnoException | undefined;
    if (err?.code === "ENOENT") throw new FfmpegMissingError("ffmpeg", err);
    if (result.status !== 0 && result.status !== null) {
      const message = (result.stderr ?? "").trim() || `ffmpeg exited with status ${result.status}`;
      throw new Error(message);
    }
    return result.stderr ?? "";
  };
  return {
    black: capture(["-an", "-vf", "blackdetect=d=0.08:pix_th=0.10"]),
    freeze: capture(["-an", "-vf", "freezedetect=n=0.003:n=-60dB:d=0.5"]),
    silence: capture(["-vn", "-af", "silencedetect=noise=-40dB:d=0.3"]),
    loudness: capture(["-vn", "-af", "ebur128=peak=true"]),
  };
}

export interface RunL1Options {
  vertical?: boolean;
  minDuration?: number;
  maxDuration?: number;
  thresholds?: L1Thresholds;
  ffprobePath?: string;
}

export function runL1VideoQa(file: string, options: RunL1Options = {}): L1Report {
  if (!existsSync(file)) throw new Error(`file not found: ${file}`);
  const ffprobe = options.ffprobePath ?? "ffprobe";
  let jsonRaw: string;
  try {
    jsonRaw = execFileSync(
      ffprobe,
      ["-v", "error", "-print_format", "json", "-show_streams", "-show_format", file],
      { encoding: "utf8" },
    );
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
    if (err.code === "ENOENT") throw new FfmpegMissingError("ffprobe", err);
    throw error;
  }
  const stream = probeFromFfprobeJson(JSON.parse(jsonRaw));
  const stderr = runFfmpegFilters(file);
  const parsed: L1ParsedAnalysis = {
    stream,
    black: parseBlackDetect(stderr.black),
    freeze: parseFreezeDetect(stderr.freeze),
    silence: parseSilenceDetect(stderr.silence),
    loudness: parseEbur128(stderr.loudness),
  };
  const { checks, verdict } = evaluateL1Report({ ...parsed, ...options });
  return { file, ...parsed, checks, verdict };
}

export function formatL1Report(report: L1Report): string {
  const lines = [
    `${report.verdict.toUpperCase()}  ${report.file}`,
    `  stream: ${report.stream.width}x${report.stream.height}` +
      (report.stream.durationSeconds !== null ? `, ${report.stream.durationSeconds.toFixed(2)}s` : "") +
      (report.stream.fps ? `, ${report.stream.fps.toFixed(3)} fps` : ""),
  ];
  for (const check of report.checks) {
    if (check.status === "pass" && !["video_stream", "audio_stream"].includes(check.id)) continue;
    lines.push(`  ${check.status.padEnd(4)} ${check.id.padEnd(22)} ${check.detail}`);
  }
  for (const check of report.checks) {
    if (check.status === "pass") continue;
    if (["video_stream", "audio_stream"].includes(check.id)) continue;
    lines.push(`  ${check.status.padEnd(4)} ${check.id.padEnd(22)} ${check.detail}`);
  }
  return lines.join("\n");
}