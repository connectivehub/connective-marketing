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

const Page = ({n, style, ticked}) => (
  <div style={{position: "absolute", width: 380, height: 500, background: "#fff", borderRadius: 16, boxShadow: "0 18px 36px #0006", padding: 36, color: NAVY, ...style}}>
    <div style={{fontSize: 52, fontWeight: 900}}>Page {n}</div>
    {[92, 75, 86, 60, 80, 70].map((w, i) => <div key={i} style={{height: 20, width: `${w}%`, background: "#c9ced6", borderRadius: 10, marginTop: 34}} />)}
    {ticked && <div style={{position: "absolute", right: 20, top: 8, color: GREEN, fontSize: 110, fontWeight: 900}}>✓</div>}
  </div>
);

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

// Guard house, height bar and road.
const Gate = ({tilt = 0}) => (
  <svg viewBox="0 0 1080 900" style={{position: "absolute", left: 0, top: 420, width: 1080}}>
    <rect x="0" y="720" width="1080" height="180" fill="#3a4659" />
    {[0, 220, 440, 660, 880].map((x) => <rect key={x} x={x + 40} y="800" width="120" height="18" fill="#fff" />)}
    <rect x="840" y="330" width="220" height="390" fill="#f7f4ef" />
    <rect x="880" y="390" width="140" height="110" fill="#bfe4ff" />
    <rect x="815" y="300" width="270" height="50" rx="10" fill={NAVY} />
    <g transform={`rotate(${tilt} 850 250)`}>
      <rect x="180" y="220" width="690" height="60" fill="#ffd23f" />
      {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${200 + i * 115} 220 h50 l-40 60 h-50 z`} fill={NAVY} />)}
    </g>
    <rect x="840" y="190" width="34" height="140" fill={NAVY} />
    <rect x="195" y="128" width="620" height="92" rx="16" fill={NAVY} />
    <text x="505" y="196" textAnchor="middle" fontSize="70" fontWeight="900" fill="#fff">LOW HEADROOM</text>
  </svg>
);

const Notes = ({n, from = 0, every = 4}) => {
  const pop = usePop();
  const text = ["Back gate for lorries", "Call guard first", "Lift B only", "No drop-off 12 to 1", "Ask for Mr Lim", "Park at bay 3"];
  return <>{Array.from({length: n}, (_, i) => {
    const p = pop(from + i * every, 10);
    return p > 0.01 && <div key={i} style={{position: "absolute", left: 60 + (i % 3) * 320 + (i % 2) * 18, top: 200 + Math.floor(i / 3) * 235, width: 280, height: 210, background: ["#ffd23f", "#fff", "#d8f5e6"][i % 3], color: NAVY, padding: 24, fontSize: 40, fontWeight: 800, boxShadow: "0 14px 26px #0006", transform: `scale(${interpolate(p, [0, 1], [1.8, 1])}) rotate(${(i % 5) * 2 - 4}deg)`}}>{text[i % 6]}<div style={{fontSize: 30, marginTop: 14, color: "#556"}}>because…</div></div>;
  })}</>;
};

const scenes = [
  // 0 hook
  () => (
    <AbsoluteFill>
      <Person src="woman.png" w={940} x={70} />
      <Stamp at={34} color={RED} style={{left: 130, top: 420}}>RESIGNED</Stamp>
      {[[80, 240, 70], [820, 330, 84]].map(([x, y, at]) => <Slam key={at} at={at} tilt={x > 500 ? 14 : -14} style={{left: x, top: y, fontSize: 260, fontWeight: 900, color: "#fff", textShadow}}>?</Slam>)}
    </AbsoluteFill>
  ),
  // 1 you think it's easy
  () => {
    const pop = usePop();
    return (
      <AbsoluteFill>
        <div style={{position: "absolute", left: 160, top: 240, width: 760, height: 900, background: "#fff", borderRadius: 30, boxShadow: "0 26px 50px #0007", padding: 60, color: NAVY, transform: "rotate(-3deg)"}}>
          <div style={{fontSize: 80, fontWeight: 900}}>Handover</div>
          {["Orders", "Routes", "Customers", "Done!"].map((t, i) => <div key={t} style={{fontSize: 72, fontWeight: 800, marginTop: 70}}><span style={{color: GREEN, display: "inline-block", width: 110, transform: `scale(${pop(12 + i * 12, 8)})`}}>✓</span>{t}</div>)}
        </div>
        <Stamp at={52} color={GREEN} style={{left: 360, top: 1085}}>EASY</Stamp>
      </AbsoluteFill>
    );
  },
  // 2 six neat pages
  () => {
    const f = useCurrentFrame(), pop = usePop();
    return (
      <AbsoluteFill>
        {Array.from({length: 6}, (_, i) => {
          const p = pop(i * 7, 13);
          return <Page key={i} n={i + 1} ticked={f >= 62 + i * 9} style={{left: 100 + (i % 2) * 490, top: 150 + Math.floor(i / 2) * 330, transform: `translateY(${interpolate(p, [0, 1], [1600, 0])}px) rotate(${[-5, 4, 3, -4, -2, 5][i]}deg) scale(0.86)`}} />;
        })}
      </AbsoluteFill>
    );
  },
  // 3 stuck at the gate
  () => {
    const f = useCurrentFrame();
    const x = interpolate(f, [0, 38], [-820, -70], clamp);
    const hit = f >= 38;
    return (
      <AbsoluteFill>
        <Gate tilt={hit ? 5 : 0} />
        <Lorry style={{left: x, top: 660, width: 800, transform: `rotate(${hit ? -3 : 0}deg)`}} />
        <Tag at={4} style={{left: 70, top: 170}}>Day one. Condo gate.</Tag>
        <Stamp at={40} color={RED} style={{left: 270, top: 300}}>STUCK</Stamp>
      </AbsoluteFill>
    );
  },
  // 4 back entrance
  () => {
    const f = useCurrentFrame();
    const draw = interpolate(f, [12, 62], [1, 0], clamp);
    return (
      <AbsoluteFill>
        <svg viewBox="0 0 1000 1100" style={{position: "absolute", left: 40, top: 170, width: 1000, filter: "drop-shadow(0 26px 40px #0008)"}}>
          <rect width="1000" height="1100" rx="40" fill={PAPER} />
          <rect x="250" y="300" width="500" height="460" rx="20" fill="#c9ced6" />
          <text x="500" y="550" textAnchor="middle" fontSize="90" fontWeight="900" fill={NAVY}>CONDO</text>
          <path d="M500 1060 V790" stroke={RED} strokeWidth="34" strokeDasharray="50 30" />
          <path d="M500 1060 H110 V140 H500 V285" fill="none" stroke={GREEN} strokeWidth="34" pathLength="1" strokeDasharray="1" strokeDashoffset={draw} />
          <text x="560" y="900" fontSize="58" fontWeight="900" fill={RED}>Front ✕</text>
          <text x="560" y="150" fontSize="58" fontWeight="900" fill={GREEN}>Back ✓</text>
        </svg>
        <Stamp at={78} color={RED} style={{left: 95, top: 1170}}>NOT WRITTEN</Stamp>
      </AbsoluteFill>
    );
  },
  // 5 she does it without thinking
  () => (
    <AbsoluteFill>
      <Person src="woman.png" w={940} x={70} />
      <Slam at={10} tilt={-4} style={{left: 130, top: 170, width: 760, background: "#fff", color: NAVY, borderRadius: 90, padding: "56px 40px", textAlign: "center", fontSize: 76, fontWeight: 900, boxShadow: "0 24px 44px #0007"}}>“Back gate, obviously.”</Slam>
    </AbsoluteFill>
  ),
  // 6 let him do it while she is here
  () => (
    <AbsoluteFill>
      <Person src="man.png" w={560} x={20} at={0} />
      <Person src="woman.png" w={640} x={460} at={8} />
      <Tag at={22} style={{left: 60, top: 260}}>He does the job.</Tag>
      <Tag at={56} tilt={3} style={{left: 420, top: 520}}>She corrects him.</Tag>
    </AbsoluteFill>
  ),
  // 7 every correction on paper
  () => <AbsoluteFill><Notes n={12} every={5} /></AbsoluteFill>,
  // 8 he knows now
  () => (
    <AbsoluteFill>
      <div style={{opacity: 0.35}}><Notes n={12} from={-100} every={1} /></div>
      <Person src="man.png" w={780} x={150} />
      <Stamp at={26} color={GREEN} style={{left: 140, top: 250}}>HE KNOWS</Stamp>
    </AbsoluteFill>
  ),
];
const backgrounds = [ORANGE, NAVY, ORANGE, "#5fb4ea", NAVY, RED, ORANGE, NAVY, ORANGE];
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
  const hits = {0: [34, 70, 84], 1: [52], 2: [0, 14, 28], 3: [38, 40], 4: [78], 5: [10], 6: [22, 56], 8: [26]}[i] || [];
  const shake = Math.max(0, ...hits.map((h) => (f >= h && f < h + 9 ? 1 - (f - h) / 9 : 0))) * 30;
  // a new camera framing every 1.2 s, each one still creeping in
  const cut = Math.floor(f / 36), step = [1, 1.13, 1.04, 1.18][cut % 4];
  const punch = i === 3 || i === 4 || i === 7 ? 1 : step;
  const enter = pop(0, 14);
  const side = i % 2 ? 1 : -1;
  const Body = scenes[i];
  return (
    <AbsoluteFill style={{background: backgrounds[i], overflow: "hidden"}}>
      <Img src={staticFile(`bg${i}.jpg`)} style={{position: "absolute", width: "100%", height: "100%", transform: `scale(${1.04 + f / 1400})`}} />
      <div style={{position: "absolute", left: -860, top: -440, width: 2800, height: 2800, background: "repeating-conic-gradient(#ffffff14 0deg 9deg, #0000 9deg 20deg)", transform: `rotate(${f * 1.4 * side + i * 31}deg)`}} />
      <AbsoluteFill style={{transform: `translate(${interpolate(enter, [0, 1], [side * 700, 0]) + Math.sin(f * 2.9) * shake}px, ${Math.cos(f * 3.7) * shake}px) scale(${punch * interpolate(enter, [0, 1], [1.5, 1]) * (1 + (f % 36) / 900)}) rotate(${(cut % 2 ? 1.6 : -1) + interpolate(enter, [0, 1], [side * 9, 0])}deg)`, transformOrigin: "540px 760px", filter: `blur(${Math.max(0, 14 - f * 4)}px) saturate(1.25) contrast(1.06)`}}><Body /></AbsoluteFill>
      {i === 8 && <Burst at={26} x={540} y={420} />}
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
