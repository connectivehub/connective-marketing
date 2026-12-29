// Sound effects for things you can see in a Reel, made from nothing, so there's no licence to check.
// A piece lists them in cues.json as [{ "at": seconds, "kind": name }]. Noise is seeded, so two runs match.

export interface Cue {
  at: number;
  kind: keyof typeof KINDS;
}

const RATE = 48_000;

const KINDS = {
  clink: { seconds: 0.18, tones: [2100, 3170], noise: 0, decay: 30, gain: 0.25 },
  clunk: { seconds: 0.3, tones: [110, 164], noise: 0.15, decay: 16, gain: 0.55 },
  slap: { seconds: 0.14, tones: [180], noise: 1, decay: 38, gain: 0.4 },
  buzz: { seconds: 0.45, tones: [150, 156], noise: 0, decay: 3, gain: 0.3 },
  pop: { seconds: 0.09, tones: [620], noise: 0, decay: 36, gain: 0.3 },
  pen: { seconds: 0.35, tones: [], noise: 1, decay: 7, gain: 0.12 },
  chime: { seconds: 0.6, tones: [880, 1320], noise: 0, decay: 6, gain: 0.22 },
} as const;

export interface FileCue {
  at: number;
  /** Path relative to the piece folder, e.g. `sfx/whoosh.wav`. */
  file: string;
}

/** PCM samples for mixing (48 kHz mono, same as effects()). */
export function synthEffects(cues: Cue[], seconds: number): Float64Array {
  const samples = new Float64Array(Math.round(seconds * RATE));
  let seed = 1;
  const random = (): number => (seed = (seed * 48_271) % 2_147_483_647) / 2_147_483_647;
  for (const { at, kind } of cues) {
    const { seconds: length, tones, noise, decay, gain } = KINDS[kind];
    const start = Math.round(at * RATE);
    for (let i = 0; i < length * RATE && start + i < samples.length; i++) {
      const t = i / RATE;
      const tone = tones.reduce((sum, hz) => sum + Math.sin(2 * Math.PI * hz * t), 0) / Math.max(1, tones.length);
      samples[start + i]! += gain * Math.exp(-decay * t) * Math.min(1, t * 400) * (tone + noise * (random() * 2 - 1));
    }
  }
  return samples;
}

/** Read 16-bit PCM from a standard WAV; resample is not supported — use 48 kHz mono or stereo. */
export function readWavPcm(wav: Buffer): { samples: Float64Array; rate: number } {
  if (wav.toString("ascii", 0, 4) !== "RIFF" || wav.toString("ascii", 8, 12) !== "WAVE") throw new Error("not a WAV file");
  let offset = 12;
  let rate = RATE;
  let channels = 1;
  let bits = 16;
  let dataOff = 0;
  let dataLen = 0;
  while (offset < wav.length - 8) {
    const id = wav.toString("ascii", offset, offset + 4);
    const size = wav.readUInt32LE(offset + 4);
    if (id === "fmt ") {
      bits = wav.readUInt16LE(offset + 22);
      channels = wav.readUInt16LE(offset + 10);
      rate = wav.readUInt32LE(offset + 12);
    } else if (id === "data") {
      dataOff = offset + 8;
      dataLen = size;
      break;
    }
    offset += 8 + size;
  }
  if (bits !== 16 || dataLen === 0) throw new Error("WAV must be 16-bit PCM with a data chunk");
  if (rate !== RATE) throw new Error(`WAV must be ${RATE} Hz (got ${rate})`);
  const frames = dataLen / (2 * channels);
  const out = new Float64Array(frames);
  for (let i = 0; i < frames; i++) {
    let sum = 0;
    for (let c = 0; c < channels; c++) sum += wav.readInt16LE(dataOff + (i * channels + c) * 2);
    out[i] = sum / channels / 32_767;
  }
  return { samples: out, rate };
}

/** Overlay file cues onto a bed; clips at the bed length. */
export function overlayFileCues(bed: Float64Array, overlays: { at: number; samples: Float64Array }[]): Float64Array {
  const mix = new Float64Array(bed);
  for (const { at, samples } of overlays) {
    const start = Math.round(at * RATE);
    for (let i = 0; i < samples.length && start + i < mix.length; i++) mix[start + i]! += samples[i]!;
  }
  return mix;
}

function encodeWav(samples: Float64Array): Buffer {
  const wav = Buffer.alloc(44 + samples.length * 2);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + samples.length * 2, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(RATE, 24);
  wav.writeUInt32LE(RATE * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((sample, i) => wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sample)) * 32_767), 44 + i * 2));
  return wav;
}

/** A mono 16-bit WAV of every cue in its place. */
export function effects(cues: Cue[], seconds: number): Buffer {
  return encodeWav(synthEffects(cues, seconds));
}

/** Built-in synth plus optional overlaid WAV files (Earshot, etc.). */
export function effectsWithFiles(cues: Cue[], fileCues: FileCue[], seconds: number, readFile: (rel: string) => Buffer): Buffer {
  const bed = synthEffects(cues, seconds);
  if (fileCues.length === 0) return encodeWav(bed);
  const overlays = fileCues.map(({ at, file }) => ({ at, samples: readWavPcm(readFile(file)).samples }));
  return encodeWav(overlayFileCues(bed, overlays));
}
