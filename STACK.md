# Stack

**Keeper:** the [stack keeper](#who-does-what-today). Anyone can propose a change as a pull request to this page.

**No step belongs to one AI.** They improve so fast that next month's best one may be new to us. So every other page names the job, and only this page says who or what does it today.

**To swap one,** change its row here and add a line to [DECISIONS.md](DECISIONS.md). A tool may also have one section on how to use it, such as [what today's clip maker can do](skills/produce/drama/brief.md#what-todays-clip-maker-can-do), and one line in the private `START-HERE.md` on how to reach it. If anything else has to change, that page or code is wrong: fix it in the same pull request.

## Who does what today

**This is the only table that says who has which job.** Other pages name the job and link here. Checked 28 December 2026.

**Whose word:** a date means Leon said it that day. "Not confirmed" means it's how things run now, and he hasn't said so. "Open" means nobody has it.

| Job | Who | Whose word | Where the work lands | Who picks it up next | A swap has to be able to |
| --- | --- | --- | --- | --- | --- |
| **Approver:** yes to the report, go to each batch, about once a week | **Leon** | His own | `approval.json` in the week, and `decisions.md` | Runner | Nobody else can. Work waits for him |
| **Product manager:** sets what's next and briefs the others | Claude Duet | 14 Dec | [TODO.md](TODO.md) | Coder, or the job it names | Hear from Leon directly, and open both repos |
| **Researcher and report writer,** and keeper of the writing rules | Claude Duet | Not confirmed | `work/<edition>/research/` and `report/`. Rules go in [skills/](skills/router.md) | Leon comments, then whoever makes posts from it | Search the web, open both repos, and follow [the steps](skills/research/SKILL.md) |
| **Listener:** finds what Leon has said in calls, notes and mail | Claude Duet, through his own sign-ins | Not confirmed | `opinions/` in the private half | Researcher | Read the apps listed in `START-HERE.md`. Without it, `opinions/` holds what matters so far |
| **X reader:** [reads people on X](skills/research/x.md) | Grokbot | 27 Dec | `work/library/x/`. Nothing has come back yet | Researcher | Open X, with dates and links. Or [the way without it](skills/research/x.md#nobody-can-open-x) |
| **X writer:** writes and posts for Leon's X, by [his rules for it](skills/produce/leon/platforms/x.md) | Zane — X Growth (Grokbot) | 28 Dec | The week's folder in `work/`, as drafts. Not tried yet | Leon, for his go | Read this repo and write in his voice. The runner's commands still take X posts |
| **Infographic Reels, the thinking:** talking points, hooks, the storyboard and its check | Claude Duet, in the infographic-reels channel | Not confirmed | `storyboard.json` in `work/<edition>/pieces/w<NN>/<id>/`. Rules go in [the folder](skills/produce/infographic-reels/SKILL.md) | Infographic Reels, the build | Open both repos, run Node, and follow the folder |
| **Infographic Reels, the build:** the video, from the storyboard | Claude Code. The shared code is written, and one Reel is built | 28 Dec, as "i think" | The mp4, cover, stills and `scenes.tsx` in the same folder. Shared code comes here as a pull request | The storyboard writer, who answers [the reader's questions](skills/produce/infographic-reels/check.md#what-only-a-reader-can-answer). Then the judge | Run Node and Remotion, look at its own stills, and follow [the brief](skills/produce/infographic-reels/build.md) |
| **AI drama:** the script, the prompt, and the rules for both. Captions and the end card come after | Claude Duet, in the vidgen-pipeline channel | 28 Dec for the channel. He didn't name who works in it | [The drama folder](skills/produce/drama/SKILL.md) for the rules, and `work/<edition>/pieces/w<NN>/` for each piece | Clip maker, then the judge | Write a story people feel, brief a video AI, and open both repos |
| **Clip maker:** plans and films from [our brief](skills/produce/drama/brief.md), and sends the story in words first | Muse, on Leon's free plan. Each new round needs his yes | 25 Dec | `<post>/clips/` in that week | AI drama, which adds captions and the end card | Turn a brief into an upright film of 30 to 60 seconds with sound. If it can't plan, [a writing AI does that part](skills/produce/drama/brief.md#a-clip-maker-that-cant-plan). Or the week goes without a drama |
| **Judge:** answers the yes-or-no questions on work it didn't write | A second Claude, started fresh | Not confirmed | `judge.json` in the week | Runner | Read one printed checklist and give back JSON. An AI from another maker is better, or a person |
| **Runner:** checks the week, shows Leon the batch, records his go and releases it | Claude Duet | Not confirmed | `report.json` and `batch.json`, then [posts/](posts/) after his go | GitHub Actions, which sends to Buffer | Open both repos, run Node, and hear from Leon directly |
| **Instagram lead:** writes the brief, and loads finished Reels into Buffer as drafts, which may happen before Leon's go | Nova — Head of UGC (Grokbot) | 28 Dec | Buffer, drafts only. Nothing is scheduled or published before his go | Leon, for his go | Reach Buffer, and stop at a draft |
| **LinkedIn** | Open | | | | [Its rules](skills/produce/leon/platforms/linkedin.md) are written |
| **GroundLevel** | Open | | | | [How it's sent](SPEC.md#pieces-sent-by-hand) is written |
| **TikTok:** the same Reels, posted there too | Open. The account is in Buffer | 28 Dec for posting there | Buffer | Leon, for his go | Post through Buffer, which the week's commands now do |
| **Facebook** | Open | | | | |
| **One-pager and talks** | Open | | | | |
| **Coder:** changes the code in this repo | Infinitary, which runs Claude Code | Not confirmed by name. Leon gave technical changes to Claude Code, 14 Dec | A pull request here | Whoever merges, once the tests pass | Open a pull request and pass the tests |
| **Small jobs:** short coding tasks with a full brief, on made-up data | Capy, on its free model | 22 Dec, for one job. Not confirmed beyond it | A pull request here | The same | The same |
| **Group lead:** hands out work in the agents' group chat | Muse | Not confirmed | Pachat | The agent it names | Post in Pachat. What's said there is never Leon's go |
| **Stack keeper:** keeps this page true | Kenji (Grokbot) | 22 Dec | This page | Everyone | Open a pull request. Until Kenji takes it up, whoever changes a tool edits it |

**No job today:** Lex, Devon and Iris (Grokbot). Jobs were suggested for them on 25 December and never started.

**The limits don't change with the name.** Every agent here follows [the limits](AGENTS.md#limits-for-every-agent), so nothing goes out without Leon's go.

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
| Voice for infographic Reels | [Gemini 3.8 Flash TTS](skills/produce/infographic-reels/media/voice/gemini-tts.md), voice `Veda`, free tier | built | Leon approved a take. VITS is retired | If the free tier ends or the accent drifts |
| Find small accounts' breakout posts ([steps](skills/research/outliers.md)) | [Klint](https://tryklint.ai), a connector in Leon's Claude account | live | Reads public TikTok and Instagram data. Use only its free credits: 1,500 on the free plan, given once. It shows no balance to an agent | The credits run out: read the public pages by hand |
| Reel SFX (ticks in Node; whooshes via Earshot) | [`lib/reels/sound.ts`](lib/reels/sound.ts) + optional [Earshot](https://github.com/Leonxlnx/earshot) → `cues.json` / `sfx-cues.json` in the piece folder | built | $0, no borrowed samples; MIT code, commercial render rights. Music stays out of the `.mp4`; IG/TikTok beds in Buffer ([build brief](skills/produce/infographic-reels/build.md#sound)) | |
| Motion inside Remotion | GSAP, Lottie, Three.js | built | $0. [Which one, when, and the licences](skills/produce/infographic-reels/media/animation/toolbox.md) | A licence changes, or Connective passes three people (Remotion's Lottie package) |
| Infographic video, captions, end cards | Remotion | built | Leon chose it. `video/reel/reel.py` is [retired for new Reels](skills/produce/infographic-reels/build.md#tools). [Free while the whole company is three people or fewer](https://www.remotion.dev/docs/license/faq) | Connective passes three people. Next choice: HyperFrames |
| Keep approved videos | This repo, in `posts/` | built | Small files, and git remembers every version | The repo passes 500 MB. Then IONOS S3 |
| Versions of video being edited | git now, v2 later | none | v2 earns its place once we cut real footage over several rounds. It needs S3 first, because it doesn't bring its own | The first piece made from Leon's own footage |
| Post | Buffer, free plan | built | Three channels, ten scheduled posts on each | A fourth channel earns its price. If Buffer stops, Leon can post by hand from `posts/`, where the words and videos are |
| Carousel slides | Our own template | built | Free | |
| Time a Reel script, read a caption as the feed shows it, rank collected Reels, clean pasted text | Our own scripts in `scripts/ig-tools/`, [adapted under MIT](scripts/ig-tools/NOTICE) | built | Free, no model, and any agent with Node can run them | |
| L1 video QA on a rendered mp4/mov (ffprobe + ffmpeg filters) | `npm run qa:video` → `lib/video-qa/l1.ts` | built | Free; needs ffmpeg on PATH. When: [short-video.md](skills/produce/short-video.md#pre-publish-checklist-short-form--instagram) | |

## How the parts talk to each other

One week, end to end. No step calls a paid service. The report it draws from is made earlier: [research](skills/research/SKILL.md), [writing](skills/produce/leon/platforms/report.md), Leon's comments, his yes.

| # | Step | Job | Interface | In | Out | Key | When it fails | State |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Gather | Runner, listener | Web search, Leon's own accounts, `week -- past` | The report's chapter, the news, past posts | What this week says | Leon's sign-ins, held by the listener | It uses what it has. A missing story isn't replaced | live |
| 2 | Write | Runner | The skills in this repo | Step 1 | Text files, `week.json`, the drama's brief | none | | live |
| 3 | Film | Clip maker | One message with the brief, the story back in words, a go, then the film | The brief | `<post>/clips/*.mp4` | Whatever the clip maker needs. Today a Pachat token | The story is tested before anything is filmed. Two tries, then the week goes without the drama. It also waits for Leon's own yes | works. [The new method](skills/produce/drama/SKILL.md) hasn't made a film yet |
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
