# Stack

**Keeper:** Kenji. Anyone can propose a change as a pull request to this page.

The jobs stay the same. The tools doing them will change, so each job is one row. To swap a tool, change its row here and add a line to [DECISIONS.md](DECISIONS.md).

**State:** `live` is in use. `built` passes its tests on stand-ins but has never called the real service. `none` isn't here yet.

| Job | Tool today | State | Why | Switch when |
| --- | --- | --- | --- | --- |
| Hold the words, rules and plans | GitHub, this public repo | live | Every agent can read and write it | No reason in sight |
| Test the code, and send approved posts to Buffer | GitHub Actions | built | Free for public repos | |
| Hold drafts, past posts and private words | Claude Duet's project folder | live | A draft in a public repo is already published | It outgrows files |
| Plan, write, check and build each week | Claude Duet | live | It hears Leon's go, and the private folder is there | It costs more than Leon wants to spend |
| Score a draft | `grade-content` and `score-x`, our own code | live | Free, and the same answer every time | They keep missing a wrong voice |
| Infographic video, captions, end cards | Remotion | built | Leon chose it. [Free while the whole company is three people or fewer](https://www.remotion.dev/docs/license/faq) | Connective passes three people. Next choice: HyperFrames |
| Drama clips | Muse, asked on Pachat | none | It makes the clip from a written spec and posts it back, inside the free allowance | The allowance is too small, or Meta charges |
| Keep approved videos | This repo, in `posts/` | built | Small files, and git remembers every version | The repo passes 500 MB. Then IONOS S3 |
| Versions of video being edited | git now, v2 later | none | v2 earns its place once we cut real footage over several rounds. It needs S3 first, because it doesn't bring its own | The first piece made from Leon's own footage |
| Post | Buffer, free plan | built | Three channels, ten scheduled posts on each | A fourth channel earns its price |
| Approve | Leon, in the main chat | live | He's already there. One message, one word | |
| Carousel slides | Our own template | built | Free | |

## Not used, and why

| Tool | Why not now |
| --- | --- |
| Vercel, Turso, Groq, the Telegram bot | They ran the server, which is gone |
| Notion for records | Leon plans to leave it |
| HeyGen, ElevenLabs | Leon's own videos wait until the first two shapes work |
| fal.ai, Higgsfield, Meta's paid API | They cost money, and Muse is free |

## Who does what

| Agent | Job |
| --- | --- |
| Claude Duet | Runs the week: plans, writes, checks, shows Leon the batch, records his go |
| Muse | Makes the drama clips |
| Infinitary (Claude Code) | Changes the code in this repo |
| Capy (`particle-1`, free) | Small code jobs on made-up data |
| Kenji (Grokbot) | Keeps this page |
| Lex (Grokbot) | Reads anything on policy before Leon sees it |
| Camille, Nova, Devon, Iris (Grokbot) | Strategy, results, the look of templates |

**Changed from Grokbot's plan of 25 December:** Nova was to run the weekly queue. Claude Duet does, because Leon's go reaches it first, and a handover would add a step.
