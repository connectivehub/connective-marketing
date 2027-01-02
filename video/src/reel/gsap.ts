// GSAP, driven by Remotion's frame. GSAP has a clock of its own, and a render has none, so the timeline stays paused
// and each frame asks it where things are. Nothing here touches the page: it moves plain numbers, and React draws them.
import { gsap } from "gsap";
import { useState } from "react";

// The same 30 as brand.ts, which loads the font and so only runs in a browser.
const FPS = 30;

export type Timeline = gsap.core.Timeline;

/** A paused timeline over some numbers. `at(frame)` gives the numbers on that frame, in any order you ask. */
export function track<State extends object>(state: State, build: (tl: Timeline, state: State) => void, fps = FPS) {
  const tl = gsap.timeline({ paused: true });
  build(tl, state);
  // A tween learns where it starts when it first runs. Running through once, in order, settles that,
  // so a frame rendered by itself matches the same frame reached by playing.
  tl.progress(1).progress(0);
  return {
    seconds: tl.duration(),
    at(frame: number): State {
      tl.time(Math.max(0, frame / fps));
      return state;
    },
  };
}

/**
 * The numbers for this frame, inside a component. Positions in `build` are in seconds.
 *
 *   const s = useTrack(frame, () => ({ y: -300, turn: 0 }), (tl, s) => {
 *     tl.to(s, { y: 0, duration: 0.4, ease: "bounce.out" }, 0).to(s, { turn: 180, duration: 0.35, ease: "back.out(1.6)" }, 0.6);
 *   });
 */
export function useTrack<State extends object>(frame: number, start: () => State, build: (tl: Timeline, state: State) => void): State {
  const [made] = useState(() => track(start(), build));
  return made.at(frame);
}
