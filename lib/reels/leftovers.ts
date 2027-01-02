// Finds a piece of an old frame left on screen in a finished video.
// The renderer draws a video in order, and can fail to wipe something that should have gone. A still drawn by itself has
// nothing to leave behind, so the two are compared. Both are grey, one byte a pixel, at the same small size.

const BLOCK = 6;

/** Blocks of the picture that differ by more than compression does, in pixels from the top left. */
export function leftovers(video: Uint8Array, still: Uint8Array, width: number, limit = 35): { x: number; y: number }[] {
  if (video.length !== still.length) throw new Error(`The frame is ${video.length} pixels and the still is ${still.length}.`);
  const height = still.length / width;
  const found: { x: number; y: number }[] = [];
  for (let y = 0; y + BLOCK <= height; y += BLOCK)
    for (let x = 0; x + BLOCK <= width; x += BLOCK) {
      let apart = 0;
      for (let i = 0; i < BLOCK * BLOCK; i++) {
        const at = (y + Math.floor(i / BLOCK)) * width + x + (i % BLOCK);
        apart += Math.abs(video[at]! - still[at]!);
      }
      if (apart / BLOCK ** 2 > limit) found.push({ x, y });
    }
  return found;
}

/** Which frames to compare: twice in every beat, where its first words have landed and just before it ends, and every second between. */
export function framesToCompare(beats: { from: number; to: number }[], fps: number): number[] {
  const at = beats.flatMap(({ from, to }) => [...Array.from({ length: Math.ceil(to - from) }, (_, i) => from + 0.4 + i), to - 0.1].filter((second) => second < to));
  return [...new Set(at.map((second) => Math.round(second * fps)))].sort((a, b) => a - b);
}
