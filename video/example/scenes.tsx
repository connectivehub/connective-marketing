// A six-second example of GSAP, Three.js and Lottie in one Reel, all asked for by frame.
// A piece of your own lives outside this repo, and imports the same parts as "reel-kit/gsap.ts" and so on.
//   npm run reel -- look video/example       stills of it on one page
//   npm run reel -- render video/example     the video
import { Lottie } from "@remotion/lottie";
import { AbsoluteFill, Sequence } from "remotion";
import { wordStarts } from "../../lib/reels/motion.ts";
import { useTrack } from "../src/reel/gsap.ts";
import tick from "../src/reel/lottie/tick.json" with { type: "json" };
import { along, Board, Coin, type Face, Line, onFrame, Ring, Tile } from "../src/reel/Solid.tsx";
import { Words } from "../src/reel/Words.tsx";

export const dark = [0, 1];
const INK = "#0b1626";
const START: [number, number] = [0, -1.3];
const HOME: [number, number] = [-0.6, 1.5];
const BOW = 0.25;
const COIN = { x: 0.75, z: 1.5 };

/** Draws a 24 by 24 outline icon, such as one from Lucide (ISC licence). */
const icon = (ground: string, ...paths: string[]): Face => (g, size) => {
  g.fillStyle = ground;
  g.fillRect(0, 0, size, size);
  g.translate(size * 0.18, size * 0.18);
  g.scale((size * 0.64) / 24, (size * 0.64) / 24);
  Object.assign(g, { strokeStyle: INK, lineWidth: 2, lineCap: "round", lineJoin: "round" });
  for (const path of paths) g.stroke(new Path2D(path));
};
const parcel = icon("#fdfbf8", "M21 8v8a2 2 0 0 1-1 1.7l-7 4a2 2 0 0 1-2 0l-7-4A2 2 0 0 1 3 16V8a2 2 0 0 1 1-1.7l7-4a2 2 0 0 1 2 0l7 4A2 2 0 0 1 21 8Z", "M3.3 7 12 12l8.7-5", "M12 22V12");
const house = icon("#fdfbf8", "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z", "M9 21v-7h6v7");
const question = icon("#ff6b35", "M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3", "M12 17h.01");
const blank = icon("#7ddba8");

const WORDS = [{ words: ["A", "parcel", "lands."], lines: [3] }, { words: ["Now", "it", "knows", "the", "way."], lines: [3, 2] }];

export const Scene = ({ index, frame }: { index: number; frame: number }) => (
  <AbsoluteFill>
    {index === 0 ? <Lands frame={frame} /> : <Rides frame={frame} />}
    <Words {...WORDS[index]!} starts={wordStarts(WORDS[index]!.words.length, "steady")} frame={frame} />
  </AbsoluteFill>
);

const Lands = ({ frame }: { frame: number }) => {
  const [, word2, word3] = wordStarts(3, "steady") as [number, number, number];
  const s = useTrack(frame, () => ({ far: 16.5, y: 1.4, turn: -40, ring: 0, line: 0, house: 0, coin: 0, ring2: 0 }), (tl, s) => {
    tl.to(s, { far: 15, duration: 2.2, ease: "power2.out" }, 0);
    tl.to(s, { y: 0.52, duration: 0.5, ease: "bounce.out" }, word2 - 0.1).to(s, { turn: 0, duration: 0.5, ease: "back.out(1.6)" }, word2 - 0.1).to(s, { ring: 1, duration: 0.7, ease: "power2.out" }, word2 + 0.08);
    tl.to(s, { line: 1, duration: 0.45, ease: "power2.inOut" }, word3).to(s, { house: 1, duration: 0.4, ease: "back.out(2)" }, word3 + 0.3).to(s, { coin: 1, duration: 0.4, ease: "back.out(2)" }, word3 + 0.42).to(s, { ring2: 1, duration: 0.7, ease: "power2.out" }, word3 + 0.45);
  });
  return (
    <Board camera={{ z: -0.35, far: s.far, above: 46 }}>
      <Line from={START} to={HOME} bow={BOW} drawn={s.line} />
      <Tile face={parcel} x={START[0]} z={START[1]} y={s.y} turn={s.turn} />
      <Ring p={s.ring} x={START[0]} z={START[1]} size={1.8} />
      <Tile face={house} x={HOME[0]} z={HOME[1]} scale={s.house} />
      <Coin front={question} back={blank} {...COIN} scale={s.coin} />
      <Ring p={s.ring2} {...COIN} size={1.2} />
    </Board>
  );
};

const Rides = ({ frame }: { frame: number }) => {
  const at = wordStarts(5, "steady") as [number, number, number, number, number];
  const s = useTrack(frame, () => ({ far: 15, z: -0.35, above: 46, heat: 0, lift: 0, p: 0, size: 1, nod: 50, ring: 0, flip: 0, up: 0.12, ring2: 0 }), (tl, s) => {
    tl.to(s, { far: 16.5, z: -0.25, above: 54, duration: 1.1, ease: "power3.inOut" }, 0).to(s, { heat: 1, duration: 0.2 }, at[0]);
    tl.to(s, { lift: 0.5, duration: 0.25, ease: "back.out(2)" }, at[1]).to(s, { p: 1, duration: 0.55, ease: "power2.inOut" }, at[2] - 0.1).to(s, { lift: 0, duration: 0.2, ease: "power2.in" }, at[3] - 0.1);
    tl.to(s, { size: 0, duration: 0.18, ease: "power2.in" }, at[3]).to(s, { nod: 22, duration: 0.12 }, at[3] + 0.06).to(s, { nod: 50, duration: 0.7, ease: "elastic.out(1,0.4)" }, at[3] + 0.18).to(s, { ring: 1, duration: 0.7, ease: "power2.out" }, at[3] + 0.06);
    tl.to(s, { flip: 180, duration: 0.4, ease: "back.out(1.5)" }, at[4]).to(s, { up: 0.8, duration: 0.18, ease: "power2.out" }, at[4]).to(s, { up: 0.12, duration: 0.2, ease: "power2.in" }, at[4] + 0.2).to(s, { ring2: 1, duration: 0.8, ease: "power2.out" }, at[4] + 0.38).to(s, { heat: 0, duration: 0.6 }, at[4]);
  });
  const here = along(START, HOME, s.p, BOW);
  const camera = { z: s.z, far: s.far, above: s.above };
  const coin = onFrame(camera, { ...COIN, y: 0.2 });
  const across = coin.unit * 1.1;
  return (
    <>
      <Board camera={camera}>
        <Line from={START} to={HOME} bow={BOW} heat={s.heat} />
        <Tile face={parcel} x={here.x} z={here.z} y={0.52 + s.lift} scale={s.size} />
        <Tile face={house} x={HOME[0]} z={HOME[1]} lean={s.nod} />
        <Ring p={s.ring} x={HOME[0]} z={HOME[1]} size={1.8} />
        <Coin front={question} back={blank} {...COIN} y={s.up} flip={s.flip} />
        <Ring p={s.ring2} {...COIN} size={1.6} />
      </Board>
      {/* A Lottie file starts with its Sequence, and Remotion moves it along by frame. This one lies flat on the coin. */}
      <Sequence from={Math.round((at[4] + 0.3) * 30)}>
        <Lottie animationData={tick} style={{ position: "absolute", left: coin.left - across / 2, top: coin.top - across / 2, width: across, height: across, transform: `scaleY(${Math.sin((s.above * Math.PI) / 180)})` }} loop={false} />
      </Sequence>
    </>
  );
};
