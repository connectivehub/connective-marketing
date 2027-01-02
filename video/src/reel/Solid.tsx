// Solid objects in a Reel, with Three.js. A lit board, tiles and coins with a drawn face, lines on the board, and a ring for a landing.
// Every part takes plain numbers, so its moves come from useTrack, moves.ts or anything else that knows the frame.
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { type ReactNode, useLayoutEffect, useMemo } from "react";
import { useVideoConfig } from "remotion";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { NAVY, ORANGE, PAPER } from "../brand.ts";

export type Camera = { x?: number; y?: number; z?: number; /** How far away. */ far?: number; /** Degrees above the board: 90 looks straight down. */ above?: number; /** Degrees round it. */ round?: number };
type Place = { x?: number; y?: number; z?: number };
/** Draws one face on a square canvas. Use the real logo file with drawImage, and never redraw a logo. */
export type Face = (ctx: CanvasRenderingContext2D, size: number) => void;

const rad = (degrees: number) => (degrees * Math.PI) / 180;

const FOV = 24;
const aim = (camera: THREE.Camera, { x = 0, y = 0, z = 0, far = 14, above = 52, round = 0 }: Camera) => {
  camera.position.set(x + Math.sin(rad(round)) * Math.cos(rad(above)) * far, y + Math.sin(rad(above)) * far, z + Math.cos(rad(round)) * Math.cos(rad(above)) * far);
  camera.lookAt(x, y, z);
};
const Aim = (place: Camera) => {
  aim(useThree((state) => state.camera), place);
  return null;
};

/** Where a point on the board falls on the frame, and how many pixels one unit is there. For laying a Lottie or a word over a solid thing. */
export const onFrame = (place: Camera, { x = 0, y = 0, z = 0 }: Place, width = 1080, height = 1920): { left: number; top: number; unit: number } => {
  const camera = new THREE.PerspectiveCamera(FOV, width / height, 0.3, 90);
  aim(camera, place);
  camera.updateMatrixWorld();
  const point = new THREE.Vector3(x, y, z);
  const unit = height / 2 / Math.tan(rad(FOV / 2)) / -point.clone().applyMatrix4(camera.matrixWorldInverse).z;
  point.project(camera);
  return { left: ((point.x + 1) / 2) * width, top: ((1 - point.y) / 2) * height, unit };
};

/** The room: a dotted board, one warm light that casts shadows, and a cool one behind. */
export const Board = ({ camera, children, ground = "#050d1c", dot = "#1b335a" }: { camera?: Camera; children: ReactNode; ground?: string; dot?: string }) => {
  const { width, height } = useVideoConfig();
  const dots = useMemo(() => {
    const map = drawn((g, n) => {
      g.fillStyle = ground;
      g.fillRect(0, 0, n, n);
      g.fillStyle = dot;
      g.beginPath();
      g.arc(n / 2, n / 2, n * 0.055, 0, 7);
      g.fill();
    }, 64);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(200, 200);
    return map;
  }, [ground, dot]);
  return (
    <ThreeCanvas width={width} height={height} shadows="percentage" camera={{ fov: FOV, near: 0.3, far: 90 }} gl={{ antialias: true, toneMapping: THREE.NoToneMapping }}>
      <color attach="background" args={[NAVY]} />
      <Aim {...camera} />
      <hemisphereLight args={["#a9c0ea", "#0a1630", 1.35]} />
      <directionalLight position={[-5, 12, 3]} intensity={2.9} color="#fff3e6" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.02} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={7} shadow-camera-bottom={-7} />
      <directionalLight position={[6, 5, -8]} intensity={1.6} color="#6f9dff" />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial map={dots} roughness={0.95} />
      </mesh>
      {children}
    </ThreeCanvas>
  );
};

