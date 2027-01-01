import React from "react";
import {AbsoluteFill, Audio, Composition, Img, Sequence, interpolate, registerRoot, spring, staticFile, useCurrentFrame, useVideoConfig} from "remotion";
import T from "timeline";

const ORANGE = "#ff6b35", NAVY = "#0b1626", PAPER = "#f7f4ef", GREEN = "#12a566", RED = "#c8102e";
const font = 'system-ui, "Segoe UI", sans-serif';
const textShadow = "0 4px 6px #000e, 0 0 24px #000c, 0 10px 40px #000a";
const edge = "drop-shadow(0 0 3px #fff) drop-shadow(0 0 3px #fff) drop-shadow(0 28px 36px #0008)";
const clamp = {extrapolateLeft: "clamp", extrapolateRight: "clamp"};
const usePop = () => {
  const f = useCurrentFrame(), {fps} = useVideoConfig();
  return (at, damping = 11) => spring({frame: f - at, fps, config: {damping, mass: 0.6}});
};

// A card that slams in: starts big, settles.
const Slam = ({at, style, children, tilt = 0}) => {
  const f = useCurrentFrame(), pop = usePop();
  if (f < at) return null;
  return <div style={{position: "absolute", transform: `scale(${interpolate(pop(at), [0, 1], [1.7, 1])}) rotate(${tilt}deg)`, ...style}}>{children}</div>;
};
const Bubble = ({children, style}) => <div style={{background: "#fff", color: NAVY, borderRadius: 36, padding: "26px 34px", fontSize: 44, fontWeight: 700, boxShadow: "0 16px 34px #0005", ...style}}>{children}</div>;
const Stamp = ({at, color, children, style, tilt = -12}) => (
  <Slam at={at} tilt={tilt} style={{border: `16px solid ${color}`, color, background: "#fffd", borderRadius: 30, padding: "14px 44px", fontSize: 130, fontWeight: 900, whiteSpace: "nowrap", ...style}}>{children}</Slam>
);


const Person = ({src, w, x, bottom = 0, at = 0, flip = false}) => {
  const pop = usePop();
  return <Img src={staticFile(src)} style={{position: "absolute", left: x, bottom, width: w, filter: edge, transform: `translateY(${interpolate(pop(at, 13), [0, 1], [900, 0])}px) scaleX(${flip ? -1 : 1})`}} />;
};
const Tag = ({at, children, style, tilt = -3}) => <Slam at={at} tilt={tilt} style={style}><Bubble style={{fontSize: 58}}>{children}</Bubble></Slam>;

// A paper-cut lorry, drawn facing right.
const Lorry = ({style}) => (
  <svg viewBox="0 0 800 480" style={{position: "absolute", overflow: "visible", filter: edge, ...style}}>
    <rect x="10" y="20" width="520" height="340" rx="24" fill="#fff" />
    <rect x="50" y="150" width="440" height="80" rx="14" fill={ORANGE} />
    <path d="M545 120 h140 q30 0 45 30 l55 110 q8 16 8 36 v64 h-248 z" fill="#ffd23f" />
    <path d="M580 155 h92 l45 95 h-137 z" fill="#bfe4ff" />
    <rect x="10" y="350" width="785" height="46" rx="20" fill="#2a3547" />
    {[150, 660].map((x) => <g key={x}><circle cx={x} cy="400" r="74" fill="#16202f" /><circle cx={x} cy="400" r="30" fill="#cfd5dd" /></g>)}
  </svg>
);


const Route = ({draw}) => (
  <svg viewBox="0 0 1000 900" style={{position: "absolute", left: 40, top: 210, width: 1000, filter: "drop-shadow(0 26px 40px #0008)"}}>
    <rect width="1000" height="900" rx="40" fill={PAPER} />
    {[250, 500, 750].map((x) => <path key={x} d={`M${x} 40 V860`} stroke="#d9d4ca" strokeWidth="30" />)}
    {[230, 450, 670].map((y) => <path key={y} d={`M40 ${y} H960`} stroke="#d9d4ca" strokeWidth="30" />)}
    <path d="M130 780 H500 V450 H750 V150 H880" fill="none" stroke={GREEN} strokeWidth="34" pathLength="1" strokeDasharray="1" strokeDashoffset={draw} />
    {[[130, 780], [500, 450], [750, 230], [880, 150]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="34" fill={ORANGE} />)}
  </svg>
);

