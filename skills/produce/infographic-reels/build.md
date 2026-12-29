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
| Loudness, checks, stills | ffmpeg; L1 gate `npm run qa:video` | [Pre-publish checklist](../short-video.md#pre-publish-checklist-short-form--instagram) |

Add nothing else without saying why in the pull request. No paid service, and no video AI.

Pair Remotion with the free skill docs that ship with Anthropic's agent stack when you can load them at no cost. Official Remotion skills cover composition and timing. The ones below cover taste before pixels land in `scenes.tsx`.

## Design before code ($0)

**Lock look-and-feel before you write Remotion scenes.** Generic boilerplate usually means type, colour and layout were decided inside the first commit.

| Step | Skill | What to settle |
| --- | --- | --- |
| 1 | **Frontend Design** (Anthropic, free) | Hierarchy, spacing, one unexpected layout choice, and how busy frames still read on a phone |
| 2 | **Theme Factory** (Anthropic, free) | A tight palette and type pairing on top of [brand.ts](../../../video/src/brand.ts), with paper and navy grounds and orange reserved for the one thing to look at |
| 3 | One-page mood | Three stills worth copying for *framing*, not for their words. Note ground colour, shadow depth and where the eye goes first |

Hand the builder (or your next session) a short design note: font roles, hex values that aren't already in `brand.ts`, corner radii, and one layout rule (for example: "numbers bleed past the safe box, labels never do"). **Then** open `scenes.tsx`. If the note is missing, write it first.

## Motion and visual references ($0)

**The motion pack:** free reference libraries and six style tags below, used beside Remotion skills and [shared moves](#the-code). They name *how* things move and look, not what the story says.

| Source | Good for |
| --- | --- |
| **HyperFrames** | Web-page-based video: cards, charts, moving type, UI-like layers that still feel designed |
| **Animation Styles** | Thirty-nine drawn looks to borrow for stroke weight, easing personality and colour restraint |
| **Herk Edit Kit** | Four hundred six motion-graphic styles as reference, not as a paste-in library |

**Six style tags** (pick one per Reel, declare it in the PR note so reviewers know what you aimed at):

| Tag | Use when the story needs |
| --- | --- |
| `Glass-edit` | Frosted panels, soft depth, numbers floating on a busy ground |
| `Split-card` | Two truths side by side, or before and after in one frame |
| `Split-journal` | Handwritten margin, stamp, receipt energy on one half |
| `UGC girl` | Imperfect phone framing on the *idea*, still drawn in our palette (not a real person's face) |
| `AnimateEdit` | Fast cuts, punchy type pops, kinetic lists that never become a slide grid |
| `Motion-studio` | Cleaner studio lighting, one hero object, camera push as the main move |

Never copy a reference's words, logo, character or watermark. Borrow rhythm, framing and motion only.

## Reference-first iteration

**Plan for several tight passes after v1, not a single hero render.** A workflow that works well in the wild (see [Valerie's Claude Code Reels pattern](https://www.instagram.com/reel/Dg73jJYA4TX/)) pairs a reference breakdown with Remotion:

1. **Pick one reference Reel** that matches the hook shape (not our script). Log link, date, and what happens in the first three seconds in the piece folder's private notes.
2. **Break it down** with a `rea-video`-style pass: still every half second for the opening three seconds, then every two seconds. One column for what's on screen, one for motion, one for sound.
3. **Build v1** in Remotion from the approved storyboard, aiming at one style tag above.
4. **Review on the sheet**, not only the mp4. Write **five to nine concrete notes** (frame numbers, beats, or still indices). Examples: "beat 2 hook line lands two frames late", "three stills in a row are the same split layout", "turn beat needs half a second of hold and a quieter ground".
5. **Fix only what's listed**, render v2, repeat. Two rounds is normal; three means say what's stuck.
6. **After every render, before v2 or Buffer draft packaging:** `npm run qa:video -- <id>.mp4 --vertical` from the repo root (see [pre-publish checklist](../short-video.md#pre-publish-checklist-short-form--instagram)). Do not package a **fail**.

Do not ship v1 to Leon. The storyboard writer answers [the reader's questions](check.md#what-only-a-reader-can-answer) only after the iteration loop slows down.

## Progressive architecture (@connectivelabs Remotion)

For Connective Labs channel Reels that explain *how* something is built, not only *what* went wrong in one firm, use this spine on top of the normal [story shape](SKILL.md#the-shape-of-one-reel). Target **45 to 90 seconds**, voice-led, with tight SFX pops on every reveal.

| Phase | Time | Job |
| --- | --- | --- |
| **Cold open screw-up** | 0 to ~10 s | A **concrete** Singapore SME failure on screen: wrong quote sent, stock counted twice, grant form missed. Name the trade or place generically ("a 30-person wholesaler in the west"), never a client. **Not** abstract "AI employees" or bot hype |
| **Naive fix** | next beat | What the owner tries first (another spreadsheet tab, a Monday rollout, a free trial) |
| **Break** | each ~8 to 15 s | Show why that fix fails in one visible way. **Only then** reveal the next architecture block (ingest, check, human sign-off, audit log, etc.) |
| **Stack** | to ~75 s | Each block earns its place because the last shortcut broke. One term per block, plain after the picture |
| **Land** | last 5 s | One action someone could take this week, loop optional |

Sound: a short pop or tick when a block appears or when a number lands (see [Sound](#sound)). Hold half a second before each "break" frame so the failure reads.

## Out of scope ($0)

Do **not** spend or wire these into the pipeline unless Leon asks:

| Tool | Why it's skipped |
| --- | --- |
| **Beeble** | Paid background and relighting. Our Reels are drawn; grounds live in Remotion |
| **Facecammaxxing** | Talking-head background cutout. Deferred until Leon films facecam Reels himself |

**`video/reel/reel.py` is retired for new Reels.** It can't carry a voice, it redraws flat shapes with no timeline to scrub, its shared parts *are* the page that got turned down, and its margins put words under both apps' buttons. It stays in the repo until the first Reel from this brief is approved, because the old pieces still name it. Then delete it, its branch in `build.ts` and its line in SPEC.md. What's worth keeping is its idea of printing stills from the command line, which is [below](#look-at-it).

## The code

What's reusable is public. What's in one Reel is private, because nothing Leon hasn't approved goes in this repo.

1. **`video/src/Reel.tsx`**, a composition called `Reel`, 1080 x 1920, 30 frames a second. It takes the storyboard, plays the voice, draws the captions, and shows the scene for each beat.
2. **`video/src/reel/`**, the parts any Reel can use, one file each: the hook line, captions, source line, the safe-box overlay, and the moves below. Build a part the second time you need it.
3. **`scenes.tsx` in the piece's private folder** draws that Reel. `video/build.ts` already bundles with the week's folder as its public folder. Point an alias at the piece's folder there too, so the composition can load it.
4. **`video.storyboard`** in `lib/week/types.ts`, the path to the storyboard, beside today's `script`. With it set, `week -- build` uses `Reel`, and `week -- check` runs `checkReel` and hands every word said or shown to the gates.
5. **`npm run reel -- look <piece>`**, which renders the sheet (`--box` draws the safe box), and **`npm run reel -- render <piece>`**, the video and cover.

**Built on 28 December.** Beside `storyboard.json`, a piece holds `scenes.tsx` (exports `Scene`, and `dark` and `captionTop` if needed), `cues.json` for [the built-in effects](../../../lib/reels/sound.ts), optional `sfx-cues.json` for Earshot or other `.wav` files ([how](media/audio/sound-effects.md)), and `voice.wav` with `voice.json` (seconds each beat's line runs, keyed by the beat's index, counting from 0) once there's a voice. `scenes.tsx` imports the shared moves from `reel-kit/moves.ts`. Set `REEL_BROWSER` to use a Chromium you already have.

**What `Scene` is given:** `index`, the beat, counting from 0. `frame`, which **starts again at 0 in every beat**, at 30 a second. `length`, the beat in frames.

**What the shared code draws:** the hook line during the first beat, the captions, and the source line. **It doesn't draw a beat's `words`. `scenes.tsx` does.** The first beat gets captions only if its `say` differs from the hook line. A beat shows the source of each figure whose number is in its `say` or `words`. A figure that matches no beat is sourced on every beat.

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
| Captions | 64 to 72, bold, two or three words at a time, white with a shadow, no plate | 1 |
| Source | 34 at the least | 1 or 2 |

### Where words can go

Words and anything the story needs stay inside x 60 to 1020 (900 below y 840), y 270 to 1420, which keeps out of the top 14% and bottom 26%. [Where that comes from](platforms.md#safe-areas). Captions are white text with a shadow, no plate, at y 1500, and the brand mark sits in the frame's bottom right corner, also plain. **Leon, 29 December.** Both are below the box on purpose, so an app's own text may cross them. Art fills the whole 1080 by 1920.

## What has worked, and what hasn't

Notes from two Reels and Leon's reactions to them. Viewers haven't tested any of it yet.

- **Fill the frame.** A small box in the middle was turned down. Art runs edge to edge, and only words keep to the safe box.
- **Every picture does something in the story.** Photo cut-outs parked along the bottom, touching nothing above them, were turned down.
- **One thing carries the story.** A pile, a card, a chat: keep coming back to it, and end on the first picture answered.
- **Make things look like what they are.** Paper has square corners. Labels are sentence case.
- **No "example" label** on screen and no made-up line in the caption.
- **The brand mark is small, in the very corner, bottom right,** drawn by the shared code, with no plate. Captions have no plate either.
- **Hear every line back** with speech recognition before showing it. Trimming clipped soft first sounds once.

## One command for a draft

`python video/reel-draft.py <piece folder>` runs these in order, and each also runs alone. It stops at the first failure.

| Step | Script | Does |
| --- | --- | --- |
| 1 | `video/reel-placeholder.py` | A stand-in voice from the local VITS model, one file a beat. Never post it |
| 2 | `video/reel-time.py` | Trims the lines, sets every beat's times to the voice, places the sound cues |
| 3 | `video/reel-music.py`, only with `--music` | Our own music bed, for a file that won't get one in Buffer |
| 4 | `scripts/reel.ts` | The storyboard rules |
| 5 | `npm run reel -- render`, then `look --box` | The video, its cover and stills with the safe box drawn |

Then run the [pre-publish checklist](../short-video.md#pre-publish-checklist-short-form--instagram).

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
- **Effects for things you can see:** ticks, pops, clunks, whooshes. Default set from [`lib/reels/sound.ts`](../../../lib/reels/sound.ts) via `cues.json`; richer one-shots from [Earshot](media/README.md#earshot-procedural-sfx) when a Reel needs more polish. CC0 files are allowed if each link stays in the folder.
- **Music goes in the file,** so Buffer can publish to all three apps with no phone step. **Leon, 29 December.** Put instrumentals in a folder outside git, set `MUSIC_DIR`, and [`reel-mix.py`](../../../video/reel-mix.py) puts the least used one under the voice and names it in the piece's `track.txt`. Fetch each track by hand from a source whose licence allows commercial video, such as [Pixabay Music](https://pixabay.com/music/). No scrapers or proxy APIs: that site's terms bar them. A free track can still draw a copyright claim, so check the first upload of each one on YouTube.
- **For a song from an app's own library,** render without `MUSIC_DIR` and use Buffer's **Notify Me**, then add it on the phone. It's the only way for TikTok and YouTube. Instagram can also take one through Buffer when the account is connected through Facebook.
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
7. **L1 video QA:** `npm run qa:video -- <id>.mp4 --vertical` — stream spec, black/freeze frames, silence, integrated loudness (~−14 LUFS) and true peak (under −1 dBTP). On **warn**, spot-check those timestamps only (contact sheet or waveform); don't re-scan the whole file by hand.
8. **Ask somebody who hasn't seen the storyboard** what happened in it, a fresh AI session with only the sheet if there's nobody else. Write down what they said.

Words-and-caption checks before build: [short-video.md#check-the-words-before-you-build](../short-video.md#check-the-words-before-you-build). Full agent checklist: [short-video.md#pre-publish-checklist-short-form--instagram](../short-video.md#pre-publish-checklist-short-form--instagram).

Fix, render, and look again. Two rounds is normal. After three, say what's stuck and hand it back.

## It's done when

- [ ] `node scripts/reel.ts` passes on the storyboard as built
- [ ] The first frame works as a photo, and something has changed by second 2
- [ ] No three stills in a row share a shape
- [ ] Every word is inside the box, spelled as in the storyboard, and readable at 270 wide
- [ ] The story survives with the sound off, and with the words covered
- [ ] Real figures show a source. Made-up ones carry no "example" label
- [ ] The file matches the table, and the loop doesn't jump
- [ ] `npm run qa:video -- <id>.mp4 --vertical` is not **fail**
- [ ] Two renders come out the same
- [ ] The four files are in the piece's folder, and nothing from the piece is in this repo
- [ ] `npm run typecheck` and `npm test` pass, if you changed code here

## Start with this

**One Reel at a time, built from a real talking point.** Write only the shared parts it needs. Show the sheet and the video, and wait. The storyboard writer answers [the reader's questions](check.md#what-only-a-reader-can-answer), and only then does the next one start.

## Where the files live

Renders, voice takes, photos and stills stay on the marketing drive, under `connective-pipeline/work/`, laid out like `work/`. Commit only text and code, here and in the private repo. **Leon, 29 December.**