function drawn(face: Face, size = 256): THREE.CanvasTexture {
  const canvas = Object.assign(document.createElement("canvas"), { width: size, height: size });
  face(canvas.getContext("2d")!, size);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

/** A thick rounded tile that leans back toward the camera. `face` has to be the same function on every frame, so define it outside the component. */
export const Tile = ({ face, size = 1, lean = 50, turn = 0, scale = 1, x = 0, y, z = 0 }: Place & { face: Face; size?: number; lean?: number; turn?: number; scale?: number }) => {
  const map = useMemo(() => drawn(face), [face]);
  const body = useMemo(() => new RoundedBoxGeometry(size, size, size * 0.26, 4, size * 0.12), [size]);
  return (
    <group position={[x, y ?? size * 0.48, z]} rotation={[rad(-lean), rad(turn), 0]} scale={Math.max(0.001, scale)}>
      <mesh geometry={body} castShadow receiveShadow>
        <meshStandardMaterial color={PAPER} roughness={0.6} emissive={PAPER} emissiveIntensity={0.14} />
      </mesh>
      <mesh position-z={size * 0.132}>
        <planeGeometry args={[size * 0.78, size * 0.78]} />
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>
    </group>
  );
};

/** A coin with two faces. `flip` is in degrees, and 180 shows the other side. */
export const Coin = ({ front, back, radius = 0.6, flip = 0, scale = 1, x = 0, y = 0.12, z = 0 }: Place & { front: Face; back: Face; radius?: number; flip?: number; scale?: number }) => {
  const [top, under] = useMemo(() => [drawn(front), drawn(back)], [front, back]);
  return (
    <group position={[x, y, z]} rotation-x={rad(flip)} scale={Math.max(0.001, scale)}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius, radius * 0.28, 64]} />
        <meshStandardMaterial color={PAPER} roughness={0.55} />
      </mesh>
      {[top, under].map((map, side) => (
        <mesh key={side} position-y={(side ? -1 : 1) * radius * 0.143} rotation-x={((side ? 1 : -1) * Math.PI) / 2}>
          <circleGeometry args={[radius * 0.92, 64]} />
          <meshBasicMaterial map={map} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

type Spot = [x: number, z: number];
/** Where something is along a curved line: `p` from 0 to 1. `bow` bends the line to its left. */
export const along = ([ax, az]: Spot, [bx, bz]: Spot, p: number, bow = 0): { x: number; z: number } => {
  const mx = (ax + bx) / 2 + (bz - az) * bow;
  const mz = (az + bz) / 2 - (bx - ax) * bow;
  const q = 1 - p;
  return { x: q * q * ax + 2 * q * p * mx + p * p * bx, z: q * q * az + 2 * q * p * mz + p * p * bz };
};

/** A flat line on the board. `drawn` runs it out from 0 to 1, and `heat` takes it from blue to orange. */
export const Line = ({ from, to, bow = 0, drawn: shown = 1, heat = 0, width = 0.06 }: { from: Spot; to: Spot; bow?: number; drawn?: number; heat?: number; width?: number }) => {
  const steps = 48;
  const [ax, az] = from;
  const [bx, bz] = to;
  const shape = useMemo(() => {
    const points: number[] = [];
    const faces: number[] = [];
    for (let i = 0; i <= steps; i++) {
      const here = along([ax, az], [bx, bz], i / steps, bow);
      const next = along([ax, az], [bx, bz], i / steps + 0.01, bow);
      const length = Math.hypot(next.x - here.x, next.z - here.z);
      const side = { x: (-(next.z - here.z) / length) * (width / 2), z: ((next.x - here.x) / length) * (width / 2) };
      points.push(here.x - side.x, 0.012, here.z - side.z, here.x + side.x, 0.012, here.z + side.z);
      if (i) faces.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
    }
    const made = new THREE.BufferGeometry();
    made.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    made.setIndex(faces);
    return made;
  }, [ax, az, bx, bz, bow, width]);
  useLayoutEffect(() => () => shape.dispose(), [shape]);
  shape.setDrawRange(0, Math.round(steps * Math.min(1, Math.max(0, shown))) * 6);
  const colour = new THREE.Color("#5f86bf").lerp(new THREE.Color(ORANGE), heat);
  return (
    <mesh geometry={shape}>
      <meshBasicMaterial color={colour} side={THREE.DoubleSide} toneMapped={false} />
    </mesh>
  );
};

/** A ring that spreads from a landing. `p` runs from 0 to 1. */
export const Ring = ({ p, size = 2, x = 0, y = 0.03, z = 0 }: Place & { p: number; size?: number }) =>
  p <= 0 || p >= 1 ? null : (
    <mesh position={[x, y, z]} rotation-x={-Math.PI / 2} scale={0.3 + (size - 0.3) * p}>
      <ringGeometry args={[0.93, 1, 72]} />
      <meshBasicMaterial color={ORANGE} transparent opacity={0.9 * (1 - p)} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
    </mesh>
  );
