# Media for infographic Reels

The tools that make sound and moving pictures for infographic Reels. AI dramas don't use these pages. Theirs are in [the drama folder](../../drama/SKILL.md). **For words and what to say, use [the writing side](../../../router.md).**

Who does each job is in [STACK.md](../../../../STACK.md#who-does-what-today). Which tool is in use is in [STACK.md's tools table](../../../../STACK.md#tools).

| You want to control | Page |
| --- | --- |
| **The voice** | [voice/gemini-tts.md](voice/gemini-tts.md) |
| The retired voice, kept as a record | [voice/vits-backup](voice/vits-backup/README.md) |
| Loudness, ducking, clipping | [audio/mixing.md](audio/mixing.md) |
| Music made in code | [audio/music.md](audio/music.md) |
| Sound effects (ticks, Earshot, `cues.json`) | [audio/sound-effects.md](audio/sound-effects.md) |
| **Which animation tool, when**: GSAP, Lottie, Three.js, Remotion, cut-outs | [animation/toolbox.md](animation/toolbox.md) |
| How much should move, and a slower pace for owners | [animation/motion-rules.md](animation/motion-rules.md) |
| Animation in Remotion, which builds the Reels | [animation/remotion.md](animation/remotion.md) |
| Animation on an HTML canvas | [animation/canvas.md](animation/canvas.md) |
| MP4 files and an in-page download button | [export/video.md](export/video.md) |

**Where this came from:** one 15 second test video made on 28 December 2026, with Leon giving notes on each take. None of it has been posted. Treat settings as starting points.

## Earshot (procedural SFX)

**[Earshot](https://github.com/Leonxlnx/earshot)** is our $0 upgrade for richer Reel SFX alongside the built-in generator in [`lib/reels/sound.ts`](../../../../lib/reels/sound.ts).

| | `lib/reels/sound.ts` | Earshot |
| --- | --- | --- |
| **Best for** | Fast ticks, pops, clunks in every build | Whooshes, impacts, plucks, tuned reveal hits, film-kit accents |
| **Cost** | Free, no install beyond Node | Free, local Python with `numpy` / `scipy` only — no AI models, no network |
| **Licence** | Ours in-repo | MIT code; rendered audio is yours for commercial use, no attribution |
| **Catalog** | Seven seeded kinds in `cues.json` | 252 procedural IDs (`earshot sfx list`) |

**When to reach for Earshot:** the storyboard calls for a scene change whoosh, a weighted impact when a number lands, or a tuned hit on the turn — and the built-in kinds sound too thin. Keep ticks and rapid pops on `sound.ts` unless you're deliberately matching a reference.

**Render locally** (from a clone of the repo, on the builder's machine):

```bash
earshot sfx render <id> -o sfx/whoosh.wav --dur 0.45 --apex 0.12
earshot sfx check sfx/whoosh.wav
```

Use `--dur` for length and `--apex` so the loudest moment lines up with the cut or the frame that drives motion (same second as the `at` field in `cues.json`).

**Drop into the piece folder** without changing Remotion code: see [sound-effects.md](audio/sound-effects.md) for `cues.json` plus optional `sfx-cues.json`. `npm run reel -- render <folder>` still writes `effects.wav` and mixes it under voice at 35% volume.

## Working method

1. Change one thing per round and say which.
2. Measure what can be measured: length, loudness, peaks, pitch, where words land.
3. **An AI that can't listen says so.** Pronunciation and delivery are judged by a person.
4. When a person is unsure how to describe a sound, give them two or three takes to choose from.
5. Write what was learned back into the page for that tool.
