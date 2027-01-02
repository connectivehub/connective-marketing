# AI drama

Short films about one person's life, made by a video AI. Leon set them apart from infographic Reels on 28 December 2026, because they need "scriptwriting resources and rules" of their own. Who does each job is in [STACK.md](../../../STACK.md#who-does-what-today). Nothing in this folder applies to infographic Reels, and their rules don't apply here, apart from the one named under [Pages](#pages).

**Hand over a life and a feeling, and let the clip maker tell the story.** Leon's own open brief became a film of about 50 seconds in eight shots, and he judged it much better than our two scripts. Ours fixed the camera and every second of one moment, with no cuts. This page replaces the shot-by-shot method.

**No disclaimers in prompts or routine pages,** such as that a character is invented or a page isn't approved. *Leon, 2 January 2027*

## The steps

| # | Do | You have |
| --- | --- | --- |
| 1 | **Find the person.** Five lines: who, whom or what they love, what the work costs them, the help, the last picture. [How](script.md) | `story` in `drama.json` |
| 2 | **Write the brief,** in 60 to 260 plain words. [How](brief.md). Then `npm run week -- check`, and `prompt` prints it | `brief` |
| 3 | **Leon says yes** to one film, with its share of the free allowance in the question | His yes |
| 4 | **The clip maker sends the story in words.** Nothing is filmed yet, and this uses no video | `scenes`, copied in as they came |
| 5 | **Test it before it costs anything.** `check`, then `silent` prints the scenes for a fresh reader, then `judge`. Ask for changes in plain words, twice at most | Every answer a yes |
| 6 | **Say go.** One film | Its files in `clips/`, untouched |
| 7 | **A stranger reviews it,** from [the five questions](brief.md#judge-the-film). It goes no further if it isn't as good as the best film we have | `seen.json` |
| 8 | **Finish it:** words on screen that can be read, the end card, the AI label. Then Leon sees it | The Reel |
| 9 | **Write down** the brief word for word, what came back and what he said, in `work/library/formats/drama-prompts.md` in the private half | The next brief starts from there |

**No planner in the clip maker?** Give the brief to any writing AI for step 4. For step 6, it writes [one prompt for each scene](brief.md#a-clip-maker-that-cant-plan). Everything else stays the same.

**Two tries,** then the week goes without a drama. A second try needs its own yes, unless the first question covered it.

## Pages

| Job | Page |
| --- | --- |
| Find the person, shape the story, write the lines | [script.md](script.md) |
| Write the brief, know the clip maker, judge the film | [brief.md](brief.md), with [an example](drama-example.json) |
| One person talking to the camera | [talking.md](talking.md) |
| A silent one-take routine, to repost under many captions | [TK Ong's routine](routine-example-tk-ong.md). The first try read as too kiddish, and neither version 2 nor 3 is filmed yet |
| A drawn or animated part, such as a title or an end card | [The motion and pace rules](../infographic-reels/media/animation/motion-rules.md), at the `steady` pace. They never apply to the filmed scenes, which keep their quiet moments |
| The research, with links, and the comparison this method came from | `work/library/formats/drama.md` in the private half |

## Not known yet

- **Whether the method works twice.** It rests on one good film and on what the makers of these tools say. The next film is the test.
- **Which part made the difference:** the open brief, the length, the cuts, or the family in it. All four changed at once.
- **Whether owners stop scrolling for it.** Nothing has been posted. Once something is, read how many are still watching at three seconds and at the end, how many send it on, and whether an owner or advisor mentions it. After eight weeks with no mention, dramas stop.
- **A person who comes back** in a second film. One reference picture of them is the first thing to try.
