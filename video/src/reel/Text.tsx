// The words any Reel can use: the hook line, captions, the source or "example" tag, and the safe box.
import { Img, staticFile } from "remotion";
import { FONT, MUTED, NAVY, ORANGE, PAPER } from "../brand.ts";
import { chunks, land, mix } from "./moves.ts";

/** Words and anything the story needs stay inside this. platforms.md says where it comes from. */
export const SAFE = { left: 60, right: 1020, lowRight: 900, lowFrom: 840, top: 270, bottom: 1420 } as const;

/** Readable by frame 15, and already there on frame 0, so the first frame works as a photo. */
export const HookLine = ({ text, frame }: { text: string; frame: number }) => (
  <div
    style={{
      position: "absolute",
      left: SAFE.left,
      width: SAFE.right - SAFE.left,
      top: SAFE.top + 20,
      fontFamily: FONT,
      fontWeight: 800,
      // A two-sentence hook needs the smaller of the two sizes to leave room for the picture.
      fontSize: text.length > 60 ? 96 : 104,
      lineHeight: 1.04,
      letterSpacing: -2.5,
      color: NAVY,
      textWrap: "balance",
      transform: `scale(${mix(land(frame, 0, 12), 0.94, 1)})`,
      transformOrigin: "left top",
    }}
  >
    {text}
  </div>
);

/** Words over pictures carry a shadow and no plate. */
const SHADOW = "0 0 6px rgba(0,0,0,.95), 0 3px 4px rgba(0,0,0,.9), 0 0 24px rgba(0,0,0,.7)";
/** Leon's place for captions, below the middle of the lower third. */
export const CAPTION_TOP = 1500;

/** Our mark, small, in the frame's own corner. The piece's folder holds the logo file. */
export const Mark = () => (
  <div style={{ position: "absolute", right: 28, bottom: 28, display: "flex", alignItems: "center", gap: 10, fontFamily: FONT, fontWeight: 700, fontSize: 30, color: "#fff", textShadow: SHADOW }}>
    <Img src={staticFile("logo.svg")} onError={() => undefined} style={{ height: 34, filter: "drop-shadow(0 0 3px #fff)" }} />
    Connective Labs
  </div>
);

export const Caption = ({ line, frame, length, top = CAPTION_TOP }: { line: string; frame: number; length: number; top?: number }) => {
  const parts = chunks(line);
  const weights = parts.map((part) => part.length);
  const total = weights.reduce((a, b) => a + b, 0);
  let at = 0;
  const index = weights.findIndex((weight) => frame < (at += (weight / total) * length));
  const text = parts[index === -1 ? parts.length - 1 : index];
  return (
    <div style={{ position: "absolute", left: SAFE.left, width: SAFE.lowRight - SAFE.left, top, display: "flex", justifyContent: "center" }}>
      <span style={{ fontFamily: FONT, fontWeight: 800, fontSize: 64, lineHeight: 1.2, color: "#fff", textShadow: SHADOW, whiteSpace: "nowrap" }}>
        {text}
      </span>
    </div>
  );
};

export const Tag = ({ text, dark }: { text: string; dark?: boolean }) => (
  <div style={{ position: "absolute", left: SAFE.left, top: 1372, fontFamily: FONT, fontSize: 34, fontWeight: 600, color: dark ? PAPER : MUTED, background: dark ? "rgba(255,255,255,.12)" : "rgba(255,255,255,.85)", borderRadius: 10, padding: "0 14px", lineHeight: "40px" }}>
    {text}
  </div>
);

export const SafeBox = () => (
  <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
    <path d={`M${SAFE.left} ${SAFE.top}H${SAFE.right}V${SAFE.lowFrom}H${SAFE.lowRight}V${SAFE.bottom}H${SAFE.left}Z`} fill="none" stroke={ORANGE} strokeWidth={4} strokeDasharray="16 10" />
  </svg>
);
