# Which animation tool, when

Six ways to move something in a video. They mix: one Reel can use several, because all of them answer the same question, "what does frame 47 look like?"

| You want | Use | What it costs you |
| --- | --- | --- |
| Real people, real places, cards and stamps slammed in | [Cut-out story Reels](../../story-reels.md) | Finding and cutting out the photos |
| Charts, type, flat drawings, one simple move | SVG and CSS in [Remotion](remotion.md), with [`moves.ts`](../../../../../video/src/reel/moves.ts) | Nothing extra. Start here |
| Several moves that overlap, bounce or follow each other | **GSAP**, through [`gsap.ts`](../../../../../video/src/reel/gsap.ts) | One more idea to learn: a timeline |
| A small drawn moment, such as a tick drawing itself | **Lottie**, through `@remotion/lottie` and [`lottie.ts`](../../../../../video/src/reel/lottie.ts) | Finding a file with the right licence, or drawing one |
| Solid things with weight and shadow, and a camera that flies | **Three.js**, through [`Solid.tsx`](../../../../../video/src/reel/Solid.tsx) | Slow renders |
| One file that plays and exports in a browser | [A canvas page](canvas.md) | No shared parts |

**GSAP moves things and draws nothing.** It hands numbers to SVG, CSS or Three.js. So "GSAP or Three.js" is never the choice: a solid coin that flips with a bounce is both.

**See them together:** [video/example](../../../../../video/example/scenes.tsx) is six seconds of a parcel finding its way home. Three.js draws it, GSAP moves it, and the tick is a Lottie file.

```bash
npm run reel -- look video/example      # stills on one page
npm run reel -- render video/example    # the video
```

## The one rule

**Every frame is asked for by number.** The renderer may draw frame 90 before frame 12, in two browsers at once. Anything with a clock of its own comes out jumpy, or different each time. GSAP, Lottie and Three.js all have one, so each is stopped and told the time.

### GSAP

`useTrack` holds a paused timeline over plain numbers and moves it to the frame. Positions are in seconds.

```tsx
const s = useTrack(frame, () => ({ y: -300, turn: 0 }), (tl, s) => {
  tl.to(s, { y: 0, duration: 0.4, ease: "bounce.out" }, 0.1);
  tl.to(s, { turn: 180, duration: 0.35, ease: "back.out(1.6)" }, 0.6);
});
return <div style={{ transform: `translateY(${s.y}px) rotate(${s.turn}deg)` }} />;
```

- Move numbers, never the page. React draws, so GSAP must not reach for an element.
- Nothing random, and no `delayedCall` or `onComplete`. They don't run when a frame is jumped to.
- Good eases: `back.out(1.6)` for a landing, `bounce.out` for a drop, `elastic.out(1,0.4)` for a nod, `power3.inOut` for a camera.

### Lottie

`<Lottie>` follows Remotion's frame by itself. Put it in a `<Sequence from={…}>` to say when it starts.

```tsx
<Sequence from={42}>
  <Lottie animationData={recolour(file, { "#25a0f0": "#ff6b35" })} loop={false} />
</Sequence>
```

- **Recolour every file** to [our colours](../../../../../video/src/brand.ts), or it looks like stock. `colours(file)` lists what's in it. Gradients and colours that change over time aren't covered, so look at the result.
- Ours to use: [`tick.json`](../../../../../video/src/reel/lottie/tick.json) and [`typing.json`](../../../../../video/src/reel/lottie/typing.json), one second each, drawn here.
- A file that uses After Effects expressions may not render the same twice. Pick another.

### Three.js

`Board` is the room: ground, light, shadow and camera. Inside it go `Tile`, `Coin`, `Line` and `Ring`, each taking plain numbers.

- **Never `useFrame` or a clock.** Pass the numbers in as props.
- **Draw words over a `Board` with [`Words`](../../../../../video/src/reel/Words.tsx).** It paints one canvas afresh each frame. Words made of page elements can leave part of an old line on screen over 3D, in the video and never in a still.
- `onFrame` says where a point on the board falls on the picture, to lay a Lottie or a word over a solid thing.
- **Three.js is slow without a graphics card.** A 21-second Reel took 6 minutes on a cloud computer with three frames at once. Look at stills first.
- The console says `THREE.Clock` is deprecated. That's React Three Fiber's own code, and it does no harm.

## Licences

Checked on 2 January 2027.

| | Licence | In a video for a business |
| --- | --- | --- |
| GSAP, with its plugins | [GreenSock's standard licence](https://gsap.com/community/standard-license/), which isn't open source | Free. It bars tools that let people build animations without code in competition with Webflow |
| lottie-web, Three.js, React Three Fiber, `@remotion/three` | MIT | Free |
| Remotion and `@remotion/lottie` | [Remotion's own](https://www.remotion.dev/docs/license/faq) | Free while the whole company is three people or fewer |
| A file from LottieFiles | On the file's own page. Free ones are usually under the [Lottie Simple License](https://lottiefiles.com/page/license) | Free, with no credit needed. A file you change stays under the same licence, so keep it in the piece's folder and not in this repo. Check each one, and leave out anything that shows a brand or character |

## Before you build

Count the moves with [the motion rules](motion-rules.md).