const scenes = [
  // 0 hook (the two test versions differ here)
  () => {
    const b = T.variant === "b";
    return (
      <AbsoluteFill>
        <Person src="driver.png" w={1060} x={10} />
        <Tag at={10} style={{left: 110, top: 220}}>“Teach the AI your job.”</Tag>
        <Stamp at={b ? 4 : 66} color={RED} style={{left: b ? 250 : 120, top: 520}}>{b ? "STOP" : "LEFT OUT?"}</Stamp>
      </AbsoluteFill>
    );
  },
  // 1 every route typed in
  () => {
    const pop = usePop();
    return (
      <AbsoluteFill>
        <Person src="driver.png" w={1060} x={10} />
        {["Route 1", "Route 2", "Route 3", "Route 4"].map((r, i) => <Slam key={r} at={14 + i * 12} tilt={i % 2 ? 3 : -3} style={{left: i % 2 ? 560 : 80, top: 220 + i * 140}}><Bubble>{r} ✓</Bubble></Slam>)}
      </AbsoluteFill>
    );
  },
  // 2 looked perfect
  () => {
    const f = useCurrentFrame();
    return (
      <AbsoluteFill>
        <Route draw={interpolate(f, [2, 30], [1, 0], clamp)} />
        <Stamp at={30} color={GREEN} style={{left: 190, top: 1150}}>PERFECT</Stamp>
      </AbsoluteFill>
    );
  },
  // 3 the loading bay shuts at noon
  () => {
    const f = useCurrentFrame();
    const x = interpolate(f, [0, 50], [-820, -60], clamp);
    const shutter = interpolate(f, [20, 55], [80, 430], clamp);
    return (
      <AbsoluteFill>
        <svg viewBox="0 0 1080 900" style={{position: "absolute", left: 0, top: 420, width: 1080}}>
          <rect x="0" y="720" width="1080" height="180" fill="#3a4659" />
          <rect x="650" y="200" width="430" height="520" fill="#f7f4ef" />
          <rect x="700" y="290" width="360" height="430" fill="#16202f" />
          <rect x="700" y="290" width="360" height={shutter} fill="#8b96a8" />
          {Array.from({length: 10}, (_, i) => 320 + i * 42).filter((y) => y < 290 + shutter).map((y) => <rect key={y} x="700" y={y} width="360" height="8" fill="#647084" />)}
          <text x="865" y="262" textAnchor="middle" fontSize="52" fontWeight="900" fill={NAVY}>LOADING BAY</text>
        </svg>
        <Lorry style={{left: x, top: 880, width: 700}} />
        <Slam at={6} tilt={-4} style={{left: 370, top: 170, background: NAVY, color: "#ffd23f", borderRadius: 30, padding: "20px 50px", fontSize: 130, fontWeight: 900}}>12:00</Slam>
        <Stamp at={56} color={RED} style={{left: 300, top: 390}}>SHUT</Stamp>
      </AbsoluteFill>
    );
  },
  // 4 he knew
  () => (
    <AbsoluteFill>
      <Person src="driver.png" w={1060} x={10} />
      <Slam at={8} tilt={-4} style={{left: 260, top: 200, background: "#fff", color: NAVY, borderRadius: 90, padding: "30px 110px 60px", fontSize: 150, fontWeight: 900, boxShadow: "0 24px 44px #0007"}}>…</Slam>
      <Stamp at={26} color={RED} style={{left: 140, top: 520}}>HE KNEW</Stamp>
    </AbsoluteFill>
  ),
  // 5 why help
  () => (
    <AbsoluteFill>
      <Person src="driver.png" w={1060} x={10} />
      <Tag at={8} style={{left: 80, top: 240}}>“Help it replace me?”</Tag>
      {[[110, 520, 30], [830, 430, 44]].map(([x, y, at]) => <Slam key={at} at={at} tilt={x > 500 ? 14 : -14} style={{left: x, top: y, fontSize: 260, fontWeight: 900, color: "#fff", textShadow}}>?</Slam>)}
    </AbsoluteFill>
  ),
  // 6 in writing
  () => {
    const f = useCurrentFrame();
    return (
      <AbsoluteFill>
        <div style={{position: "absolute", left: 140, top: 230, width: 800, height: 960, background: "#fff", borderRadius: 30, boxShadow: "0 26px 50px #0007", padding: 70, color: NAVY, transform: "rotate(-3deg)"}}>
          <div style={{fontSize: 80, fontWeight: 900, lineHeight: 1.15}}>What’s in it for you</div>
          {[0, 1, 2, 3, 4].map((i) => <div key={i} style={{height: 30, marginTop: 90, borderRadius: 15, background: "#c9ced6", width: `${interpolate(f, [14 + i * 9, 26 + i * 9], [0, 92 - (i % 3) * 14], clamp)}%`}} />)}
        </div>
        <Stamp at={62} color={GREEN} style={{left: 150, top: 1130}}>IN WRITING</Stamp>
      </AbsoluteFill>
    );
  },
  // 7 ask again
  () => (
    <AbsoluteFill>
      <Person src="driver.png" w={1060} x={10} />
      <Tag at={4} style={{left: 90, top: 260}}>“Can you teach it now?”</Tag>
      <Stamp at={18} color={GREEN} style={{left: 300, top: 520}}>ASK ✓</Stamp>
    </AbsoluteFill>
  ),
];
const backgrounds = [ORANGE, NAVY, ORANGE, "#5fb4ea", RED, NAVY, ORANGE, ORANGE];

