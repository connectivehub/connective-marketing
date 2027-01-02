// A line that arrives a word at a time. The word being said is orange, and the rest of the line stays up to be read.
import { FONT, FPS, ORANGE, PAPER } from "../brand.ts";
import { land } from "./moves.ts";
import { SAFE } from "./Text.tsx";

/** `starts` are seconds, one for each word: from the voice, or from `wordStarts` in lib/reels/motion.ts. `lines` says how many words go on each line. */
export const Words = ({ words, starts, frame, lines, top = SAFE.top, size = 104, colour = PAPER }: { words: string[]; starts: number[]; frame: number; lines?: number[]; top?: number; size?: number; colour?: string }) => {
  const now = starts.filter((at) => frame >= Math.round(at * FPS)).length - 1;
  const held = now === words.length - 1 && frame > Math.round(starts[now]! * FPS) + 14;
  let from = 0;
  const rows = (lines ?? [words.length]).map((count) => [from, (from += count)] as const);
  return (
    <div style={{ position: "absolute", left: SAFE.left, width: SAFE.right - SAFE.left, top, textAlign: "center", fontFamily: FONT, fontWeight: 800, fontSize: size, lineHeight: 1.06, letterSpacing: -size / 42 }}>
      {rows.map(([a, b]) => (
        <div key={a} style={{ whiteSpace: "nowrap" }}>
          {words.slice(a, b).map((word, i) => {
            const at = Math.round(starts[a + i]! * FPS);
            const arrived = land(frame, at, 6);
            return (
              <span key={a + i} style={{ display: "inline-block", marginRight: a + i < b - 1 ? "0.24em" : 0, opacity: frame < at ? 0 : 1, color: a + i === now && !held ? ORANGE : colour, transform: `translateY(${(1 - arrived) * 50}px) scale(${0.72 + 0.28 * arrived})` }}>
                {word}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};
