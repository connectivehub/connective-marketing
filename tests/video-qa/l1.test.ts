import { describe, expect, it } from "vitest";
import {
  DEFAULT_L1_THRESHOLDS,
  evaluateL1Report,
  isVertical916,
  parseBlackDetect,
  parseEbur128,
  parseFreezeDetect,
  parseSilenceDetect,
  probeFromFfprobeJson,
  type L1ParsedAnalysis,
  type VideoStreamInfo,
} from "../../lib/video-qa/l1.ts";

const stream = (overrides: Partial<VideoStreamInfo> = {}): VideoStreamInfo => ({
  width: 1080,
  height: 1920,
  fps: 30,
  durationSeconds: 45,
  hasAudio: true,
  aspectRatio: 1080 / 1920,
  ...overrides,
});

const base = (overrides: Partial<L1ParsedAnalysis> = {}): L1ParsedAnalysis => ({
  stream: stream(),
  black: [],
  freeze: [],
  silence: [],
  loudness: { integratedLufs: -14.1, loudnessRangeLu: 5, truePeakDbtp: -2.4 },
  ...overrides,
});

describe("parseBlackDetect", () => {
  it("reads black_start, black_end and duration", () => {
    const stderr = `[blackdetect @ 0x1] black_start:0.5 black_end:1.2 black_duration:0.7
[blackdetect @ 0x1] black_start:3 black_end:3.4 black_duration:0.4`;
    expect(parseBlackDetect(stderr)).toEqual([
      { start: 0.5, end: 1.2, duration: 0.7 },
      { start: 3, end: 3.4, duration: 0.4 },
    ]);
  });

  it("returns empty when nothing matched", () => {
    expect(parseBlackDetect("no black here")).toEqual([]);
  });
});

describe("parseFreezeDetect", () => {
  it("pairs freeze_end with freeze_duration", () => {
    const stderr = `[freezedetect @ 0x1] lavfi.freezedetect.freeze_start: 2.0
[freezedetect @ 0x1] lavfi.freezedetect.freeze_end: 5.5
[freezedetect @ 0x1] lavfi.freezedetect.freeze_duration: 3.5`;
    expect(parseFreezeDetect(stderr)).toEqual([{ start: 2, end: 5.5, duration: 3.5 }]);
  });
});

describe("parseSilenceDetect", () => {
  it("reads silence_start and silence_end lines", () => {
    const stderr = `silence_start: 10.0
silence_end: 12.5 | silence_duration: 2.5`;
    expect(parseSilenceDetect(stderr)).toEqual([{ start: 10, end: 12.5, duration: 2.5 }]);
  });
});

describe("parseEbur128", () => {
  it("pulls integrated loudness and true peak from summary lines", () => {
    const stderr = `[Parsed_ebur128_0 @ 0x2] t: 12.0 TARGET:-23 LUFS M: -18.0 S: -18.0 I: -13.8 LUFS LRA: 6.2 LU FTPK: -3.1 dBFS TPK: -3.1 dBFS
Summary:
  Integrated loudness: I: -14.2 LUFS
  Loudness range:    LRA:  7.8 LU
  True peak:       TP:  -1.5 dBTP`;
    expect(parseEbur128(stderr)).toMatchObject({
      integratedLufs: -14.2,
      loudnessRangeLu: 7.8,
      truePeakDbtp: -1.5,
    });
  });

  it("falls back to frame lines when summary is missing", () => {
    expect(parseEbur128("I: -15.0 LUFS LRA: 4.0 LU TPK: -2.0 dBTP")).toMatchObject({
      integratedLufs: -15,
      truePeakDbtp: -2,
    });
  });
});

describe("probeFromFfprobeJson", () => {
  it("maps ffprobe json to stream info", () => {
    const info = probeFromFfprobeJson({
      streams: [
        { codec_type: "video", width: 1080, height: 1920, avg_frame_rate: "30/1" },
        { codec_type: "audio" },
      ],
      format: { duration: "30.5" },
    });
    expect(info).toMatchObject({
      width: 1080,
      height: 1920,
      fps: 30,
      durationSeconds: 30.5,
      hasAudio: true,
      aspectRatio: 0.5625,
    });
  });
});

describe("isVertical916", () => {
  it("accepts 1080x1920 and rejects 1920x1080", () => {
    expect(isVertical916(1080, 1920)).toBe(true);
    expect(isVertical916(1920, 1080)).toBe(false);
  });
});

