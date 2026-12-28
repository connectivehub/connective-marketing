# Write a spec for the clip maker

> **Under review since 28 December 2026.** Leon turned down the script written this way, and an open brief of his own came out better: a person, a place and a feeling, with the shots left to the clip maker. The vidgen-pipeline channel is rewriting these rules. Until it has, don't start a new drama from this page.

Part of [the drama folder](SKILL.md). The story comes from [the script](script.md) first.

We write every word of the spec, and a video AI turns it into clips. The spec has to say everything, because the AI only sees what's in the message. Today it's Muse ([who does what](../../../STACK.md#who-does-what-today)). Only [the section on what it can do](#what-todays-clip-maker-can-do) is about Muse. The rest holds for any of them.

Two kinds of clip:

| Clip | Start from |
| --- | --- |
| A short drama, in one to three clips | [drama-example.json](drama-example.json) |
| One person talking to the camera, in one shot | [talking-template.md](talking-template.md), with [a worked example](talking-example-tk-ong.md) |

The spec stays in the week's private folder, as `drama.json` in the post's folder for a drama. A finished spec never goes in this repo.

## What today's clip maker can do

**Muse.** Swapping it? Ask the new one the same things, make one clip, and rewrite this section. If its clips have other lengths, change the seconds in `drama.json`, and the limits in `lib/week/drama.ts` (30 seconds in all, 4 to 15 a clip).

From Muse's own answer on 25 December 2026, [OpenArt's prompt guide](https://openart.ai/blog/post/muse-video-2-prompt-guide), and our first three clips.

- Clips of 4 to 30 seconds, upright 9:16, with speech and sound. **About 10 seconds follows the words best.**
- Faces, clothes and the room stayed the same across three clips when the same words described them.
- It fills in whatever the spec leaves out, and may fill it in against the story.
- **30 seconds uses about 15% of a week's free allowance** (Leon, 25 December 2026). So 10 seconds is about 5%, if it scales evenly.

**What the first new-format clip taught us, 28 December 2026.** It followed eight of its nine beats, and faces and clothes held. Shown to somebody with no story and no sound, the main point was lost: they couldn't tell that the woman on the phone was calling the man outside. So:

- Two people on two phones don't read as one call. Show the link in the picture before the call, or put it in words on screen.
- "Points at the phone at her ear" came out as a finger near her chin. Ask for big gestures, away from the face.
- "Lights up his face" came out as an unnatural blue glow in daylight. Leave it out.
- Test each clip alone as well as in order. A clip that only makes sense after another one needs that one kept beside it.

## A drama: the story comes first

Our first three clips looked good and told no story. The plot was in the captions and in one voice on the phone. So the story is tested before a prompt exists.

**1. Five lines, under `story`.** One person. One thing they want. One thing in the way that a camera can see. One turn. One last picture that pays it off.

**2. Turn the sound off.** Under `sound_off`, write what a stranger would say happened in each clip. If that isn't the story, change the story, not the captions.

**3. One place, one stretch of time.** If it needs "two months later", find a version that doesn't.

**4. Every clip changes something you can see,** and it stays changed.

**5. Beats.** Each is one small action or reaction, 1 to 2 seconds long. The first covers the first second: the main person's face and what they're dealing with, with nothing in front of them.

**6. Pin down anything that reads two ways,** under `things`. A ringing phone can be her call or someone else's. Say who is calling, and keep the screen turned away.

**7. Camera.** Where it stands, how high, who is where in the frame, how big. Fixed is safest.

**8. Eight things to avoid, at most.** Then one line on what matters most.

Speech is a bonus. One line for each clip at most, about five words in 2.5 seconds, with a second before and after it.

### The commands

| Step | Command | What it does |
| --- | --- | --- |
| 1 | `npm run week -- check <week>` | Counts the beats, the words and the seconds, and looks for props that read two ways |
| 2 | `npm run week -- silent <week>` | Prints the pictures only. A fresh session that doesn't know the story says what happened |
| 3 | `npm run week -- judge <week>` | Prints the story questions with the rest of the checklist |
| 4 | `npm run week -- prompt <week>` | Prints the prompt for the hardest clip. It refuses until steps 1 and 3 have passed |
| 5 | `npm run week -- frames <week>` | After a clip is back: two frames a second on one sheet, and a blank `seen.json` |
| 6 | `npm run week -- prompt <week> 1` | The next clip. It refuses until the hardest one matches its beats |
| 7 | `npm run week -- build <week>` | Joins the clips. It refuses while any beat is missing or anything contradicts the story |

**Filling in `seen.json`:** look at the frames, not at the spec. Write what a stranger would say happened. Then answer yes or no for each beat, and note anything that says the opposite of the story.

## One person talking to the camera

**Untested.** Correct this after the first clip. One shot has room for far more detail than a drama, so the prompt is long and in labelled parts.

- **Picture for the face only.** One reference picture. List what to keep from it, and say to ignore its background, clothes and angle.
- **Parts, in this order:** identity, styling, camera, place, performance, light and texture, sound, what to avoid, what matters most.
- **Time the performance.** Every half second to a second, one small thing changes: the eyes, a brow, a breath, a hand. Never two at once.
- **Place the camera exactly:** who holds the phone, how high, its angle in degrees, where the face sits, what's cut off.
- **An ordinary room,** with two or three named objects. Phone video, not a studio.
- **Real skin.** Ask for lines, pores and an uneven face. Rule out beauty filters.
- **Name the failures:** a drifting face, extra fingers, robotic blinking, zooms, cuts, text, logos.
- **The last line ranks what matters most,** so the clip maker knows what to give up first.
- **Speech needs time.** One spoken line needs about 10 seconds, with a beat before it and after it.

**The look is its own block.** Swap that block to change a character from drawn to lifelike, and leave the rest.

**TK Ong:** he follows [his bible](../tk-ong/bible.md) and [his look](../tk-ong/look.md). The platform's AI label stays on, and nothing presents him as a real person.

**Leon:** real footage first. A made clip of him needs a photo he supplied for it, his yes to that clip, and the AI label.

## Never ask for

- A logo, a brand, a caption or an end card. Remotion adds the words.
- A real person, company, app or place name.
- An accent played for laughs, or an owner made to look stupid.
- Anything about race, religion, politics or a government scheme.

## What the page says

- The end card and the bio say "By Connective Labs".
- **It never claims that it happened**, or that anyone in it is a client or a real person.
- Set `story` and `ai_label` to `true` in `week.json`. The second turns on Instagram's AI label.

## Ask for the clips

1. **Leon says yes first,** with the share of the free allowance, or the cost, in the question.
2. Send the clip maker one message with the prompt for the hardest clip. `START-HERE.md` in the private half says how to reach it. No way to reach it? The week goes without the drama. Ask for one take, inside the free allowance, and to stop if anything would cost money. Muse also waits for Leon's own yes.
3. Save it as `clips/<number>.mp4` beside `drama.json`, and check its frames. **Somebody has to listen to it as well.**
4. If it's wrong, change only what failed and ask once more. After two bad tries, the week goes without the drama.
5. When the hardest clip is right, ask for the others.
