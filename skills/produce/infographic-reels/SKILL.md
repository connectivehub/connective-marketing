# Infographic Reels

Upright videos of 20 to 45 seconds, drawn and animated, for Instagram and TikTok. Leon asked for this folder on 28 December 2026, after turning down five Reels that only put the report's charts in motion. AI dramas are a separate line, in [their own folder](../drama/SKILL.md), and nothing here applies to them.

**The one idea:** the report is where the point comes from. The Reel is written from nothing for somebody who is scrolling, has never heard of us and will leave in three seconds.

**Everything here is a guess until our own numbers back it.** Leon's words and the platforms' own pages are marked as such. The rest comes from studying other people's videos and published counts.

| Page | Open it to |
| --- | --- |
| This one | Take a chapter to a finished storyboard |
| [hooks.md](hooks.md) | Write and choose the first three seconds, with a worked example |
| [check.md](check.md) | Find out whether it's still a slice of the report |
| [story-reels.md](story-reels.md) | Cut-out people over real places: the code and what we learned |
| [testing.md](testing.md) | Post one video with two openings and see which holds |
| [platforms.md](platforms.md) | See what Instagram and TikTok say, what studies show, and what changes between the two |
| [build.md](build.md) | Build it, render, and run [pre-publish QA](../short-video.md#pre-publish-checklist-short-form--instagram) before v2 / Buffer drafts |
| [storyboard-example.json](storyboard-example.json) | Copy the format |

Who does each job is in [STACK.md](../../../STACK.md#who-does-what-today). The videos we studied, with links and counts, are in the private half: `work/library/formats/infographic-reels.md`. So are worked examples from the report. To rank a new batch against each account's usual views, [use the swipe script](../short-video.md#learn-from-somebody-elses-video).

## The shape of one Reel

**One person, one thing that goes wrong, one thing they do about it.** A list of tips has no story, so nothing makes anybody stay for the second one. Three tips are three Reels.

### 1. Fill in the card

**Start from a talking point in the report.** Read the chapter once, close it, and write what you'd tell a friend who runs a firm. Look for something you could photograph, a number people guess wrong, two things that should match and don't, or a habit that costs something without anybody noticing.

**Leave out** the chapter's title, its bold paragraph, its chart and its order. If the card reads like one of those, it isn't a talking point yet.

| On the card | It answers | A hole here means |
| --- | --- | --- |
| `who` | One person with a job, never "firms" | It'll sound like a brochure |
| `moment` | A day and an hour | There's nothing to draw |
| `thinks` | What they believe just before | There's no turn |
| `turns_out` | What they find out | There's no ending |
| `thing` | The object that carries the story | It'll be slides |
| `send_to` | Who gets sent this, with what words | Nobody will share it |

Then the figure and its source, if it has one. A made-up sum is fine. Don't label it "example" or add a made-up disclaimer on screen or in the caption. **Don't start writing lines until every row is filled.**

### 2. Start with the hook, and stop there

**Show Leon a batch of hooks before writing anything else.** Take them from several talking points, each with its picture in a few words, and let him pick. Write no script, storyboard or voice until he has.

The hook asks something and the ending answers it. Write at least five hooks of three kinds or more for a talking point, and once one is picked, write its last line straight away. In a week with [a hook test](testing.md), one video goes out with two of them. [How to write a hook](hooks.md), starting with [the pattern Leon approved](hooks.md#start-here-say-what-an-owner-would-say). A hook the ending can't pay off is thrown out.

### 3. Fill the spine

| Beat | When | Its job | Starts like |
| --- | --- | --- | --- |
| **1. Trouble** | 0 to 3 s | The thing, already going wrong. It makes the viewer curious at once | "This [thing] [went wrong]." |
| **2. The easy job** | to 20% | What should have happened, so the viewer can see the gap | "All [who] had to do was…" |
| **3. It gets worse** | to 55% | Two or three steps, each caused by the one before | "But… so… so…" |
| **4. The turn** | 40% to 65% | The one line that changes what the viewer believed | "Turns out…" |
| **5. The fix** | to 90% | One action, shown being done | "Now…" |
| **6. The loop** | last 2 s | The first picture again, changed | The same words or hour as beat 1 |

**Join every line with "but" or "so".** If two lines only join with "and then", one of them is a list item. Cut it.

**Words:** about 2.5 a second. 20 seconds is 50 words, 30 seconds is 75. One sentence a beat, said the way you'd say it across a table.

**Name the problem properly.** The proper term comes after the hook, and before its explanation. Leon wants a concept named properly. A viewer wants a reason to care first. So: picture, then term, then what it means. One term in a Reel, or none if the problem has no proper name.

### 4. Pick how it runs

The spine stays. What changes is where the tension comes from.

| Shape | Use when the point is | Beat 3 is |
| --- | --- | --- |
| **What happened** | A mistake or a loss | Following one job as it slips |
| **The race** | Two ways of doing one job | Two clocks, and one falls behind |
| **The bill** | A cost nobody adds up | Lines landing on a total that keeps growing |

### 5. Cut

Do these on the script alone, before any storyboard.

- **Delete each line in turn.** If the story still works, leave it deleted.
- **Read it to somebody and stop after beat 1.** If they don't ask what happened, rewrite beat 1.
- **Read them the whole thing.** They should tell it back in one sentence that matches `turns_out`.
- **Say it aloud.** A line you stumble on, the voice will too.
- **Time it.** `node scripts/ig-tools/beats.ts script.txt --target 30`, one line of the script a row. It flags a hook past 3 seconds, a line past 4, and an ending that doesn't echo the start. [More on the script](../short-video.md#check-the-words-before-you-build).

### Keep a loop open

An open loop is a question the viewer is waiting to see answered ([Jay Acunzo](https://jayacunzo.com/blog/open-loops-a-simple-technique-to-make-your-stories-more-gripping)). Leon asked for it on 29 December. Not yet tested on viewers.

- **The big loop:** the hook asks it, and it closes only near the end.
- **Small loops:** before one closes, open the next. "That saves this customer. The next one is still in danger."
- **Turn on "but".** It reopens the question just when the viewer thinks they know.
- **Pay every loop, at the size you promised.** A tease with a small answer is clickbait.

### 6. Storyboard it

One file, `storyboard.json`, in the piece's folder. A row begins whenever something new is seen or said, so one beat of the spine may be two or three rows.

- **The picture does the work.** Cover the words. If the story is gone, change the picture and leave the words alone.
- **Change the frame, and not only its contents:** from above, close up, split in two, one thing alone in the dark.
- **Twelve words on screen at most,** besides captions and the source.
- **Break the pattern once.** One beat nobody would expect in a video from an AI firm.
- **Our name is small and early,** or in the last picture. No card at the end with a slogan on it.
- **No ask.** Nothing about calling us, and no "comment a word and I'll send it".

### 7. Check it

`node scripts/reel.ts <piece>/storyboard.json`, then [the reader's questions](check.md#what-only-a-reader-can-answer), answered by somebody who didn't write it. Two rewrites at most, then take the next card.

### 8. Hand it to the builder

The storyboard, the voice file if there is one, and nothing else. [The brief](build.md) covers the rest: [design before code](build.md#design-before-code-0), [motion references and style tags](build.md#motion-and-visual-references-0), the [reference-first iteration loop](build.md#reference-first-iteration), and when the channel needs it, [progressive architecture](build.md#progressive-architecture-connectivelabs-remotion). Then [the gates](../../craft/gates/README.md), and Leon's go.

## A worked example

Made-up numbers. **The first try** is a list, and it's how most first tries come out:

> Meetings cost more than you think. Eight people for an hour is four hundred dollars. Here are three ways to fix it. Shorter meetings, fewer people, and written updates.

It has no person, nothing goes wrong, every line could move, and the answer is in line one.

**On the spine:**

| Beat | Line |
| --- | --- |
| Trouble | This meeting has a meter. |
| The easy job | Sam only had to hear one slide. |
| It gets worse | But the slide is last, so Sam sits for an hour. So do four others who came to listen. |
| Turn | Turns out the free meeting costs twenty thousand a year. |
| Fix | So now the listeners get the notes, and four chairs leave. |
| Loop | The meter's still running, at half the speed. |

## Rules that hold in every one

1. **Real figures show their source in the frame,** in small type, while the figure is up. Made-up ones carry no "example" label.
2. **Nothing can be traced to a client.** Stories from calls lose the name, the trade detail and the figures.
3. **The joke is on the situation.** Never on the owner, and never on the staff. Don't stoke fear about AI or about data.
4. **Never "it's not this, it's that",** in the voice, on screen or in the caption. No question to the reader about their own firm. **Leon, firm.**
5. **Our own words and drawings.** A pattern is fair to borrow. A line, a drawing, a character or a named label isn't.
6. **Say when it isn't worth doing,** if that's true. An advisor will forward that part.

## The post around it

- **Caption:** two to four short lines. The first says what the video is about in the words an owner would search. Then the one thing worth knowing that the video left out, then the source. Up to three hashtags, or none.
- **Read the caption as the feed shows it:** `node scripts/ig-tools/caption.ts caption.txt --keywords "<the words an owner would search>"`. It shows what comes before "... more" and fails more than Instagram's 5 hashtags. The limit here is still 3.
- **Cover:** a frame from the Reel with the hook line on it, inside the middle 1080 x 1440, which is what a profile shows.
- **Both apps get the same clean file,** uploaded to each. Never a download from the other one. [What else changes](platforms.md#what-changes-on-tiktok).

## When it's out

Write down, at seven days (and [run the hook results](testing.md#read-it) if it was a test): skip rate, sends for each person reached, average watch time, and where the curve drops. Next to it, the hook's kind. After ten Reels, drop the kind with the worst skip rate and write more of the best. What we'd be comparing against is in [platforms.md](platforms.md#what-studies-show).
