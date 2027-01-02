# Shape a short video

For any video under two minutes: an infographic, a talk cut into clips, or somebody speaking to the camera. An infographic Reel has [a folder of its own](infographic-reels/SKILL.md), and where that says something else, the folder wins: its opening, pace, storyboard and check all come from there. Builders also follow [design before code, motion references, and the reference-first loop](infographic-reels/build.md#design-before-code-0) in the build brief before treating Remotion as the first step. **An AI drama doesn't use this page.** It has [its own folder](drama/SKILL.md). Any AI or person can follow it.

**Everything here is a guess until our own numbers back it.** It comes from a handful of videos that did well for other people. The list of them, with links, is `work/library/formats/video.md` in the private half.

## The shape

1. **Show the finished thing in the first second.** The full chart, the pile on the desk, the face with the problem already in front of it. Explain it afterwards. An empty chart that fills up slowly is an explanation.
2. **Keep one title on screen from the first frame,** up to eight words. It says what the viewer gets, and it stays until the first point has landed.
3. **One spoken line, one picture.** If the picture doesn't show what the line says, change one of them.
4. **Something changes every two or three seconds:** a new picture, a closer crop, a number. One change at a time. Plain cuts, not effects.
5. **Number the parts** when there are three or more, and put the number on screen.
6. **Captions for speech come two or three words at a time,** big, clear of the bottom fifth. Words that nobody speaks stay up long enough to be read twice.
7. **The last picture answers the first one.**

## How much moves, and how fast

For anything drawn or animated. Settle it with the storyboard, before you build. [The full rules](infographic-reels/media/animation/motion-rules.md) say what counts, and when to leave them alone.

| In every scene | At least |
| --- | --- |
| Key moves: one thing acts, another answers, and you can read the result | 3 |
| Kinds of move, none of them twice | 4 |
| Things happening on each word | 2, and 2.5 on average |
| Parts working together | 12 |
| Real 3D, across the whole video | Half |

| Pace | For | A key move every | A new word every | Each thing named stays up for |
| --- | --- | --- | --- | --- |
| `quick` | People who scroll fast | 0.75 s | 0.33 s | 0.4 to 0.8 s |
| **`steady`** | **Business owners. Start here** | 1.3 s | 0.42 s | 1.1 s or more |

**Moves keep their speed at both paces. Only the rests grow.** Stop everything for half a second before the turn, and hold still for a figure or a serious line.

**Real footage keeps rule 4 above:** one change at a time, every two or three seconds.

Count a scene with `node scripts/reel.ts motion <piece>/motion.json` before you build it.

## Storyboard before you build

A table, one row for each beat. It costs a few minutes, and a render costs far more.

| Seconds | Said, or written on screen | Shown | What changed since the last row |
| --- | --- | --- | --- |

Somebody who didn't write it, or a fresh AI session, marks every row **keep**, **change** or **drop**, and says why. Cover the second column first: if the "Shown" column doesn't tell the story by itself, start there. Fix the rows, then build. Leon isn't asked. He sees the finished video in the week's batch.

An infographic Reel has a format of its own, with a script that checks it: [its folder](infographic-reels/SKILL.md#6-storyboard-it).

## Check the words before you build

Three small scripts, [adapted from another project](../../scripts/ig-tools/NOTICE). Run them from the top of this repo with Node 22.18 or later: nothing to install, no sign-in, no model and no network. Each takes a plain text file.

| To | Run | It tells you |
| --- | --- | --- |
| Time a script, one spoken line a row | `node scripts/ig-tools/beats.ts script.txt --target 30` | When each line starts and how long it takes, a hook past 3 seconds, a line past 4, and whether the end echoes the start |
| Read a caption as the feed shows it | `node scripts/ig-tools/caption.ts caption.txt --keywords "quote,invoice"` | What shows before "... more" (the first 125 characters), more than 5 hashtags, more than one ask, and which search terms are missing |
| Clean text pasted out of an AI tool | `node scripts/ig-tools/strip.ts draft.txt --write` | Which invisible characters and odd spaces it took out |

- **The times come from a word count,** at 150 words a minute unless you give `--wpm`. Time the real voice before you cut to it.
- **Fix every FAIL** from the caption script. A WARN, or a note under the beat sheet, is something to look at.
- **Add `--json`** to the first two for another script to read.
- **Hooks and retention patterns** (drafting only): [docs/hook-retention-idea-bank.md](../../docs/hook-retention-idea-bank.md). Still follow [infographic hooks](infographic-reels/hooks.md) and voice bibles for anything we post.

## Pre-publish checklist (short-form & Instagram)

Run these in order from the repo root. Needs **Node 22.18+** and **ffmpeg/ffprobe on PATH** for the last step. No API spend.

| When | Do | Command or rule |
| --- | --- | --- |
| Before first render | Time the script | `node scripts/ig-tools/beats.ts script.txt --target 30` |
| Before first render | Lint the caption | `node scripts/ig-tools/caption.ts caption.txt --keywords "<search terms>"` |
| After pasting AI text | Strip invisible characters | `node scripts/ig-tools/strip.ts draft.txt --write` |
| Research / hook drafting | Retention idea bank | [docs/hook-retention-idea-bank.md](../../docs/hook-retention-idea-bank.md) |
| After any render (infographic Remotion or Muse Video 2 clip), **before v2 or Buffer draft packaging** | L1 video QA | `npm run qa:video -- <file.mp4> --vertical` (add `--min-duration` / `--max-duration` if the storyboard sets length; `--json` for scripts). Fix **fail**; treat **warn** like a note to inspect. |
| Only if L1 flags timestamps | L2 spot-check ($0) | Contact sheet or waveform at those times — not the whole file again |

**9:16 Reels / TikTok / Shorts safe zone (1080×1920):** keep captions, titles and story-critical graphics **out of the top 14%** (above y 269), **out of the bottom 26%** (below y 1421), and leave **right-edge clearance** for in-app buttons (TikTok’s lower-right stack is the tightest; full pixel box in [platforms.md](infographic-reels/platforms.md#safe-areas)). Pictures may bleed to every edge; readable words may not.

Infographic builders: same checklist plus [build.md](infographic-reels/build.md#look-at-it) (sheet, loop, storyboard sign-off). **QA ladder:** L1 `ffmpeg`/`ffprobe` → targeted stills or audio inspection only where L1 warned or failed.

## Cutting real footage

For a recorded talk, or Leon speaking to the camera. **Not built yet.** The first real recording is the time to build it.

1. **Get every word with its start and end time,** using a speech-to-text tool that runs on your own computer. Check the names and the Singapore words by ear, because those are what it gets wrong.
2. **Cut on the words.** Take out gaps, false starts and fillers. When a line was said twice, keep the better one. Leave a breath where a point needs it.
3. **Never change what was meant.** Two sentences joined by a cut must still say what the speaker said.
4. **Storyboard the pictures** against the lines that are left.
5. **Add captions from the same word times,** so they can't drift.
6. **Listen to the whole thing once,** at normal speed.

Keep footage in named folders: one for people speaking, one for pictures that can be used again, one for things that only belong to this video.

## What goes in the file vs at publish time

**Ship voice and SFX in the `.mp4`, not music.** Infographic Reels and Muse drama clips should render with speech plus licensed or procedural effects only. That keeps one master file safe to crosspost (Instagram, TikTok, LinkedIn) without dragging one app's music licence onto another. Never download an unlicensed song into the video file; a free downloader doesn't make the song free.

**Music at publish time, in Buffer** (after Leon's go, same rules as everything else):

| Channel | How |
| --- | --- |
| **Instagram Reels** | In Buffer's Reel composer (web or mobile), pick **commercially cleared instrumental** audio from Instagram's library, balance music against voice, then schedule or auto-publish. Needs the Connective Labs Instagram **Business** channel connected through Facebook. |
| **TikTok** | Buffer's API cannot reach TikTok's native audio library. For TikTok-only library tracks, schedule with Buffer **Notify Me** and add the sound in the TikTok app when the push notification arrives. |
| **LinkedIn / X** | No native music bed in our workflow; the file stands as voice ± SFX. |

Infographic builders: full sound rules in [infographic-reels/build.md](infographic-reels/build.md#sound). The Instagram lead may load Reels into Buffer as drafts before go; still use a music-free master and add IG audio only in Buffer.

## Before you take up a tool somebody recommends

- Open its own page or licence. "Free" often means free for one person, or free until you add the account it runs on.
- Does it do something [our tools](../../STACK.md) don't? A new name for the same job isn't a reason.
- Is it only handed out in private messages? Then nobody has checked it, and we don't use it.
- Never install it to find out. Write down what it would do for us first.

## Learn from somebody else's video

Follow [the format research steps](../research/formats.md). For a video, also do this:

1. Open the public page. Don't sign in, comment or message anyone.
2. Take a picture every two seconds, and every half second for the first three.
3. Write one row: the link, date, likes and comments on the day you looked, what's on screen in the first three seconds, the order of the parts, how it ends, and one thing to try.
4. **Find one by the same person on the same subject that did badly.** The difference between the two teaches more than either.
5. **Don't count comments as interest** when the video asks people to comment a word to be sent something.
6. Say what you couldn't see or hear.

**To compare a batch,** put one Reel a row in a tab-separated file under the headings `account`, `followers`, `median`, `views` and `hook`, where `median` is that account's usual recent views. `node scripts/ig-tools/swipe.ts reels.tsv` ranks them by how many times each beat its own account, and `--out <page.md>` saves the ranking. Keep both files in the private half, under `work/library/formats/`, and give the page [its header](../../AGENTS.md#where-the-work-goes).

The pattern is fair to use. Their words, their pictures and their names for things are theirs, and none of it goes in this repo.
