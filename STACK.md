# Stack

**Keeper:** Kenji. Anyone can propose a change as a pull request to this page.

The jobs stay the same. The tools doing them will change, so each job is one row. To swap a tool, change its row here and add a line to [DECISIONS.md](DECISIONS.md).

**State:** `live` is in use for our own work, which doesn't mean anything has been posted. `built` passes its tests on stand-ins but has never called the real service. `none` isn't here yet.

| Job | Tool today | State | Why | Switch when |
| --- | --- | --- | --- | --- |
| Hold the words, rules and plans | GitHub, this public repo | live | Every agent can read and write it | No reason in sight |
| Test the code, and send approved posts to Buffer | GitHub Actions | built | Free for public repos | |
| Hold sources, opinions, drafts, past posts and private words | Connective's private repo, connectivehub/company-os. Claude Duet works in its own folder and copies back at the end of each round | live | A draft in a public repo is already published, and any agent with access to the private repo can carry on | It outgrows files |
| Research | [skills/research](skills/research/SKILL.md): web search, the writers' own pages, Leon's calls through Claude Duet. X only when he signs in | live | Plain files, no paid service | A source we need can't be read this way |
| Draw the report's exhibits | Vega-Lite and our own shapes, `scripts/render-exhibit.ts` | live | Free, and every chart comes from a file we can check | |
| Plan, write, check and build each week | Claude Duet | live | It hears Leon's go, and the private folder is there | It costs more than Leon wants to spend |
| Gate every post | [Eight gates](skills/craft/gates/README.md), our own code, plus a fresh Claude session as judge | live | The same answer every time, with a report for each post | It passes something Leon turns down. Then a rule and a test are added |
| Infographic video, captions, end cards | Remotion | built | Leon chose it. [Free while the whole company is three people or fewer](https://www.remotion.dev/docs/license/faq) | Connective passes three people. Next choice: HyperFrames |
| Drama clips | Muse, asked on Pachat | live | It makes the clip from a written spec and posts it back, inside the free allowance | The allowance is too small, or Meta charges |
| Keep approved videos | This repo, in `posts/` | built | Small files, and git remembers every version | The repo passes 500 MB. Then IONOS S3 |
| Versions of video being edited | git now, v2 later | none | v2 earns its place once we cut real footage over several rounds. It needs S3 first, because it doesn't bring its own | The first piece made from Leon's own footage |
| Post | Buffer, free plan | built | Three channels, ten scheduled posts on each | A fourth channel earns its price |
| Approve | Leon, in the main chat | live | He's already there. One message, one word | |
| Carousel slides | Our own template | built | Free | |

## How the parts talk to each other

One week, end to end. No step calls a paid service, and only two keys exist. The report it draws from is made earlier: [research](skills/research/SKILL.md), [writing](skills/produce/leon/platforms/report.md), Leon's comments, his yes.

| # | Step | Tool and owner | Interface | In | Out | Key | When it fails | State |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Gather | Claude Duet | Its connectors to Leon's own accounts, web search, `week -- past` | The report's chapter, the news, past posts | What this week says | Leon's sign-ins, held by Claude | It uses what it has. A missing story isn't replaced | live |
| 2 | Write | Claude Duet | The skills in this repo | Step 1 | Text files, `week.json`, the Muse spec | none | | live |
| 3 | Clips | Muse, Leon's | Pachat's web API, one message each way | The spec | `clips/*.mp4` | Duet's Pachat token, in its private folder | It's made one clip at a time, hardest first. Two tries, then the week goes without the drama. Muse also waits for Leon's own yes | works. New story format not tried yet |
| 4 | Check | [Eight gates](skills/craft/gates/README.md), our code, and a fresh Claude session as judge | `week -- check`, `week -- judge` | Text, sources, past posts, rules | `report.json` | none | Two rewrites, then the post is dropped | live |
| 5 | Build | Remotion and ffmpeg, our code | `week -- build`, in Duet's own cloud computer | `week.json`, clips | `out/*.mp4`, `batch.json` with the fingerprint | none | It stops, and nothing is shown to Leon | live |
| 6 | Go | Leon | A message in the main chat | The whole batch | `approval.json` | none | No answer means nothing goes out | live |
| 7 | Release | Our code, run by Claude Duet | `week -- release`, then a git push | The batch and his go | `posts/<edition>/<week>/`, and new rows in the past posts | Claude's GitHub access | It refuses, and says which rule | built |
| 8 | Send | GitHub Actions | `week -- send`, started by the push | The release | Buffer's web API: a file upload, then one call for each post | `BUFFER_API_KEY`, in this repo's Actions secrets | It stops, records what went, and never sends a post twice | built, never run on a real account |
| 9 | Post | Buffer | Buffer's own link to each channel | Scheduled posts | LinkedIn, X, later Instagram | Leon's sign-ins, held by Buffer | Not known until the rehearsal | waits on Leon |
| 10 | Learn | Claude Duet | Buffer's web API | Numbers and links | Past posts, and new rules | The same Buffer key, or typed in | A missing number reads as missing | not built |

**Not in the chain yet:** v2 and IONOS S3. They join at step 5 when we cut real footage: v2 keeps the versions, and a small copy step puts the files in S3, because v2 doesn't do that itself. That adds one key, in the same place as Buffer's.

## Not used, and why

| Tool | Why not now |
| --- | --- |
| Vercel, Turso, Groq, the Telegram bot | They ran the server, which is gone |
| Notion for records | Leon plans to leave it |
| HeyGen, ElevenLabs | Leon's own videos wait until the first two shapes work |
| fal.ai, Higgsfield, Meta's paid API | They cost money, and Muse is free |

## Who does what

Leon has agreed to Claude writing specs, Muse making clips, Capy's opinion library and Kenji keeping this page. The other Grokbot rows are proposed, and Grokbot hasn't been told.

| Agent | Job |
| --- | --- |
| Claude Duet | Researches and drafts the report. Runs the week: plans, writes, checks, shows Leon the batch, records his go |
| Muse | Makes the drama clips |
| Infinitary (Claude Code) | Changes the code in this repo |
| Capy (`particle-1`, free) | Small code jobs on made-up data |
| Kenji (Grokbot) | Keeps this page |
| Lex (Grokbot) | Reads anything on policy before Leon sees it |
| Camille, Nova, Devon, Iris (Grokbot) | Strategy, results, the look of templates |

**Changed from Grokbot's plan of 25 December:** Nova was to run the weekly queue. Claude Duet does, because Leon's go reaches it first, and a handover would add a step.
