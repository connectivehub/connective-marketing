# Start here

Every agent reads this page first, with no memory of what came before. It says what we're making, where each fact lives, how work gets picked up and how a round ends. What is on `main` is current. Claude Docs, Notion pages and chats link here and don't repeat what is here.

## The whole pipeline in one minute

Connective Labs is a Singapore firm that builds AI for small and mid-sized firms and looks after it. Leon owns it and does its marketing alone. The goal is more first calls with owners who already trust him ([positioning.md](positioning.md)).

| # | Stage | What comes out | Who decides | How |
| --- | --- | --- | --- | --- |
| 1 | Research | One Connective view for each chapter, with its evidence | Agents | [skills/research](skills/research/SKILL.md) |
| 2 | Report, each quarter | The Connective Take, ten chapters | **Leon says yes** | [Layout](docs/house-note/FORMAT.md), [writing rules](skills/produce/leon/platforms/report.md), [charts](skills/craft/charts/SKILL.md) |
| 3 | A batch, each week | From one chapter: LinkedIn, X, two or three videos, and a GroundLevel article every second week | Agents | [The paths and their pace](ARCHITECTURE.md#the-paths), [a week](ARCHITECTURE.md#4-a-week), [what works in each format](skills/research/formats.md), [the voices](skills/router.md) |
| 4 | Checks | Eight gates passed, batch frozen | Code, and a second AI | [The gates](skills/craft/gates/README.md) |
| 5 | Go | His word on that exact batch | **Leon says go** | [How it's enforced](SPEC.md#how-his-go-is-enforced) |
| 6 | Post | The week scheduled in Buffer | GitHub Actions | [SPEC.md](SPEC.md#github-actions) |
| 7 | Learn | Results and his rejections, turned into rules | Agents | [skills/learn](skills/learn/SKILL.md). Rejections work today. Results aren't built yet |

**Today:** the first report is [live on the website](https://www.connective-labs.com/research/the-connective-take-2027-q1) with nine chapters, one trial week was built and closed without posting, nothing has been posted, and only the Connective Labs Instagram is in Buffer. [ROADMAP.md](ROADMAP.md) has the detail.

**Words that mean the same thing:** the report, the house note and The Connective Take. **The private folder** is the Marketing System folder below, wherever you have it. A chapter was once called a research note.

## Three content tracks

Keep them apart. Each has its own rules, and one track's rules don't apply to another.

| Track | What it is | Rules and resources |
| --- | --- | --- |
| **Video** | AI-made clips: TK Ong, and the short dramas | TK Ong: [start here](skills/produce/tk-ong/README.md). Dramas and the clip routine: [skills/produce/drama](skills/produce/drama/SKILL.md) |
| **Photo carousels** | Swipe-through slides, planned for TK Ong. None posted | [Look and slide rules](skills/produce/tk-ong/look.md), [captions by platform](skills/produce/tk-ong/platforms/README.md), the template in [templates/carousel](templates/carousel/) (`npm run render:carousel`). The slide rules date from 21 December |
| **Infographic Reels** | Drawn, animated explainers from the report | [skills/produce/infographic-reels](skills/produce/infographic-reels/SKILL.md) |

## Two repos

This one is public. The other half is private, on purpose, so nothing here is missing by accident.

| | Holds | Entry page |
| --- | --- | --- |
| **connectivehub/connective-marketing**, public | How we work: steps, skills, rules, code, decisions fit for anyone, and posts Leon approved | This page |
| **connectivehub/company-os**, private | What we think and make: the list of sources, opinions, evidence, chapters, drafts, reasons, what's waiting on Leon | `Connective Labs Overview/HQ - Marketing/Marketing Initiatives/Marketing System/START-HERE.md` |

**Read `START-HERE.md` next if you can open it.** It has what Leon has decided in his own words, what he turned down, and what to do next. If you can't open it, do only work that this repo covers by itself, and say what you couldn't see. Never guess Leon's view.

## Your job, and the page for it

| Asked to | Go to |
| --- | --- |
| "Read the to-dos", or build something | [TODO.md](TODO.md). It is short on purpose |
| Research a topic or a chapter, or add a source to follow | [skills/research/SKILL.md](skills/research/SKILL.md) |
| Leon threw in something new: a link, a video, a note | [skills/research/intake.md](skills/research/intake.md) |
| Write a batch, or build one: what to read first | [Writers' desk](skills/research/writers-desk.md), [producers' desk](skills/research/producers-desk.md) |
| Find out what works in a format: hooks, prompts, length | [skills/research/formats.md](skills/research/formats.md), which stands alone |
| Read X, or grow the list of people on it | [skills/research/x.md](skills/research/x.md), which stands alone |
| Write or fix a chapter of the report | [skills/produce/leon/platforms/report.md](skills/produce/leon/platforms/report.md), with its evidence page from the private half |
| Find small accounts' breakout posts and take them apart | [skills/research/outliers.md](skills/research/outliers.md) |
| Test one hook against another | [testing.md](skills/produce/infographic-reels/testing.md) |
| Anything about TK Ong: his clips, his account, warming it up, testing captions | [skills/produce/tk-ong/README.md](skills/produce/tk-ong/README.md) |
| Write or build an infographic Reel | [skills/produce/infographic-reels/SKILL.md](skills/produce/infographic-reels/SKILL.md). Building one only? [build.md](skills/produce/infographic-reels/build.md), which stands alone |
| Make a week of posts | [ARCHITECTURE.md](ARCHITECTURE.md#4-a-week), with the files in [SPEC.md](SPEC.md#a-week) |
| Make or tune the voice, music, sound effects, animation or video file of an infographic Reel | [skills/produce/infographic-reels/media](skills/produce/infographic-reels/media/README.md) |
| Write, judge or grade anything else | [skills/router.md](skills/router.md), and only the stage it names |

## Where things live

| Question | Home |
| --- | --- |
| Who we're for and what marketing must achieve | [positioning.md](positioning.md) |
| What Leon believes, and how he talks | [profile/leon.md](profile/leon.md) |
| How content flows, the rhythm, the pillars, the identities | [ARCHITECTURE.md](ARCHITECTURE.md) |
| Who does each job today, where the work lands, and who picks it up next | [The one table](STACK.md#who-does-what-today) |
| Which tools we use, and what to switch to | [STACK.md](STACK.md#tools) |
| What was chosen, when, and what replaced it | [DECISIONS.md](DECISIONS.md). The private half has the rest, with his words |
| What is built, half built or missing | [ROADMAP.md](ROADMAP.md) |
| What to build next, and what waits on Leon | [TODO.md](TODO.md) |
| The files of a week, the commands, and how approval is enforced | [SPEC.md](SPEC.md) |
| **The work itself:** research, the report, clips, posts, articles, and what readers got | `work/INDEX.md` in the private half. [Where the work goes](#where-the-work-goes) |
| The list of sources to follow | `work/library/sources.md` in the private half. News feeds are in [config/feeds.json](config/feeds.json) |
| How the quarterly report is laid out | [docs/house-note/FORMAT.md](docs/house-note/FORMAT.md) |
| How to turn an approved edition into the PDF and its page on the website | [Putting an edition on the website](docs/house-note/FORMAT.md#putting-an-edition-on-the-website) |
| Claims we checked in December, and ones never to make | [fact-checks.md](docs/house-note/v0.1/fact-checks.md) |
| How Leon sounds in the report, the blog, LinkedIn, X and speech | [skills/produce/leon/SKILL.md](skills/produce/leon/SKILL.md), then one file in `skills/produce/leon/platforms/` |
| How TK Ong, the cartoon towkay, sounds | [skills/produce/tk-ong/bible.md](skills/produce/tk-ong/bible.md) |
| How to shape a short video, before its script or spec | [skills/produce/short-video.md](skills/produce/short-video.md) |
| How to turn the report into an infographic Reel, check it, and build it | [skills/produce/infographic-reels/SKILL.md](skills/produce/infographic-reels/SKILL.md) |
| How to make an AI drama: the story, the brief, and how a film is judged | [skills/produce/drama/SKILL.md](skills/produce/drama/SKILL.md) |
| How to read people on X, for any AI that can open it | [skills/research/x.md](skills/research/x.md) |
| What every post has to pass | [skills/craft/gates/README.md](skills/craft/gates/README.md) |
| How a draft is scored, and how X would weigh it | [docs/GRADE-CONTENT.md](docs/GRADE-CONTENT.md), [docs/SCORE-X.md](docs/SCORE-X.md) |
| Posts Leon has approved | [posts/](posts/) |
| Setting names (never values) | [.env.example](.env.example) |
| History, not to work from | [tickets/](tickets/) and [docs/handoff/](docs/handoff/) |

## Keeping it one home

- **No step belongs to one AI.** Pages name the job, and [STACK.md](STACK.md#who-does-what-today) says who does it today and who could instead. Never write a step that needs one AI's memory, chat, folder, sign-in or hosted page without a second way beside it.
- **A fact has one file.** Anywhere else, link to it. If you find a copy, replace the copy with a link.
- **A tool or an AI changed?** Edit its one row in STACK.md, and add a line to DECISIONS.md.
- **Two pages disagree?** The home in the table above wins. Fix the other page in the same pull request.
- **You disagree with a choice?** Propose it as a pull request to the page that holds it. Don't start a second page.
- **Keepers:** the [stack keeper](STACK.md#who-does-what-today) keeps STACK.md. Leon settles positioning.md and profile/leon.md, so never edit those two unless his own words change them.

## End every round by pushing

**Work isn't finished until it's on `main`, in the right repo.** Leon asked for every artifact, decision, reason, design and process to be here, so that an AI with no memory can carry on. It applies to every agent and every round, however small.

| You made or learned | It goes in |
| --- | --- |
| A choice, or something he turned down | [DECISIONS.md](DECISIONS.md) if a stranger may read it. His words and the private reasons go in `decisions.md` in the private half |
| A way of working, a step, a rule | The skill or page that owns it, here |
| A rejection of his | [Four places, in order](skills/craft/gates/README.md#when-he-turns-something-down): the piece, `decisions.md`, a rule with a test, and `past.jsonl` |
| A tool or a design change | [STACK.md](STACK.md) or [ARCHITECTURE.md](ARCHITECTURE.md), and a line in DECISIONS.md |
| What's built, next or waiting | [ROADMAP.md](ROADMAP.md) and [TODO.md](TODO.md). The full waiting list is in `START-HERE.md` |
| Leon's yes to a report | His words, the time and the commit he read, in `decisions.md` in the private half |
| A source, a note, an idea, evidence, a chapter, a chart, a clip, a draft, a week | `work/` in the private half, [filed like this](#where-the-work-goes). Never here |
| A post he said go to | [posts/](posts/), through `week -- release` only |

Then:

1. **Mark what each thing is.** Decided by Leon, suggested, or turned down. A draft must never read as a decision.
2. **Sort it with [the reader test](skills/judge/SKILL.md#the-reader-test).** If you're not sure a line is fit for strangers, it's private.
3. **Pull first** in both repos, so you don't write over someone.
4. **Open a pull request, merge it once checks pass, and open one changed page on `main`.** Leon has said to merge here without asking.
5. **Say what you left out,** and why.

## Where the work goes

Instructions and work are kept apart. This repo says how. `work/` in the private half holds what was made, and its `README.md` has the whole rule. In short, take the first line that fits:

1. **Readers have it already:** `work/<edition>/published/`. Posts are the exception, and live in [posts/](posts/) here.
2. **Something for readers, still being made:** `work/<edition>/pieces/w<NN>/<name>/`, with its clips, drafts and finished file together.
3. **Part of the report:** `work/<edition>/report/`.
4. **Research for one chapter:** `work/<edition>/research/`.
5. **Anything else:** `work/library/`, for sources, reading, topics, formats and footage.

Every page there starts with this header, because a folder can't show two topics or a change of status. Nothing moves once it's filed.

```
---
made: 2027-01-14
topics: checking, quotes
status: draft
---
```

Then `python3 work/index.py` rebuilds the index and says what's misfiled.

## Limits for every agent

- Draft only. Nothing is scheduled without Leon's go on that exact batch. Only `week -- release` writes to `posts/`, and only the Post action sends it. Never post, send, or reply to anyone.
- No live calls from a test. Only the Post action schedules or publishes through Buffer, and only after Leon's go. One exception: the [Instagram lead](STACK.md#who-does-what-today) may load Instagram Reels into Buffer as drafts before his go. A draft never posts itself.
- Spend nothing. No paid model, service or compute without Leon's word. Use the smallest model that does the job properly.
- Every line passes [the reader test](skills/judge/SKILL.md#the-reader-test) before it goes in this repo, which is public.
- No client names or details that point to one, in code, tests, samples, pull requests or logs. No secrets either: names go in `.env.example`, values never.
- A scripted story or a character never claims to be real. [The rule](ARCHITECTURE.md#5-rules-that-never-bend).

## Drafts are graded before they are handed back

This is for a post drafted outside a weekly batch, such as a `/goal` or `/swarm` job. In a batch, the eight gates do this work. Every post a worker drafts is graded with grade-content before it is reported done. The procedure, the tool calls and the exit codes are in [.agents/skills/grade-content/SKILL.md](.agents/skills/grade-content/SKILL.md). Follow it for `/goal` and `/swarm` jobs alike.

For a grading job, do not change code under `lib/` or `mcp/` for one: documentation and skill files only, unless the job says otherwise.
