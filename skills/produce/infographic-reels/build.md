# Build an infographic Reel

**This page is the whole brief for the builder.** You need it, the storyboard and the tools named here. You don't need the report, and you don't need to have seen the conversation this came from. Who the builder is today is in [STACK.md](../../../STACK.md#who-does-what-today).

**What we're after:** a drawn, animated video that a stranger would take for the work of a good motion designer. The first five were slides with parts that moved. All five were turned down.

## Who does what

| Step | Storyboard writer | Builder |
| --- | --- | --- |
| Talking point, hook, words, figures and sources | **Yes** | No. Found a mistake? Say so, and don't fix it quietly |
| What each beat shows, and how it's framed | **Yes**, in `see` and `layout` | Draws it. May propose a better picture for the same words |
| How it looks and moves: composition, easing, timing within a beat, effects | No | **Yes. This is your half, so take it** |
| The voice | Writes the lines and sets each beat's times. Leon settles whose voice | Makes the take, and places each line at its beat's time. [How](#the-voice) |
| The code, and the parts that get used again | No | **Yes** |
| Looking at the result | Reads the sheet and answers the reader's questions | Looks first, and fixes what's below before handing over |
| Caption, cover choice, gates, showing Leon | **Yes** | No |
| Posting | Nobody, before Leon's go | Nobody, before Leon's go |

## What you get

In the private repo, `work/<edition>/pieces/w<NN>/<id>/`:

- **`storyboard.json`**, which has passed `node scripts/reel.ts`. [An example](storyboard-example.json), and [every field explained](../../../lib/reels/check.ts).
- **`voice.wav`**, one file, if there is a recording yet. Without one, time the video to the storyboard and leave room to fit it later.
- Any real logo or screenshot the storyboard names, as a file. Never redraw a logo.

Read the storyboard like this: `see` is the picture, and it wins over `words`. `layout` says when the frame changes, so two different names have to *look* different. `moving` means the picture never rests during that beat. `from` and `to` are targets, and the voice sets the real times.

## What you hand back

In the same folder:

| File | What it is |
| --- | --- |
| `<id>.mp4` | The Reel |
| `cover.png` | 1080 x 1920, the frame with the hook line, readable inside the middle 1080 x 1440 |
| `sheet.png` | Stills on one page, [as below](#look-at-it) |
| `scenes.tsx` | The drawing code for this Reel |

And three lines in your pull request or message: what you changed from the storyboard, what you'd do differently, what you couldn't check.

## Tools

| Job | Use | Why |
| --- | --- | --- |
| Drawing and rendering | **Remotion**, already in `package.json` at 4.0.551 | Leon chose it. It has a timeline, sound, real type and SVG, and it can be looked at in a browser while you work. [Free while the whole company is three people or fewer](https://www.remotion.dev/docs/license/faq) |
| Shapes | SVG and CSS in React | Sharp at any size, and every part can move by itself |
| Type | Inter Tight, already installed | Our site's face |
| Captions | `Caption` in `video/src/reel/Text.tsx` | Two or three words at a time, spread over the line's length by character count. No word timing |
| Loudness, checks, stills | ffmpeg | |

Add nothing else without saying why in the pull request. No paid service, and no video AI.

**`video/reel/reel.py` is retired for new Reels.** It can't carry a voice, it redraws flat shapes with no timeline to scrub, its shared parts *are* the page that got turned down, and its margins put words under both apps' buttons. It stays in the repo until the first Reel from this brief is approved, because the old pieces still name it. Then delete it, its branch in `build.ts` and its line in SPEC.md. What's worth keeping is its idea of printing stills from the command line, which is [below](#look-at-it).

## The code

What's reusable is public. What's in one Reel is private, because nothing Leon hasn't approved goes in this repo.

1. **`video/src/Reel.tsx`**, a composition called `Reel`, 1080 x 1920, 30 frames a second. It takes the storyboard, plays the voice, draws the captions, and shows the scene for each beat.
2. **`video/src/reel/`**, the parts any Reel can use, one file each: the hook line, captions, source line, the "example" tag, the safe-box overlay, and the moves below. Build a part the second time you need it.
3. **`scenes.tsx` in the piece's private folder** draws that Reel. `video/build.ts` already bundles with the week's folder as its public folder. Point an alias at the piece's folder there too, so the composition can load it.
4. **`video.storyboard`** in `lib/week/types.ts`, the path to the storyboard, beside today's `script`. With it set, `week -- build` uses `Reel`, and `week -- check` runs `checkReel` and hands every word said or shown to the gates.
5. **`npm run reel -- look <piece>`**, which renders the sheet (`--box` draws the safe box), and **`npm run reel -- render <piece>`**, the video and cover.

**Built on 28 December.** Beside `storyboard.json`, a piece holds `scenes.tsx` (exports `Scene`, and `dark` and `captionTop` if needed), `cues.json` for [the effects](../../../lib/reels/sound.ts), and `voice.wav` with `voice.json` (seconds each beat's line runs, keyed by the beat's index, counting from 0) once there's a voice. `scenes.tsx` imports the shared moves from `reel-kit/moves.ts`. Set `REEL_BROWSER` to use a Chromium you already have.

**What `Scene` is given:** `index`, the beat, counting from 0. `frame`, which **starts again at 0 in every beat**, at 30 a second. `length`, the beat in frames.

**What the shared code draws:** the hook line during the first beat, the captions, and the source or "example" tag. **It doesn't draw a beat's `words`. `scenes.tsx` does.** The first beat gets captions only if its `say` differs from the hook line. A beat shows the source of each figure whose number is in its `say` or `words`. A figure that matches no beat is sourced on every beat.

Drive everything from the frame number. No CSS transitions, no timers, no unseeded random numbers, or two renders won't match.

**Moves worth having.** Each one carries meaning, so pick by what the beat says:

| Move | Says |
| --- | --- |
| Things land one by one, with weight, and pile up | It adds up |
| Push in until one detail fills the frame | This is the bit that matters |
| Pull back to show how much more there is | It's bigger than you thought |
| Split the frame and run two clocks | One of these is losing |
| A hand-drawn circle or a strike, in about 8 frames | Look here. Gone |
| Everything else goes dark | Forget the rest for a second |
| One object turns into another on the same spot | This *is* that |
| The same shot again with one thing changed | Now look |

**Avoid** a title that stays put with a picture slot under it, things that fade in, charts with axes, icons in circles, grids of little squares, and anything that would sit happily in a slide deck.

## How it should look

- **Colours:** paper `#f7f4ef`, navy `#0b1626`, orange `#ff6b35`, muted `#5d6878`. They're in [brand.ts](../../../video/src/brand.ts). Orange is for the one thing to look at in that beat. Use paper *and* navy as grounds, and let a change of ground mark the turn. Objects may bring their own colours.
- **Objects need depth:** a shadow, a thickness, an edge that catches light. Flat rectangles read as slides.
- **Scale:** the main thing fills at least half the width. Let it run off the edges.
- **The camera moves,** a little, nearly always.
- **Our logo** is the original file, small, in the last picture or a corner. No end card.
- **Never** a character, look or drawing that belongs to somebody else.

### Type, on a 1080-wide frame

A phone shows it about 390 points wide, so divide by 2.8 to feel the size in your hand.

| | Size | Lines |
| --- | --- | --- |
| Hook line | 96 to 140, heaviest weight | 2, or 3 if short |
| A number that is the picture | 200 and up | 1 |
| Labels on things | 48 to 64 | 1 |
| Captions | 64 to 72, bold, two or three words at a time, on a plate or with an edge so they read on anything | 1 |
| Source and "example" | 34 at the least | 1 or 2 |

### Where words can go

Inside x 120 to 900 (850 below y 840), y 270 to 1250. [Where that comes from](platforms.md#safe-areas). Captions sit around y 1080 to 1180. Pictures go everywhere.

## Motion and pace

- Frame 0 is a picture somebody could post as a photo, and by frame 10 it's moving. No fade from black.
- The hook line is fully readable by frame 15.
- Things arrive in 6 to 12 frames, overshoot a touch, and settle. They leave faster than they came.
- A cut lands on a word.
- One thing moves at a time, plus the camera. Two at once only when the beat is about both.
- Hold still for about half a second before the turn. It's the only rest in the video.
- The last frame matches the first closely enough that the loop doesn't jump.

## The voice

`voice.wav` plays from second 0 as one track, and each caption starts at its beat's `from`. So **each line must already sit at its beat's `from` in the file**, with silence between lines. Put each line's length in `voice.json`. If a line can't fit its beat, ask the storyboard writer to change the times. [Making and cutting a take](media/voice/gemini-tts.md#fitting-a-take-to-the-picture).

## Sound

- **Voice first.** Everything else sits well under it.
- **Effects for things you can see:** a clunk, a tick, a page. Make them with ffmpeg or a synth, or use CC0 files and keep each one's link in the folder.
- **Music is a bed we make ourselves,** baked into the file, about 17 dB under the voice and whole bars long so it loops. Neither app's own library covers the other, so none of it is used. Leon asked for music on 28 December.
- **The voice is [Gemini TTS](media/voice/gemini-tts.md).** It's a made voice, so say so when you hand the file over, because the post then needs the AI label on both apps. Leon's cloned voice is for his own pages only, and never without his word. `GEMINI_API_KEY=... npm run reel -- voice <folder>` makes the take, cuts it and places each line at its beat.
- About -14 LUFS overall, with peaks under -1 dB. That's a common habit, and we found no page of either app that asks for it.

## The file

| | |
| --- | --- |
| Size and rate | 1080 x 1920, 30 frames a second |
| Length | What the storyboard says, give or take two seconds for the voice |
| Video | H.264, High, yuv420p, BT.709, CRF 18 or better |
| Sound | AAC, 48 kHz, stereo, 128 kbit/s or more |
| Container | mp4 with the index at the front (`+faststart`), under 50 MB |
| No | Borders, watermarks, other apps' logos, QR codes |

## Look at it

A render that finishes isn't a render that works. **Open the pictures and look.**

1. **The sheet:** stills at 0, 0.5, 1, 2 and 3 seconds, then every 2 seconds, then the last frame. Print them small, about 270 wide, because that's how a phone shows them.
2. **The first five stills alone.** Would you stop? Is it clear what the thing is? If the first and the fifth look alike, the hook isn't moving.
3. **Squint at the whole sheet.** If more than three stills in a row have the same shape, it's a slide deck again. Go back to `layout`.
4. **With the safe box drawn on.** Every word is inside.
5. **On its own, sound off, once through.** Then sound on. Then twice in a row, for the loop.
6. **Every word on screen against the storyboard,** letter by letter. Every figure against its source line.
7. **`ffprobe`** for the table above, and listen for clipping.
8. **Ask somebody who hasn't seen the storyboard** what happened in it, a fresh AI session with only the sheet if there's nobody else. Write down what they said.

Fix, render, and look again. Two rounds is normal. After three, say what's stuck and hand it back.

## It's done when

- [ ] `node scripts/reel.ts` passes on the storyboard as built
- [ ] The first frame works as a photo, and something has changed by second 2
- [ ] No three stills in a row share a shape
- [ ] Every word is inside the box, spelled as in the storyboard, and readable at 270 wide
- [ ] The story survives with the sound off, and with the words covered
- [ ] Real figures show a source. Made-up ones carry no "example" label
- [ ] The file matches the table, and the loop doesn't jump
- [ ] Two renders come out the same
- [ ] The four files are in the piece's folder, and nothing from the piece is in this repo
- [ ] `npm run typecheck` and `npm test` pass, if you changed code here

## Start with this

**One Reel at a time, built from a real talking point.** Write only the shared parts it needs. Show the sheet and the video, and wait. The storyboard writer answers [the reader's questions](check.md#what-only-a-reader-can-answer), and only then does the next one start.
