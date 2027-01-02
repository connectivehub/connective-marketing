// A line that arrives a word at a time. The word being said is orange, and the rest of the line stays up to be read.
//
// It's drawn on one canvas the size of the frame, wiped on every frame. Words made of page elements can leave a piece
// of an old line behind when they sit over a Three.js board: the browser redraws only what it thinks has changed.
import { useLayoutEffect, useRef, useState } from "react";
import { continueRender, delayRender, useVideoConfig } from "remotion";
import { FONT, FPS, ORANGE, PAPER } from "../brand.ts";
import { land } from "./moves.ts";
import { SAFE } from "./Text.tsx";

/** `starts` are seconds, one for each word: from the voice, or from `wordStarts` in lib/reels/motion.ts. `lines` says how many words go on each line. */
export const Words = ({ words, starts, frame, lines, top = SAFE.top, size = 104, colour = PAPER }: { words: string[]; starts: number[]; frame: number; lines?: number[]; top?: number; size?: number; colour?: string }) => {
  const { width, height } = useVideoConfig();
  const canvas = useRef<HTMLCanvasElement>(null);
  const font = `800 ${size}px ${FONT}`;
  // A canvas doesn't redraw itself when a font arrives, so the first frame waits for it.
  const [waiting] = useState(() => delayRender("The words' font"));
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    document.fonts.load(font).then(() => setReady(true));
  }, [font]);
  useLayoutEffect(() => {
    if (!ready) return;
    const g = canvas.current!.getContext("2d")!;
    g.clearRect(0, 0, width, height);
    Object.assign(g, { font, letterSpacing: `${-size / 42}px`, textBaseline: "alphabetic" });
    const now = starts.filter((at) => frame >= Math.round(at * FPS)).length - 1;
    const held = now === words.length - 1 && frame > Math.round(starts[now]! * FPS) + 14;
    const gap = size * 0.24;
    let first = 0;
    (lines ?? [words.length]).forEach((count, row) => {
      const wide = words.slice(first, first + count).map((word) => g.measureText(word).width);
      let x = (SAFE.left + SAFE.right - wide.reduce((sum, w) => sum + w, gap * (count - 1))) / 2;
      wide.forEach((w, i) => {
        const at = Math.round(starts[first + i]! * FPS);
        const arrived = land(frame, at, 6);
        if (frame >= at) {
          g.save();
          g.translate(x + w / 2, top + size * (0.55 + row * 1.06) + (1 - arrived) * 50);
          g.scale(0.72 + 0.28 * arrived, 0.72 + 0.28 * arrived);
          g.fillStyle = first + i === now && !held ? ORANGE : colour;
          g.fillText(words[first + i]!, -w / 2, size * 0.35);
          g.restore();
        }
        x += w + gap;
      });
      first += count;
    });
    continueRender(waiting);
  });
  return <canvas ref={canvas} width={width} height={height} style={{ position: "absolute", inset: 0 }} />;
};