// Up to three words at a time; the one being said turns yellow and jumps.
const Caption = ({words}) => {
  const f = useCurrentFrame(), pop = usePop();
  const groups = [];
  words.forEach((w) => {
    const g = groups[groups.length - 1];
    if (!g || g.length === 3 || /[.?,]$/.test(g[g.length - 1][0])) groups.push([w]); else g.push(w);
  });
  const group = [...groups].reverse().find((g) => f >= g[0][1]) || groups[0];
  const now = [...group].reverse().find((w) => f >= w[1]) || group[0];
  return (
    <div style={{position: "absolute", left: 40, right: 40, bottom: 190, display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: 48, transform: `scale(${interpolate(pop(group[0][1], 9), [0, 1], [0.6, 1])}) rotate(-2deg)`}}>
      {group.map((w) => (
        <span key={w[1] + w[0]} style={{fontSize: 108, fontWeight: 900, lineHeight: 1.1, textTransform: "uppercase", color: w === now ? "#ffd23f" : "#fff", WebkitTextStroke: "14px #0b1626", paintOrder: "stroke fill", textShadow: "0 10px 0 #000a", display: "inline-block", transform: `scale(${w === now ? interpolate(pop(w[1], 8), [0, 1], [1.15, 1]) : 1})`}}>{w[0]}</span>
      ))}
    </div>
  );
};

const Burst = ({at, x, y}) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [at, at + 22], [0, 1], clamp);
  if (f < at || p >= 1) return null;
  return <>{Array.from({length: 26}, (_, k) => {
    const a = k * 2.399, d = (380 + (k % 5) * 90) * (1 - (1 - p) ** 3);
    return <div key={k} style={{position: "absolute", left: x + Math.cos(a) * d, top: y + Math.sin(a) * d + p * p * 260, width: 36, height: 20, borderRadius: 6, background: ["#ffd23f", "#fff", ORANGE, GREEN][k % 4], opacity: 1 - p, transform: `rotate(${k * 47 + f * 18}deg)`}} />;
  })}</>;
};

const Scene = ({i, dur}) => {
  const f = useCurrentFrame(), pop = usePop();
  const hits = {0: [10, 66], 1: [14, 26, 38, 50], 2: [30], 3: [56], 4: [26], 5: [30, 44], 6: [62], 7: [18]}[i] || [];
  const shake = Math.max(0, ...hits.map((h) => (f >= h && f < h + 9 ? 1 - (f - h) / 9 : 0))) * 30;
  // a new camera framing every 1.2 s, each one still creeping in
  const cut = Math.floor(f / 36), step = [1, 1.13, 1.04, 1.18][cut % 4];
  const punch = i === 2 || i === 3 || i === 6 ? 1 : step;
  const enter = pop(0, 14);
  const side = i % 2 ? 1 : -1;
  const Body = scenes[i];
  return (
    <AbsoluteFill style={{background: backgrounds[i], overflow: "hidden"}}>
      <Img src={staticFile(`bg${i}.jpg`)} style={{position: "absolute", width: "100%", height: "100%", transform: `scale(${1.04 + f / 1400})`}} />
      <div style={{position: "absolute", left: -860, top: -440, width: 2800, height: 2800, background: "repeating-conic-gradient(#ffffff14 0deg 9deg, #0000 9deg 20deg)", transform: `rotate(${f * 1.4 * side + i * 31}deg)`}} />
      <AbsoluteFill style={{transform: `translate(${interpolate(enter, [0, 1], [side * 700, 0]) + Math.sin(f * 2.9) * shake}px, ${Math.cos(f * 3.7) * shake}px) scale(${punch * interpolate(enter, [0, 1], [1.5, 1]) * (1 + (f % 36) / 900)}) rotate(${(cut % 2 ? 1.6 : -1) + interpolate(enter, [0, 1], [side * 9, 0])}deg)`, transformOrigin: "540px 760px", filter: `blur(${Math.max(0, 14 - f * 4)}px) saturate(1.25) contrast(1.06)`}}><Body /></AbsoluteFill>
      {i === 7 && <Burst at={18} x={540} y={620} />}
      <AbsoluteFill style={{background: "linear-gradient(transparent 64%, #000c 100%)"}} />
      <AbsoluteFill style={{background: "#fff", opacity: i === 0 ? 0 : interpolate(f, [0, 5], [0.9, 0], clamp)}} />
    </AbsoluteFill>
  );
};

const Reel = () => (
  <AbsoluteFill style={{fontFamily: font, background: NAVY}}>
    {T.beats.map((b, i) => {
      const from = i === 0 ? 0 : b.from;
      const dur = (i === T.beats.length - 1 ? T.frames : T.beats[i + 1].from) - from;
      return (
        <Sequence key={i} from={from} durationInFrames={dur}>
          <Scene i={i} dur={dur} />
          <Caption words={b.words} />
        </Sequence>
      );
    })}
    <Img src={staticFile("logo.svg")} style={{position: "absolute", right: 24, bottom: 24, width: 82, filter: "brightness(0) invert(1)"}} />
    <Audio src={staticFile("final.wav")} />
  </AbsoluteFill>
);

registerRoot(() => <Composition id="Reel" component={Reel} width={1080} height={1920} fps={30} durationInFrames={T.frames} />);
