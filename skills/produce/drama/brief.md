# Brief the clip maker, and judge the film

Part of [the drama folder](SKILL.md). [The story](script.md) comes first.

A brief is what you'd tell a good director over coffee. It says who this is about and what people should feel. The scenes, the shots and most of the lines are theirs.

**Did Leon write the brief himself?** Send it exactly as he typed it.

## The brief, in this order

1. **What and where:** a short upright film for Reels and TikTok, its length, set in Singapore.
2. **The person,** in three or four sentences: age, trade, what they're good at, whom they love, what it's costing them.
3. **The feeling.** What it should make somebody think of or want to do. "I want people to think of their own parents."
4. **The help,** in a sentence, with how small it stays.
5. **What must be true:** two or three details, no more. How people live and talk here.
6. **What's theirs to choose:** the scenes, the shots, the words on screen.
7. **"Before you film anything, send me the story, scene by scene, with the words on screen. Then wait for my go."**

Leave out seconds, camera terms and gestures. Say what you want, and keep what you don't want to one or two lines, because naming a thing can put it in the film. [An example](drama-example.json).

## When the story comes back

Copy its scenes into `drama.json`, mark the one with the help, and test it as [step 5](SKILL.md#the-steps) says. Answer the way you'd answer a director: "I don't feel what she's missing yet", and not "at 0:14, cut to her hands". Change what a stranger got wrong, and leave the rest.

## A clip maker that can't plan

Any writing AI turns the agreed scenes into prompts, one for each scene:

- About 100 words, for 10 seconds or less.
- One clear action, or two small ones. Several cuts are fine when the maker allows them.
- The same description of the person every time, word for word, and the same reference picture.
- Who speaks, how, and the line in quotes, once.
- The sounds you want. Ask for no words in the picture, and add them afterwards.

## Judge the film

Somebody who hasn't read the story or the brief looks first: a person, or a fresh AI session with the frames. `npm run week -- frames <week>` makes the sheet and a blank `seen.json`.

1. **Who** is it about?
2. **Whom or what** do they love?
3. **What** is the work costing them?
4. **What changed,** and why?
5. **What did you feel,** and at which picture?

Then somebody who knows the story fills in the rest:

- **Same story?** The first four answers match `story`, without help.
- **Anything that disagrees?** Words against the picture, day against night, a face or a thing that changes, writing that's nonsense, a line from [the Never list](script.md#never).
- **As good as our best?** Play both, one after the other, with no sound and then with it. `work/2027-q1/pieces/` in the private half has the best one so far. If the new one is worse, say where.

**Somebody has to listen as well.** An AI that only sees frames says so, and leaves the sound to a person.

**One thing wrong?** Ask for that scene again. **The story wrong?** Go back to the words, not to another film. Leon sees a film only when all of this passes.

## Finish

- Words on screen stay up long enough to be read twice, clear of the bottom fifth. If the maker's own are small or wrong, ask for the film without them, and Remotion adds ours.
- The end card has one short line, then "By Connective Labs". Leave out the line if the last picture has said it.
- Set `story` and `ai_label` to `true` in `week.json`. The second turns on Instagram's AI label.

## Never ask for

- A logo, a brand, or a real person, company, app or place name.
- An accent played for laughs, or an owner made to look stupid.
- Anything about race, religion, politics or a government scheme.

## What today's clip maker can do

**Muse.** Swapping it? Rewrite this section, and nothing else has to change. From [Meta's own guide](https://dev.meta.ai/docs/skills/muse-video-2-guide.md), [Meta's launch page](https://about.fb.com/news/2026/12/introducing-muse-image-2-muse-video-2-new-ai-features), [OpenArt's tests](https://openart.ai/blog/post/muse-video-2-prompt-guide) and our own films. Read on 28 December 2026.

- **It plans.** One request can become several scenes, which it joins. Meta tells other AIs to send a person's own prompt "as written", because heavy rewriting tends to make results worse.
- **One take is 4 to 30 seconds,** and about 10 follows the words best. A longer film is several takes.
- **It cuts.** Several shots fit in one take. Too many events in one take, and the end [gets dropped or scrambled](https://www.getstarrd.app/blog/muse-video-2-prompt-guide). About one event in five seconds is safe.
- **Naming what you don't want can make it appear.**
- **It adds things nobody asked for:** speech, music, watches, words on signs.
- **30 seconds uses about 15% of a week's free allowance** (Leon, 25 December 2026). So 45 seconds is about 23%, if it scales evenly.

**How to reach it** is in `START-HERE.md` in the private half. Send one message with the brief, and stop if anything would cost money.
