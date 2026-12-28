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

/** A mono 16-bit WAV of every cue in its place. */
export function effects(cues: Cue[], seconds: number): Buffer {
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
