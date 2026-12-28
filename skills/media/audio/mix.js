// Voice over a music and effects bed: duck, then a look-ahead limiter. Mono Float32Arrays of equal length; loops.
export function mix(bed, voice, rate = 48000, { duckBy = 0.9, bedGain = 0.8, makeup = 1.7, ceiling = 0.84 } = {}) {
  const n = bed.length, duck = new Float32Array(n), out = new Float32Array(n), g = new Float32Array(n);
  const look = (rate * 0.04) | 0;
  let env = 0;
  for (let i = 0; i < n; i++) {
    const target = Math.min(1, Math.abs(voice[(i + look) % n]) * 8);
    env += (target - env) * (target > env ? 0.004 : 1 / (rate * 0.25));
    duck[i] = env;
  }
  for (let i = 0; i < n; i++) {
    out[i] = (bed[i] * bedGain * (1 - duckBy * duck[i]) + voice[i]) * makeup;
    g[i] = Math.min(1, ceiling / Math.max(Math.abs(out[i]), 1e-6));
  }
  for (let pass = 0; pass < 2; pass++) {
    for (let i = n - 1; i >= 0; i--) g[i] = Math.min(g[i], g[(i + 1) % n] + 1 / (rate * 0.005));
    for (let i = 0; i < n; i++) g[i] = Math.min(g[i], g[(i + n - 1) % n] + 1 / (rate * 0.08));
  }
  return out.map((v, i) => v * g[i]);
}
