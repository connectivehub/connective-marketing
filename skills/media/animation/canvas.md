# Animation on an HTML canvas

For a single self-contained page that previews, loops and exports in the browser.

- **Draw the whole frame as a function of time**, `render(t)`. No state carried between frames, no timers, no unseeded random numbers. Looping, scrubbing and export then work for free.
- Expose `window.__render(t)` and `window.__ready`, so a script can drive it.
- Keep on-screen words in one `COPY` object at the top.
- Embed fonts in the file and wait for them before the first frame.
- Make the last frame run into the first.

## Motion controls
```js
const spring = (t, w = 15, z = 0.58) => {            // 0 to 1 with overshoot
  if (t <= 0) return 0;
  const d = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + (z * w / d) * Math.sin(d * t));
};
```
| Control | Effect |
| --- | --- |
| `w` | Faster arrival |
| `z` | Under 1 overshoots. Higher settles sooner |
| Entry | Scale 0.86 to 1, rise 28 px, fade in over 0.18 s |
| Stagger | 0.1 to 0.2 s between siblings |
| Counter | Ease out over about 1.3 s, then a ding |

Safe areas are in [platforms.md](../../produce/infographic-reels/platforms.md#safe-areas). Check them by drawing each frame without the background and measuring the box around what's left.
