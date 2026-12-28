# Infographic Reels

Upright videos of 20 to 45 seconds, drawn and animated, for Instagram and TikTok. Leon asked for this folder on 28 December 2026, after turning down five Reels that only put the report's charts in motion. AI dramas are a separate line, in [their own folder](../drama/SKILL.md), and nothing here applies to them.

**The one idea:** the report is where the point comes from. The Reel is written from nothing for somebody who is scrolling, has never heard of us and will leave in three seconds.

**Everything here is a guess until our own numbers back it.** Leon's words and the platforms' own pages are marked as such. The rest comes from studying other people's videos and published counts.

| Page | Open it to |
| --- | --- |
| This one | Take a chapter to a finished storyboard |
| [hooks.md](hooks.md) | Write and choose the first three seconds, with a worked example |
| [check.md](check.md) | Find out whether it's still a slice of the report |
| [platforms.md](platforms.md) | See what Instagram and TikTok say, what studies show, and what changes between the two |
| [build.md](build.md) | Build it. This page is the whole brief for the builder |
| [storyboard-example.json](storyboard-example.json) | Copy the format |

Who does each job is in [STACK.md](../../../STACK.md#who-does-what-today). The videos we studied, with links and counts, are in the private half: `work/library/formats/infographic-reels.md`. So are worked examples from the report.

## From the report to a storyboard

### 1. Find talking points

Read the chapter once, close it, and write down what you'd tell a friend who runs a firm. Look for four things:

- **Something you could photograph.** A quote, a van at a gate, a desk with a pile on it.
- **A number that people guess wrong.**
- **Two things that should match and don't.**
- **A habit that costs something without anybody noticing.**

Write three to six of them as cards. **A card with a hole in it isn't ready,** because the hole is where the lecture comes from.

| On the card | It answers |
| --- | --- |
| `who` | Whose day is this? One person with a job, never "firms" |
| `moment` | When does it happen? A day and an hour |
| `thinks` | What do they believe just before? |
| `turns_out` | What do they find out? |
| `thing` | What can we draw that carries the whole story? |
| `send_to` | Who gets this sent to them, and with what words? |

Then the figure and its source, if it has one. A made-up sum is fine, and the screen says "example".

**Leave out** the chapter's title, its bold paragraph, its chart and its order. If the card reads like one of those, it isn't a talking point yet.

### 2. Write rival hooks

Take the best card. Write at least five hooks for it, of three kinds or more, and pick one. [How](hooks.md).

### 3. Storyboard it

One file, `storyboard.json`, in the piece's folder. A row begins whenever something new is seen or said.

| Part | Rough share | Its job |
| --- | --- | --- |
| **Hook** | 0 to 3 seconds | A thing in trouble, one line, a question the viewer now has |
| **Raise it** | to about a quarter | Why the easy answer is wrong, or how much worse it gets |
| **Small loops** | to about 60% | Each beat settles one small thing and opens the next |
| **Turn** | around 60% | What they believed stops being true. The answer arrives here, at the earliest at 40% |
| **Use** | the rest | What somebody does about it, shown happening |
| **Last picture** | 2 seconds | The first picture again, changed. It runs back into the start |

- **Say it out loud.** A voice carries the story, about 2.5 words a second, so 30 seconds is 75 words. Captions show the same words.
- **The picture does the work.** Cover the words. If the story is gone, change the picture and leave the words alone.
- **Change the frame, and not only its contents:** from above, close up, split in two, one thing alone in the dark.
- **The proper term comes after the hook, and before its explanation.** Leon wants a concept named properly. A viewer wants a reason to care first. So: picture, then term, then what it means. One term in a Reel, or none.
- **Twelve words on screen at most,** besides captions and the source.
- **Break the pattern once.** One beat that nobody would expect in a video from an AI firm.
- **Our name is small and early,** or in the last picture. No card at the end with a slogan on it.
- **No ask.** Nothing about calling us, and no "comment a word and I'll send it".

### 4. Check it

`node scripts/reel.ts <piece>/storyboard.json`, then [the reader's questions](check.md#what-only-a-reader-can-answer), answered by somebody who didn't write it. Two rewrites at most, then take the next card.

### 5. Hand it to the builder

The storyboard, the voice file if there is one, and nothing else. [The brief](build.md) covers the rest. Then [the gates](../../craft/gates/README.md), and Leon's go.

## Rules that hold in every one

1. **Real figures show their source in the frame,** in small type, while the figure is up. Made-up ones say "example".
2. **Nothing can be traced to a client.** Stories from calls lose the name, the trade detail and the figures.
3. **The joke is on the situation.** Never on the owner, and never on the staff. Don't stoke fear about AI or about data.
4. **Never "it's not this, it's that",** in the voice, on screen or in the caption. No question to the reader about their own firm. **Leon, firm.**
5. **Our own words and drawings.** A pattern is fair to borrow. A line, a drawing, a character or a named label isn't.
6. **Say when it isn't worth doing,** if that's true. An advisor will forward that part.

## The post around it

- **Caption:** two to four short lines. The first says what the video is about in the words an owner would search. Then the one thing worth knowing that the video left out, then the source. Up to three hashtags, or none.
- **Cover:** a frame from the Reel with the hook line on it, inside the middle 1080 x 1440, which is what a profile shows.
- **Both apps get the same clean file,** uploaded to each. Never a download from the other one. [What else changes](platforms.md#what-changes-on-tiktok).

## When it's out

Write down, at seven days: skip rate, sends for each person reached, average watch time, and where the curve drops. Next to it, the hook's kind. After ten Reels, drop the kind with the worst skip rate and write more of the best. What we'd be comparing against is in [platforms.md](platforms.md#what-studies-show).
