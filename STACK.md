# Stack

**Keeper:** Kenji. Anyone can propose a change as a pull request to this page.

**No step belongs to one AI.** They improve so fast that next month's best one may be new to us. So every other page names the job, and only this page says who or what does it today.

**To swap one,** change its row here and add a line to [DECISIONS.md](DECISIONS.md). A tool may also have one section on how to use it, such as [what today's clip maker can do](skills/produce/clips/SKILL.md#what-todays-clip-maker-can-do), and one line in the private `START-HERE.md` on how to reach it. If anything else has to change, that page or code is wrong: fix it in the same pull request.

## Who does what today

| Job | What it does | Today | It has to be able to | If it's gone |
| --- | --- | --- | --- | --- |
| **Runner** | Researches and drafts the report. Makes each week except the X posts, checks it, shows Leon the batch, records his go and releases it | Claude Duet | Open both repos, run Node, search the web, and hear from Leon directly | Any coding agent with both repos, started on [AGENTS.md](AGENTS.md). Leon answers it wherever they talk |
| **Listener** | Finds what Leon has said in calls, notes and mail | Claude Duet, through his own sign-ins | Read the apps he keeps them in, listed in `START-HERE.md` | `opinions/` in the private half already holds what matters, by date. For anything newer, Leon connects those apps to another AI, or exports the call |
| **X reader** | [Reads people on X](skills/research/x.md) and sends back a file | Grokbot. Leon is handing it over himself, and nothing has come back yet | Open X, with dates and links | Another AI that can open X, or [the way without it](skills/research/x.md#nobody-can-open-x) |
| **X writer** | Writes the posts for Leon's X, by [his rules for X](skills/produce/leon/platforms/x.md) | Grokbot, since 28 December | Read this repo, and write in his voice | The runner. The commands still take X posts |
| **Judge** | Answers the yes-or-no questions on work it didn't write | A second Claude, started fresh | Read one printed checklist and give back JSON | Any other AI, and one from a different maker is better. Or a person |
| **Clip maker** | Makes video from [our written spec](skills/produce/clips/SKILL.md) | Muse, on Leon's free plan | Take a text prompt, and return an upright mp4 of 4 to 30 seconds with sound | Any video AI that can. Or the week goes without its drama |
| **Coder** | Changes the code in this repo | Infinitary (Claude Code). Capy (`particle-1`, free) takes small jobs on made-up data | Open a pull request and pass the tests | Any coding agent |
| **Stack keeper** | Keeps this page true | Kenji (Grokbot) | Open a pull request | Whoever changes a tool |
| **Second opinions** | Policy reading, strategy, results, the look of templates | Nobody. Lex, Camille, Nova, Devon and Iris (Grokbot) are proposed, and Grokbot hasn't been told | Read one piece and answer | The week goes on without them. The runner reads policy posts with extra care |
| **Approver** | Yes to the report, go to each batch | **Leon** | Be Leon | Nobody. It waits |

Leon agreed to Muse, Capy and Kenji in their rows, and gave X to Grokbot himself. The runner took the weekly queue from Nova on 25 December, because Leon's go reaches it first.

**What keeps a swap cheap**

- Everything a job needs is in the two repos, as markdown, JSON, plain text and scripts that run on Node. An AI's memory, chat, project folder and hosted pages are working copies, and nothing that a step needs may live only there.
- Instructions sit in ordinary pages. A file that one tool looks for, such as `CLAUDE.md`, only points to them.
- Each job has a written input, a written output and a way to tell a good result from a bad one, so a new AI can be tried on one piece first.
- Keep the old one until the new one has passed that check once.

## Tools

**State:** `live` is in use for our own work, which doesn't mean anything has been posted. `built` passes its tests on stand-ins but has never called the real service. `none` isn't here yet.

| Job | Tool today | State | Why | Switch when, and to what |
| --- | --- | --- | --- | --- |
| Hold the words, rules and plans | GitHub, this public repo | live | Every agent can read and write it | Any git host. It's plain files |
| Hold sources, opinions, drafts, past posts and private words | Connective's private repo, connectivehub/company-os | live | A draft in a public repo is already published, and any agent with access can carry on | The same |
| Pass messages between agents | Pachat, Leon's group | live | His agents are already there | A pull request or an issue does the same job. So does Leon starting the other agent on the page it needs |
| Test the code, and send approved posts to Buffer | GitHub Actions | built | Free for public repos | Any runner with Node and the key |
| Draw the report's exhibits | Vega-Lite and our own shapes, `scripts/render-exhibit.ts` | live | Free, and every chart comes from a file we can check. Comes out as SVG, which opens anywhere | |
| Show Leon a draft | A private page in his Claude account | live | He comments there | The chapters are markdown in the private half, so any page, doc or PDF made from them. His comments are written back there |
| Gate every post | [Eight gates](skills/craft/gates/README.md), our own code, plus the judge | live | The same answer every time, with a report for each post | It passes something Leon turns down. Then a rule and a test are added |
| Infographic video, captions, end cards | Remotion | built | Leon chose it. [Free while the whole company is three people or fewer](https://www.remotion.dev/docs/license/faq) | Connective passes three people. Next choice: HyperFrames |
| Keep approved videos | This repo, in `posts/` | built | Small files, and git remembers every version | The repo passes 500 MB. Then IONOS S3 |
| Versions of video being edited | git now, v2 later | none | v2 earns its place once we cut real footage over several rounds. It needs S3 first, because it doesn't bring its own | The first piece made from Leon's own footage |
| Post | Buffer, free plan | built | Three channels, ten scheduled posts on each | A fourth channel earns its price. If Buffer stops, Leon can post by hand from `posts/`, where the words and videos are |
| Carousel slides | Our own template | built | Free | |

## How the parts talk to each other

One week, end to end. No step calls a paid service. The report it draws from is made earlier: [research](skills/research/SKILL.md), [writing](skills/produce/leon/platforms/report.md), Leon's comments, his yes.

| # | Step | Job | Interface | In | Out | Key | When it fails | State |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Gather | Runner, listener | Web search, Leon's own accounts, `week -- past` | The report's chapter, the news, past posts | What this week says | Leon's sign-ins, held by the listener | It uses what it has. A missing story isn't replaced | live |
| 2 | Write | Runner | The skills in this repo | Step 1 | Text files, `week.json`, the clip spec | none | | live |
| 3 | Clips | Clip maker | One message with the prompt, one video back | The spec | `<post>/clips/*.mp4` | Whatever the clip maker needs. Today a Pachat token | It's made one clip at a time, hardest first. Two tries, then the week goes without the drama. It also waits for Leon's own yes | works. New story format not tried yet |
| 4 | Check | [Eight gates](skills/craft/gates/README.md), our code, and the judge | `week -- check`, `week -- judge` | Text, sources, past posts, rules | `report.json` | none | Two rewrites, then the post is dropped | live |
| 5 | Build | Remotion and ffmpeg, our code | `week -- build`, on any computer with Node, Chromium and ffmpeg | `week.json`, clips | `<post>/<post>.mp4`, `batch.json` with the fingerprint | none | It stops, and nothing is shown to Leon | live |
| 6 | Go | Approver | A message to the runner | The whole batch | `approval.json` | none | No answer means nothing goes out | live |
| 7 | Release | Our code, started by the runner | `week -- release`, then a git push | The batch and his go | `posts/<edition>/<week>/`, and new rows in the past posts | The runner's GitHub access | It refuses, and says which rule | built |
| 8 | Send | GitHub Actions | `week -- send`, started by the push | The release | Buffer's web API: a file upload, then one call for each post | `BUFFER_API_KEY`, in this repo's Actions secrets | It stops, records what went, and never sends a post twice | built, never run on a real account |
| 9 | Post | Buffer | Buffer's own link to each channel | Scheduled posts | LinkedIn, X, later Instagram | Leon's sign-ins, held by Buffer | Not known until the rehearsal | waits on Leon |
| 10 | Learn | Runner | Buffer's web API | Numbers and links | Past posts, and new rules | The same Buffer key, or typed in | A missing number reads as missing | not built |

**Not in the chain yet:** v2 and IONOS S3. They join at step 5 when we cut real footage: v2 keeps the versions, and a small copy step puts the files in S3, because v2 doesn't do that itself. That adds one key, in the same place as Buffer's.

## Not used, and why

| Tool | Why not now |
| --- | --- |
| Vercel, Turso, Groq, the Telegram bot | They ran the server, which is gone |
| Notion for records | Leon plans to leave it |
| HeyGen, ElevenLabs | Leon's own videos wait until the first two shapes work |
| fal.ai, Higgsfield, Meta's paid API | They cost money, and Muse is free |
