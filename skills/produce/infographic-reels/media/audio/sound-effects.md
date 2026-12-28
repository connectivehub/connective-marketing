# Sound effects

For things you can see. The Reel ships **voice + SFX only** in the `.mp4`; music is added in Buffer at publish time ([build brief](../../build.md#sound)).

## Built-in kinds (`lib/reels/sound.ts`)

A piece lists them in **`cues.json`** as `[{ "at": seconds, "kind": name }]`. Noise is seeded, so two runs match.

| Kind | Typical use |
| --- | --- |
| `pop`, `clink`, `chime` | Something appears, a small win |
| `clunk`, `slap` | Weight, a stamp, a hard cut |
| `buzz`, `pen` | Tension, scribble, paper |

Kinds today: `clink`, `clunk`, `slap`, `buzz`, `pop`, `pen`, `chime`.

Add a new kind in `lib/reels/sound.ts` only after a second Reel needs the same shape.

## Earshot (richer one-shots)

See [media README](../README.md#earshot-procedural-sfx). Render `.wav` files into the piece folder (for example `sfx/impact.wav`), then list placements in **`sfx-cues.json`** beside `cues.json`:

```json
[
  { "at": 2.4, "file": "sfx/whoosh.wav" },
  { "at": 5.1, "file": "sfx/hit.wav" }
]
```

On `npm run reel -- render <folder>`:

1. `cues.json` → built-in kinds are synthesised into one bed (as today).
2. Each `sfx-cues.json` entry is overlaid at `at` seconds (48 kHz mono; stereo files are averaged).
3. The result is written as **`effects.wav`**, which Remotion plays under `voice.wav`.

You can use **`cues.json` only**, **`sfx-cues.json` only** (hand-built or fully from Earshot), or both. Existing tests and pieces without `sfx-cues.json` are unchanged.

Align Earshot's `--apex` with the same `at` you put in JSON. Run `earshot sfx check` on any file before you commit it to the piece folder.

More canvas-era recipes (whoosh envelope, tick spacing) for manual ffmpeg experiments:

| Effect | For | Recipe |
| --- | --- | --- |
| Whoosh | A scene change | Noise through a low-pass that opens over 0.4 s, `sin²` envelope. Start 0.25 s before the cut |
| Pop | Something appearing | 0.12 s sine rising in pitch, `exp(-30t)`. Step the pitch up for a series |
| Tick | A counter running | 2,400 Hz, 40 ms, `exp(-130t)`. Space them to follow the counter's easing |
| Ding | The counter landing | Note plus a fifth, `exp(-6t)` |

- Time each effect from the same numbers that drive the picture.
- Effects sit under the voice. There is no music bed in the master file to duck.