// An infographic Reel: the storyboard gives the words and the times, and the piece's own scenes.tsx draws the pictures.
// skills/produce/infographic-reels/build.md is the brief.
import * as scenes from "reel-scenes";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import type { Storyboard } from "../../lib/reels/check.ts";
import { tagFor } from "../../lib/reels/tag.ts";
import { FPS, PAPER } from "./brand.ts";
import { Caption, HookLine, SafeBox, Tag } from "./reel/Text.tsx";

export type ReelProps = {
  board: Storyboard | null;
  /** Files in the piece's folder. */
  audio: string[];
  /** How long each beat's spoken line runs in the recording, in seconds, by the beat's place. */
  spoken: Record<string, number>;
  safeBox?: boolean;
};

export const reelFrames = ({ board }: ReelProps): number => Math.round((board?.seconds ?? 10) * FPS);

export const Reel = ({ board, audio, spoken, safeBox }: ReelProps) => {
  const frame = useCurrentFrame();
  if (!board) return null;
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      {board.beats.map((beat, index) => {
        const from = Math.round(beat.from * FPS);
        const length = Math.round(beat.to * FPS) - from;
        return (
          <Sequence key={beat.from} from={from} durationInFrames={length}>
            <Beat board={board} index={index} length={length} spoken={spoken[index]} />
          </Sequence>
        );
      })}
      {frame < Math.round(board.beats[0]!.to * FPS) ? <HookLine text={board.hook.line} frame={frame} /> : null}
      {audio.map((file) => (
        // Effects sit under the voice.
        <Audio key={file} src={staticFile(file)} volume={file === "effects.wav" && audio.includes("voice.wav") ? 0.35 : 1} />
      ))}
      {safeBox ? <SafeBox /> : null}
    </AbsoluteFill>
  );
};

const Beat = ({ board, index, length, spoken }: { board: Storyboard; index: number; length: number; spoken?: number }) => {
  const frame = useCurrentFrame();
  const beat = board.beats[index]!;
  const tag = tagFor(board, index);
  return (
    <AbsoluteFill>
      <scenes.Scene index={index} frame={frame} length={length} />
      {/* The hook line is already on screen, so the first beat is captioned only if it says something else. */}
      {beat.say && (index > 0 || beat.say !== board.hook.line) ? <Caption line={beat.say} frame={frame} length={spoken ? Math.round(spoken * FPS) : length} top={scenes.captionTop?.[index]} /> : null}
      {tag ? <Tag text={tag} dark={scenes.dark?.includes(index)} /> : null}
    </AbsoluteFill>
  );
};
