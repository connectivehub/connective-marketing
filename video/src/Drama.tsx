import { AbsoluteFill, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { FONT, FPS, NAVY, ORANGE } from "./brand.ts";

export type DramaProps = {
  clips: { src: string; seconds: number; captions: { from: number; to: number; text: string }[] }[];
  end: { line: string; by: string };
};

const END = 3 * FPS;
const frames = (seconds: number): number => Math.round(seconds * FPS);

export const dramaFrames = ({ clips }: DramaProps): number =>
  clips.reduce((sum, { seconds }) => sum + frames(seconds), 0) + END;

// Kept off the bottom fifth, where Instagram puts its own buttons and text.
const Caption = ({ text }: { text: string }) => (
  <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 460 }}>
    <div style={{ maxWidth: 860, padding: "18px 30px", borderRadius: 16, background: "rgba(11, 22, 38, 0.82)", color: "#fff", fontFamily: FONT, fontSize: 54, fontWeight: 600, lineHeight: 1.2, textAlign: "center", textWrap: "balance" }}>
      {text}
    </div>
  </AbsoluteFill>
);

const End = ({ line, by }: DramaProps["end"]) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 10], [0, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: NAVY, color: "#fff", fontFamily: FONT, justifyContent: "center", padding: 100 }}>
      <div style={{ opacity }}>
        <div style={{ width: 96, height: 10, background: ORANGE, marginBottom: 44 }} />
        <div style={{ fontSize: 88, fontWeight: 800, lineHeight: 1.1, letterSpacing: -2 }}>{line}</div>
        <div style={{ marginTop: 48, fontSize: 40, opacity: 0.8 }}>{by}</div>
      </div>
    </AbsoluteFill>
  );
};

export const Drama = ({ clips, end }: DramaProps) => {
  let start = 0;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {clips.map((clip) => {
        const from = start;
        start += frames(clip.seconds);
        return (
          <Sequence key={clip.src} from={from} durationInFrames={frames(clip.seconds)}>
            <OffthreadVideo src={staticFile(clip.src)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            {clip.captions.map((caption) => (
              <Sequence key={caption.text} from={frames(caption.from)} durationInFrames={frames(caption.to - caption.from)}>
                <Caption text={caption.text} />
              </Sequence>
            ))}
          </Sequence>
        );
      })}
      <Sequence from={start} durationInFrames={END}>
        <End {...end} />
      </Sequence>
    </AbsoluteFill>
  );
};
