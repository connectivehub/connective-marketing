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
  // A hook of two sentences runs over the first beats. Its line stays up until the last of them, in place of captions.
  const hooked = board.beats.findIndex((beat) => !beat.say || !board.hook.line.includes(beat.say));
  const hookBeats = Math.max(1, hooked);
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      {board.beats.map((beat, index) => {
        const from = Math.round(beat.from * FPS);
        const length = Math.round(beat.to * FPS) - from;
        return (
          <Sequence key={beat.from} from={from} durationInFrames={length}>
            <Beat board={board} index={index} length={length} spoken={spoken[index]} inHook={index < hooked} />
          </Sequence>
        );
      })}
      {frame < Math.round(board.beats[hookBeats - 1]!.to * FPS) ? <HookLine text={board.hook.line} frame={frame} /> : null}
      {audio.map((file) => (
        // Effects sit under the voice.
        <Audio key={file} src={staticFile(file)} volume={file === "effects.wav" && audio.includes("voice.wav") ? 0.35 : 1} />
      ))}
      {safeBox ? <SafeBox /> : null}
    </AbsoluteFill>
  );
};

const Beat = ({ board, index, length, spoken, inHook }: { board: Storyboard; index: number; length: number; spoken?: number; inHook: boolean }) => {
  const frame = useCurrentFrame();
  const beat = board.beats[index]!;
  const tag = tagFor(board, index);
  return (
    <AbsoluteFill>
      <scenes.Scene index={index} frame={frame} length={length} />
      {/* While the hook line is up, a beat that says part of it needs no caption. */}
      {beat.say && !inHook ? <Caption line={beat.say} frame={frame} length={spoken ? Math.round(spoken * FPS) : length} top={scenes.captionTop?.[index]} /> : null}
      {tag ? <Tag text={tag} dark={scenes.dark?.includes(index)} /> : null}
    </AbsoluteFill>
  );
};
