import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { FONT, FPS, MUTED, NAVY, ORANGE, PAPER } from "./brand.ts";

/** One bar for each case: what got through, and what piled up behind the limit. */
export type InfographicProps = {
  title: string;
  limit: { value: number; label: string };
  rows: { label: string; done: number; waiting: number }[];
  doneLabel: string;
  waitingLabel: string;
  ending: string;
  note: string;
};

const INTRO = 1.4 * FPS;
const ROW = 2.4 * FPS;
const HOLD = 4.5 * FPS;
const WIDTH = 920;

export const infographicFrames = ({ rows }: InfographicProps): number => Math.round(INTRO + rows.length * ROW + HOLD);

const ease = (frame: number, from: number, length: number): number =>
  interpolate(frame, [from, from + length], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

export const Infographic = ({ title, limit, rows, doneLabel, waitingLabel, ending, note }: InfographicProps) => {
  const frame = useCurrentFrame();
  const most = Math.max(limit.value, ...rows.map((row) => row.done + row.waiting));
  const scale = WIDTH / most;
  const pitch = Math.min(228, 690 / rows.length);
  const last = INTRO + rows.length * ROW;

  return (
    <AbsoluteFill style={{ background: PAPER, color: NAVY, fontFamily: FONT, padding: 80 }}>
      {/* The first frame is also the picture people see before it plays. */}
      <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.08, letterSpacing: -1.5, height: 240 }}>{title}</div>

      <div style={{ position: "relative", height: 760, marginTop: 10 }}>
        <div style={{ position: "absolute", left: limit.value * scale, top: 48, bottom: 0, borderLeft: `4px dashed ${NAVY}`, opacity: 0.55 }} />
        <div style={{ position: "absolute", right: WIDTH - limit.value * scale, top: 0, fontSize: 30, fontWeight: 600, whiteSpace: "nowrap" }}>
          {limit.label}
        </div>
        {rows.map((row, index) => {
          const start = INTRO + index * ROW;
          const done = ease(frame, start + 8, 24);
          const waiting = ease(frame, start + 32, 18);
          return (
            <div key={row.label} style={{ position: "absolute", top: 78 + index * pitch, left: 0, width: WIDTH, opacity: ease(frame, start, 10) }}>
              <div style={{ fontSize: 34, fontWeight: 600, marginBottom: 12 }}>{row.label}</div>
              <div style={{ display: "flex", height: 82 }}>
                <div style={{ width: row.done * scale * done, background: ORANGE, borderRadius: 8, overflow: "hidden", display: "flex", alignItems: "center" }}>
                  <span style={{ fontSize: 38, fontWeight: 800, paddingLeft: 24, whiteSpace: "nowrap" }}>{`${row.done} ${doneLabel}`}</span>
                </div>
                {row.waiting > 0 ? (
                  <div
                    style={{
                      width: Math.max(0, row.waiting * scale * waiting - 6),
                      marginLeft: 6,
                      borderRadius: 8,
                      overflow: "hidden",
                      display: "flex",
                      alignItems: "center",
                      background: `repeating-linear-gradient(135deg, #cfd5dc 0 12px, #e2e6ea 12px 24px)`,
                    }}
                  >
                    <span style={{ fontSize: 30, fontWeight: 600, paddingLeft: 16, lineHeight: 1.05 }}>
                      {row.waiting}
                      <br />
                      {waitingLabel}
                    </span>
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ position: "absolute", left: 80, right: 80, bottom: 130, fontSize: 46, fontWeight: 800, lineHeight: 1.15, textWrap: "balance", opacity: ease(frame, last, 14) }}>
        {ending}
      </div>
      <div style={{ position: "absolute", left: 80, right: 80, bottom: 62, display: "flex", justifyContent: "space-between", fontSize: 28, color: MUTED }}>
        <span>{note}</span>
        <span style={{ fontWeight: 600 }}>Connective Labs</span>
      </div>
    </AbsoluteFill>
  );
};
