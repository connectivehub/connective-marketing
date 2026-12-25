# Write a spec for Muse

Claude writes every word of the spec, and Muse turns it into clips. The spec has to say everything, because Muse only sees what's in the message.

Two kinds of clip, two templates:

| Clip | Copy | Length of a prompt |
| --- | --- | --- |
| A short drama, in several shots | [spec-template.md](spec-template.md) | About 100 words a shot |
| One person talking to the camera, in one shot | [talking-template.md](talking-template.md) | Up to about 400 words |

The copy goes in the week's private folder, as `drama.md`. A finished spec never goes in this repo. [One worked example](talking-example-tk-ong.md) does, to show the format.

## What Muse can do

From Muse's own answer on 25 December 2026, and [OpenArt's prompt guide](https://openart.ai/blog/post/muse-video-2-prompt-guide). Three clips made from one spec on that day kept their faces, clothes and room.

- Clips of 4 to 30 seconds, upright 9:16, with speech and sound. **About 10 seconds follows the words best.**
- At most six clips asked for in one message.
- It takes reference pictures. Faces can still drift between clips.
- It treats a spec as a brief. Don't count on exact frames.

## Order of work

1. **One line:** who wants what, what stops them, and what turns. If the turn isn't clear in one line, the story isn't ready.
2. **Shot table:** what each clip changes. Cut a clip that changes nothing.
3. **Character sheet:** each person in 20 to 30 words. Paste the same words into every clip, unchanged.
4. **What carries over:** light, time, props and where people stand, at the end of one clip and the start of the next.
5. **The prompts,** by the rules below.
6. **Read them as Muse.** Anything that needs the other clips to make sense gets written out.

## Rules for each prompt

- **One shot, one paragraph, about 100 words.** A second shot gets its own paragraph, about 40 words more, and at least 3 seconds.
- **In this order:** who, where, what happens, camera (where it starts, how it moves, where it ends), sound, look.
- **Say the length** in the prompt, and ask for the same length.
- **Speech:** name who speaks, how, then a short line in quotes. About five words for every 2.5 seconds, and each line once.
- **More than one shot?** Give time ranges, like "0 to 4 seconds".
- **A reference picture gets one job,** said in the first line: "Use picture 1 only for Mdm Lim's face and clothes." Attach it to every clip she's in.
- **Repeat what must not change:** "Keep her face, hair and clothes the same throughout."
- **End with what to leave out:** music, words on screen, logos.
- **No notes to yourself.** Muse may film them.

## One person talking to the camera

**Untested.** Correct this after the first clip. One shot has room for far more detail than a drama, so the prompt is long and in labelled parts.

- **Picture for the face only.** One reference picture. List what to keep from it, and say to ignore its background, clothes and angle.
- **Parts, in this order:** identity, styling, camera, place, performance, light and texture, sound, what to avoid, what matters most.
- **Time the performance.** Every half second to a second, one small thing changes: the eyes, a brow, a breath, a hand. Never two at once.
- **Place the camera exactly:** who holds the phone, how high, its angle in degrees, where the face sits, what's cut off.
- **An ordinary room,** with two or three named objects. Phone video, not a studio.
- **Real skin.** Ask for lines, pores and an uneven face. Rule out beauty filters.
- **Name the failures:** a drifting face, extra fingers, robotic blinking, zooms, cuts, text, logos.
- **The last line ranks what matters most,** so Muse knows what to give up first.
- **Speech needs time.** One spoken line needs about 10 seconds, with a beat before it and after it.

**The look is its own block.** Swap that block to change a character from drawn to lifelike, and leave the rest.

**TK Ong:** he follows [his bible](../tk-ong/bible.md) and [his look](../tk-ong/look.md). The platform's AI label stays on, and nothing presents him as a real person.

**Leon:** real footage first. A made clip of him needs a photo he supplied for it, his yes to that clip, and the AI label.

## Never ask Muse for

- A logo, a brand, a caption or an end card. Remotion adds the words.
- A real person, company, app or place name.
- An accent played for laughs, or an owner made to look stupid.
- Anything about race, religion, politics or a government scheme.

## What the page says

- The end card and the bio say "By Connective Labs".
- **It never claims that it happened**, or that anyone in it is a client or a real person.
- Set `story` and `ai_label` to `true` in `week.json`. The second turns on Instagram's AI label.

## Ask for the clips

1. Post one message to Muse in Leon's Pachat group with every prompt, numbered. Ask for one take of each, inside the free allowance, and to stop if anything would cost money. **Muse waits for Leon's own yes** before it uses his allowance on another agent's ask.
2. Save each clip as `clips/1.mp4`, `clips/2.mp4` and so on.
3. **Watch and listen to all of it.** Check the faces, the hands, the words spoken, and that no writing or logo crept in.
4. Ask again for a bad clip once, changing only what failed. After two bad tries, the week goes without the drama.
