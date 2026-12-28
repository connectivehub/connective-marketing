# Sound effects

For things you can see. The shared set and its WAV writer are in [lib/reels/sound.ts](../../../../../lib/reels/sound.ts): a piece lists them in `cues.json`. Add there before writing a new one elsewhere.

More recipes, from the canvas test:

| Effect | For | Recipe |
| --- | --- | --- |
| Whoosh | A scene change | Noise through a low-pass that opens over 0.4 s, `sin²` envelope. Start 0.25 s before the cut |
| Pop | Something appearing | 0.12 s sine rising in pitch, `exp(-30t)`. Step the pitch up for a series |
| Tick | A counter running | 2,400 Hz, 40 ms, `exp(-130t)`. Space them to follow the counter's easing |
| Ding | The counter landing | Note plus a fifth, `exp(-6t)` |

- Time each effect from the same numbers that drive the picture.
- Effects sit under the voice and duck with the music.