describe("evaluateL1Report", () => {
  it("passes a clean vertical reel within loudness targets", () => {
    const { verdict, checks } = evaluateL1Report({ ...base(), vertical: true });
    expect(verdict).toBe("pass");
    expect(checks.find((c) => c.id === "vertical_aspect")?.status).toBe("pass");
    expect(checks.find((c) => c.id === "true_peak")?.status).toBe("pass");
  });

  it("fails wrong aspect when --vertical is implied", () => {
    const { verdict, checks } = evaluateL1Report({
      ...base({ stream: stream({ width: 1280, height: 720, aspectRatio: 1280 / 720 }) }),
      vertical: true,
    });
    expect(verdict).toBe("fail");
    expect(checks.find((c) => c.id === "vertical_aspect")).toMatchObject({ status: "fail" });
  });

  it("fails clipping when true peak is at or above -1 dBTP", () => {
    const { checks } = evaluateL1Report(
      base({ loudness: { integratedLufs: -14, loudnessRangeLu: 4, truePeakDbtp: -0.8 } }),
    );
    expect(checks.find((c) => c.id === "true_peak")).toMatchObject({ status: "fail" });
  });

  it("warns when integrated loudness drifts from target", () => {
    const { checks } = evaluateL1Report(
      base({ loudness: { integratedLufs: -20, loudnessRangeLu: 4, truePeakDbtp: -3 } }),
    );
    expect(checks.find((c) => c.id === "loudness_integrated")).toMatchObject({ status: "warn" });
  });

  it("fails duration bounds", () => {
    const { checks } = evaluateL1Report({
      ...base({ stream: stream({ durationSeconds: 12 }) }),
      minDuration: 15,
      maxDuration: 60,
    });
    expect(checks.find((c) => c.id === "duration")).toMatchObject({ status: "fail" });
  });

  it("fails long black and freeze segments", () => {
    const t = DEFAULT_L1_THRESHOLDS;
    const { checks, verdict } = evaluateL1Report(
      base({
        black: [{ start: 0, end: t.blackFailSeconds + 0.1, duration: t.blackFailSeconds + 0.1 }],
        freeze: [{ start: 1, end: 4, duration: t.freezeFailSeconds + 0.5 }],
        silence: [{ start: 5, end: 7.6, duration: t.silenceFailSeconds + 0.1 }],
      }),
    );
    expect(checks.find((c) => c.id === "black")?.status).toBe("fail");
    expect(checks.find((c) => c.id === "freeze")?.status).toBe("fail");
    expect(checks.find((c) => c.id === "silence")?.status).toBe("fail");
    expect(verdict).toBe("fail");
  });

  it("warns on medium black, freeze and silence segments", () => {
    const t = DEFAULT_L1_THRESHOLDS;
    const { verdict, checks } = evaluateL1Report(
      base({
        black: [{ start: 0, end: t.blackWarnSeconds + 0.05, duration: t.blackWarnSeconds + 0.05 }],
        freeze: [{ start: 0, end: t.freezeWarnSeconds + 0.1, duration: t.freezeWarnSeconds + 0.1 }],
        silence: [{ start: 0, end: t.silenceWarnSeconds + 0.2, duration: t.silenceWarnSeconds + 0.2 }],
      }),
    );
    expect(verdict).toBe("warn");
    expect(checks.find((c) => c.id === "black")?.status).toBe("warn");
    expect(checks.find((c) => c.id === "freeze")?.status).toBe("warn");
    expect(checks.find((c) => c.id === "silence")?.status).toBe("warn");
  });

  it("fails missing audio", () => {
    const { verdict } = evaluateL1Report(base({ stream: stream({ hasAudio: false }) }));
    expect(verdict).toBe("fail");
  });

  it("overall verdict is fail when any check fails", () => {
    const warnOnly = evaluateL1Report(
      base({ loudness: { integratedLufs: -20, loudnessRangeLu: 2, truePeakDbtp: -4 } }),
    );
    expect(warnOnly.verdict).toBe("warn");

    const failPeak = evaluateL1Report(
      base({ loudness: { integratedLufs: -14, loudnessRangeLu: 2, truePeakDbtp: -0.5 } }),
    );
    expect(failPeak.verdict).toBe("fail");
  });
});
describe("ffmpeg's real ebur128 log", () => {
  const log = [
    "[Parsed_ebur128_0 @ 0] t: 0.1 TARGET:-23 LUFS M:-120.7 S:-120.7 I: -70.0 LUFS LRA: 0.0 LU FTPK: -inf -inf dBFS",
    "[Parsed_ebur128_0 @ 0] Summary:", "", "  Integrated loudness:", "    I:         -14.4 LUFS", "",
    "  Loudness range:", "    LRA:         2.3 LU", "", "  True peak:", "    Peak:       -3.8 dBFS",
  ].join("\n");
  it("reads the summary, not the first running line", () => {
    expect(parseEbur128(log)).toEqual({ integratedLufs: -14.4, loudnessRangeLu: 2.3, truePeakDbtp: -3.8 });
  });
});
