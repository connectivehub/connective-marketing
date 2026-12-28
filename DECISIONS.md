# Decisions

Newest first. Lines are never deleted. When a choice changes, add a new line and write what replaced the old one in its last column, so nobody reopens it by accident.

**Who:** `Leon` means he said it. `Proposed` means an agent chose it so work could go on, and Leon can overrule it.

| Date | Choice | Why | Who | Replaced by |
| --- | --- | --- | --- | --- |
| 28 Dec 2026 | A hook says a situation an owner knows, then asks one plain question. No riddles. See [the pattern](skills/produce/infographic-reels/hooks.md#start-here-say-what-an-owner-would-say) | Earlier hooks didn't "make common sense" | Leon approved the five examples. The rule is Claude's wording | |
| 28 Dec 2026 | A hook needn't be short. It has to make the viewer curious at once. The check now allows 18 words | Leon doesn't think it "necessarily needs to be short like 10 words" | Leon. The number 18 is Claude's | |
| 28 Dec 2026 | Each infographic Reel starts with its hook. Leon picks from a batch before anything else is written | "lets start each reel w the hook first" | Leon | |
| 28 Dec 2026 | An infographic Reel is written on one spine: one person, one thing that goes wrong, one fix, with each line joined by "but" or "so". A list of tips isn't a Reel. See [the shape](skills/produce/infographic-reels/SKILL.md#the-shape-of-one-reel) | A Reel with no structure to its content doesn't hold anyone | Leon asked for the structure. The spine is Claude's | |
| 28 Dec 2026 | The VITS voice is retired. Nothing is voiced with it, and `reel voice` uses Gemini | "nobody should be using the old voice anymore" | Leon | |
| 28 Dec 2026 | The voice for infographic Reels is Gemini 3.8 Flash TTS, voice Veda. VITS is kept as a backup | He heard the take and said it works | Leon | |
| 28 Dec 2026 | The media pages are infographic Reel tools, and live in [that folder](skills/produce/infographic-reels/media/README.md). AI dramas don't use them | Leon said they're infographic infrastructure, and asked whether to file them by type of content | Leon for the scope. Claude for the layout | |
| 28 Dec 2026 | How to control the voice, audio, animation and export tools lives in [skills/media](skills/produce/infographic-reels/media/README.md), apart from the writing rules | Leon asked for a folder on tactical control of each tool | Leon for the folder. The settings are from his notes on one test video | The folder moved, 28 Dec |
| 28 Dec 2026 | The test video's voice is VITS female-singlish, in place of Kokoro | He asked for that voice. See [the voice page](skills/produce/infographic-reels/media/voice/vits-backup/README.md) | Leon | Gemini TTS, 28 Dec |
| 28 Dec 2026 | Infographic Reels have a rules folder: report, talking point, rival hooks, storyboard, check. The check runs on the storyboard before anything is built, and turns down all five of the first Reels | "we need new rules folder for infographic reels". See [the folder](skills/produce/infographic-reels/SKILL.md) | Leon for the folder and the aim. The rules are Claude's, from research, and are guesses until our own numbers back them | |
| 28 Dec 2026 | An infographic Reel holds its answer back until at least 40% of the way in, carries a voice or made sound, and ends on its first picture changed. The proper term comes after the hook and before its explanation | The first five gave the finding at second 0, were silent and ended on a logo card. See [the check](skills/produce/infographic-reels/check.md) | Claude | |
| 28 Dec 2026 | The first build from the brief is a real talking point from the report, and takes the place of the made-up meeting test | Leon asked for a Reel, so the test might as well be one he can use. See [the build brief](skills/produce/infographic-reels/build.md) | Claude | |
| 28 Dec 2026 | Remotion builds the infographic Reels. `video/reel/reel.py` is retired for new ones, and goes once the first new Reel is approved | It has no voice and no timeline, and its shared parts are the page layout that was turned down. See [the build brief](skills/produce/infographic-reels/build.md) | Leon for Remotion, Claude for the rest | |
| 28 Dec 2026 | The page of script rules for infographic videos is gone. What still held moved into the folder. "End on one question to ask before they buy" was dropped | It clashed with Leon's rule on sales-y questions | Claude | |
| 28 Dec 2026 | Worked examples in the public folder use a made-up subject. The ones from the report stay in the private half | The report isn't published, and a draft here is already published | Claude | |
| 28 Dec 2026 | A drama starts from a brief about one person's life. The clip maker sends the story in words, a stranger tests it, and only then is it filmed. No seconds, camera terms or gestures in the brief | The film that Leon judged better came from an open brief, and [Meta's guide](skills/produce/drama/brief.md#what-todays-clip-maker-can-do) says heavy rewriting makes results worse. See [the method](skills/produce/drama/SKILL.md) | Leon for the open brief. The method is Claude's | |
| 28 Dec 2026 | A drama runs 30 to 60 seconds in five to nine scenes, may cover several days, and gives the help one short, late scene. "One place, one stretch of time" and a new beat every two seconds are dropped | That is how the better film is built. See [the story rules](skills/produce/drama/script.md) | Proposed, and a guess until a second film works | |
| 28 Dec 2026 | A film reaches Leon only after somebody who hasn't read the story tells it back, and it's as good as our best one | He saw two films whose story only we could follow. See [the review](skills/produce/drama/brief.md#judge-the-film) | Claude | |
| 28 Dec 2026 | The second drama script is turned down. The shot-by-shot spec is under review, and a channel of its own, vidgen-pipeline, works on AI video only | An open brief about somebody's life came out better than our shot list. See [the drama folder](skills/produce/drama/SKILL.md) | Leon | The new method, the same day |
| 28 Dec 2026 | An infographic Reel takes a talking point from the report and is then written to hook, from research into what works on Instagram. The first five, which put the report's charts in motion, are turned down. AI drama has scripts and rules of its own | They only repurposed the report | Leon | |
| 28 Dec 2026 | Infographic Reels and AI dramas are two lines of work, each with its own rules folder | A drama needs scriptwriting rules of its own. See [the drama folder](skills/produce/drama/SKILL.md) | Leon | |
| 28 Dec 2026 | Claude Code builds the infographic Reels. Claude Duet does the research, hooks and brief | See [the table](STACK.md#who-does-what-today) | Leon for the build, as "i think". The rest is Claude's | |
| 28 Dec 2026 | Reels go to TikTok as well as Instagram | No TikTok account is in Buffer yet | Leon | |
| 28 Dec 2026 | The clip skill moved into the drama folder, `skills/produce/drama` | Only dramas and talking clips use it | Claude | |
| 28 Dec 2026 | Instagram Reels may be loaded into Buffer as drafts before Leon's go. Scheduling or publishing anything still waits for it | He can see each one where it will be posted from, and a draft never posts itself | Proposed. Claude Duet's call on a small step, and Leon hasn't said it | |
| 28 Dec 2026 | One table says who has each job, where the work lands and who picks it up next. It marks what Leon has said and what is only how things run now | "we're starting to identify specialization". See [the table](STACK.md#who-does-what-today) | Leon for the aim, Claude for the shape | |
| 28 Dec 2026 | Grokbot writes X from now on. Claude Duet works on the Reels, infographics and clips. The trial week is closed with nothing posted | See [the X writer's row](STACK.md#who-does-what-today) | Leon | The Reels are split in two, 28 Dec |
| 28 Dec 2026 | "It's not this, it's that" is never written, in any wording or place, the blog included | "NEVER write like this". See [the rule](skills/produce/leon/language.md#dont) | Leon | |
| 28 Dec 2026 | No closing question about the reader's own firm, and a kind of problem gets its proper name before it's explained | A post should never read as a pitch | Leon, worded as rules by Claude | |
| 28 Dec 2026 | A Reel can also be drawn by `video/reel/reel.py`, which needs only Python, Pillow and ffmpeg. Remotion stays the first choice, and still does dramas and cut footage | The first batch was made on a computer with no Remotion and no browser. A piece says which one it used, and `week -- build` runs the right one | Claude | Retired for new Reels, 28 Dec |
| 28 Dec 2026 | A Reel opens on its finished picture, names the problem by its proper term, then explains it | An empty chart that fills up is an explanation. See [the shape](skills/produce/short-video.md) | Leon for the term, Claude for the rest | |
| 28 Dec 2026 | A built infographic Reel is voiced with VITS female-singlish, with its effects under the voice | It is the voice Leon picked for the test video. It states no licence, so confirm that before commercial use | Claude. Leon picked the voice for the test video, not for Reels || Gemini TTS, 28 Dec |
| 27 Dec 2026 | The work itself has one folder, `work/` in the private half, apart from the instructions. It's filed by edition and stage, with topics and status in each file's header and an index built from them | A folder should use facts that never change, so nothing has to move and no link breaks. See [where the work goes](AGENTS.md#where-the-work-goes) | Leon for the aim, Claude for the shape | |
| 27 Dec 2026 | Each post has a folder of its own inside its week | Its words, raw clips and finished video stay together | Leon for the aim, Claude for the shape | |
| 27 Dec 2026 | Articles, the one-pager and talks are checked and approved by hand, in the same message as the batch. His go covers one only if he names it | The commands only know LinkedIn, X and Instagram. See [the steps](SPEC.md#pieces-sent-by-hand) | Claude | |
| 27 Dec 2026 | Week 1 is made on his yes, and goes out from the day the report is published | The posts send people to the report | Claude | |
| 27 Dec 2026 | The flow: a report each quarter, GroundLevel every two weeks, two or three videos a week and daily later, X posts and clips several times a day, each with research of its own | The report says what we think. Each format needs to know what works there. See [the paths](ARCHITECTURE.md#the-paths) | Leon | |
| 27 Dec 2026 | Four more paths: a one-pager to forward, LinkedIn as its own path, talks made from chapters, and results and owners' questions feeding the next report | Referrers need something to pass on, and the line should run both ways | Suggested by Claude, agreed by Leon | |
| 27 Dec 2026 | No step depends on one AI. Pages name the job, and one table says who does it today and who could instead | The best AI for a step may change within weeks. See [the table](STACK.md#who-does-what-today) | Leon for the aim, Claude for the shape | |
| 27 Dec 2026 | Reading X is a job that any AI can take, with a list of people that grows | Some AIs open X far better than others. See [the job](skills/research/x.md) | Leon for the aim, Claude for the shape | |
| 27 Dec 2026 | The clip skill is named for the job, `skills/produce/clips`, and Muse is one section of it | So another video AI can take over | Claude | Moved into the drama folder, 28 Dec |
| 27 Dec 2026 | Every round of work ends by pushing all of it to the repos: what was made, what was decided and why, the steps and the design | Any AI should be able to carry on with no memory of what came before. See [the steps](AGENTS.md#end-every-round-by-pushing) | Leon | |
| 27 Dec 2026 | The private repo is the master for private work. Claude Duet's own folder is only where it works during a round | One list that every agent can open | Claude, told to Leon | |
| 27 Dec 2026 | Research has one set of steps, templates and checks, in [skills/research](skills/research/SKILL.md) | So any AI can run it | Leon for the aim, Claude for the shape | |
| 27 Dec 2026 | The report is our own synthesis: read widely, take a view, write it in our own words and examples. Figures, findings and quotes link to their source | It's the firm's view, not a round-up | Leon for the aim, Claude for the limits | |
| 27 Dec 2026 | Claude drafts and Leon comments. He doesn't approve lists of takes | His comments on drafts have fixed the most | Claude, told to Leon | |
| 27 Dec 2026 | Charts show what matters, not all the data. Each one makes its own point | "show the important, not just display the data" | Leon | |
| 27 Dec 2026 | The report opens with "Before you read" and goes straight to the chapters. No one-page summary, no guide to reading it | "this aint a TLDR" | Leon | |
| 27 Dec 2026 | No section on where we could be wrong. The best case against us gets a fair paragraph inside the chapter | Too many of them made it hard to trust | Leon for the rule, Claude for the paragraph | |
| 27 Dec 2026 | Tools are sorted by the job, with what to move from and to. Verdicts are Buy now, Pilot only, Replace and Skip | One maker sells many things | Leon, names by Claude | |
| 27 Dec 2026 | The fine print is formal, at the very back, and a lawyer reads it first | | Leon | |
| 26 Dec 2026 | Exhibits are drawn from a file with a chart library, in the style of a consulting firm or a bank | See [charts](skills/craft/charts/SKILL.md) | Leon | |
| 26 Dec 2026 | The report uses the vocabulary of Leon's blog, in prose that follows one firm step by step | See [the report's rules](skills/produce/leon/platforms/report.md) | Leon | |
| 26 Dec 2026 | No niche tool by itself in the report | "too specific a tool" | Leon | |
| 25 Dec 2026 | The report speaks as Connective's official view. No disclaimer, and one short "About this report" at the back | "representing our firm's view". See [the rules](skills/produce/leon/platforms/report.md) | Leon for the aim, Claude for the shape | |
| 25 Dec 2026 | Every chapter needs more research: studies read in full, Singapore first, the best case against us, and something we counted ourselves | "more research is needed per report" | Leon for the aim, Claude for the four parts | |
| 25 Dec 2026 | A chapter can't end on something a LinkedIn reader has seen before | "too stereotypical" | Leon | |
| 25 Dec 2026 | A video has to make story sense. The story is tested with the sound off before any prompt is written | The first three clips told no story. See [the drama folder](skills/produce/drama/SKILL.md) | Leon for the aim, Claude for the test | The story is tested on its scenes and its words, 28 Dec |
| 25 Dec 2026 | Budget for Muse: 30 seconds of video uses about 15% of the free week. The hardest clip is made first, and each new round waits for Leon's yes | He measured it on three clips of 10 seconds | Leon for the figure, Claude for the order | |
| 25 Dec 2026 | One person talking to the camera is a second mode of the Muse skill, not a new skill | Same tool, same checks. Not tried on Muse yet | Claude, asked by Leon | |
| 25 Dec 2026 | A sharp line by itself isn't a post. It needs a reason, an example or a turn, or it goes inside a longer piece | Good but "half baked" | Leon for the verdict, Claude for the test | |
| 25 Dec 2026 | A client's story or figures appear only with that client's written permission | Their work is theirs | Claude, told to Leon | |
| 25 Dec 2026 | Every line passes the reader test before it goes in this repo or anywhere public, and each one carries a heat level | Marketing needs an edge, and the edge has to be safe for the company. See [the test](skills/judge/SKILL.md#the-reader-test) | Leon for the aim, Claude for the test | |
| 25 Dec 2026 | Leon has two touches: yes to the report each quarter, "go" to one batch each week | Every step of his that isn't a decision slows the week | Leon for the aim, Claude for the shape | |
| 25 Dec 2026 | His go on a batch approves every post in it, and an agent schedules exactly those | It keeps his rule that he approves each public post, with one word | Claude, told to Leon | |
| 25 Dec 2026 | A page with a character or a scripted story says "By Connective Labs", and never claims that it's real | Readers see who makes it | Leon | |
| 25 Dec 2026 | The server half is removed: jobs, bot, database, approvals page, connectors | It never ran on a real account, and the new line doesn't need it. The [last version with it](https://github.com/connectivehub/connective-marketing/tree/7fee726f39b5e4cebaf6100aa218d927f4f8089f) stays in history | Leon | |
| 25 Dec 2026 | Claude writes full specs and Muse makes the clips, asked on Pachat | Clear instructions make better clips. Muse says it can post the clip back itself | Leon | A brief about a life, 28 Dec |
| 25 Dec 2026 | Buffer channels: Leon's LinkedIn, Leon's X, then SG SME Stories on Instagram | His readers are on the first two. The third waits for a drama he likes | Proposed | |
| 25 Dec 2026 | v2 and S3 wait until we edit real footage | Each clip is made once and is small, so git keeps the versions, and it's two fewer things to set up | Proposed | |
| 25 Dec 2026 | Drafts stay in a private folder. Only posts Leon approved reach this repo | A draft in a public repo is published before he says yes | Leon for the limit, Claude for the shape | Still so. The folder's master copy is now the private repo, 27 Dec |
| 25 Dec 2026 | Every post passes a checklist of eight gates, like code before it's merged. What Leon turns down becomes a rule with a test | A note is easy to forget, and a test isn't | Leon | |
| 25 Dec 2026 | One file records every past post, and each new one is checked against it | So nothing repeats. A database service isn't needed for a few hundred rows | Leon for the idea, Claude for the shape | |
| 25 Dec 2026 | This repo stays public | GitHub Actions is free for public repos | Leon | |
| 25 Dec 2026 | Infographic videos use Remotion | Free while the whole company is three people or fewer | Leon | |
| 25 Dec 2026 | v2 keeps the versions of each video, with our own copy to S3 | v2 doesn't store to S3 by itself | Leon | v2 waits, same day |
| 25 Dec 2026 | Nothing starts on a timer. Leon's yes to the report, then his weekly note, start the work | He asked for events, not schedules | Leon for the rule, Claude for the triggers | His go starts the next week. No note, same day |
| 25 Dec 2026 | Leon's voice rules come from his own picks between unnamed snippets, one core page and one file for each place | He liked the method and asked for more. See [the skill](skills/produce/leon/SKILL.md) | Leon | |
| 22 Dec 2026 | The X scorer follows X's published weights on links: adding one does not cost points | X weighs opening a link and publishes no penalty for carrying one | Proposed | |
| 22 Dec 2026 | This repo is the one home. Docs, Notion and chats point to it | Copies drift apart | Leon | |
| 22 Dec 2026 | Kenji keeps the stack page | One owner per page | Leon, agreeing to Claude's suggestion | |
| 22 Dec 2026 | From writers Leon rates, keep only his take and a link | Their words are theirs, and Stratechery's terms don't allow sharing its emails or feeds | Proposed  | Our own synthesis, 27 Dec. Still true: nobody's words are copied, and paid writing stays out |
| 22 Dec 2026 | All records sit in the same Turso database as the opinions, not in Notion | One database to run, back up and leave. | Proposed | No database, 25 Dec |
| 22 Dec 2026 | No Notion databases for this system | Leon plans to leave Notion | Proposed | |
| 22 Dec 2026 | The opinion database is on Turso, as long as it stays free | Search by meaning is built in. The free plan was checked that day; going over a limit blocks, it doesn't bill | Leon | A local file until it is needed, 25 Dec |
| 22 Dec 2026 | Capy builds the opinion library on made-up data only | Made-up data proves the same thing | Leon, agreeing to Claude's suggestion | |
| 22 Dec 2026 | Everything flows from one quarterly house note | Research, then the note, then pillars, then channels | Leon | |
| 22 Dec 2026 | Personas, AI video, SEO, ads and extra accounts are tactics at the edges | They can be swapped without touching what Connective thinks | Leon | |
| 22 Dec 2026 | Tactics in this order: SEO and GEO, then personas and video, then ads | Cheapest and closest to the note first | Proposed | |
| 22 Dec 2026 | Two weeks of posts by hand before a scheduler | Learn what lands first | Proposed | His go, then Buffer, 25 Dec |
| 22 Dec 2026 | Quarterly note, monthly GroundLevel, weekly posts | "I guess so" | Leon, loosely | The flow of 27 Dec |
| 22 Dec 2026 | Four pillars: market, organisation, upkeep, shop | Drawn from his opinions | Proposed | |
| 22 Dec 2026 | A separate voice for each place, with Leon's long-form writing as the model for the house note | Leon writes differently in each. See [language.md](skills/produce/leon/language.md) | Leon | |
| 22 Dec 2026 | The marketing goal is more first calls with owners who already trust us | See [positioning.md](positioning.md) | Leon | |
| 21 Dec 2026 | Pull requests merge without asking once checks pass | "merge ofc always" | Leon | |
| 21 Dec 2026 | Vercel Pro, Granola Business, ElevenLabs active, a separate Telegram bot called Nova | Recorded in the [Wave 2 brief](docs/handoff/WAVE-2-BRIEF.md) as confirmed by Leon | Leon, through Camille | No server and no bot, 25 Dec |
| 21 Dec 2026 | Every tool sits behind an adapter, picked by a setting | So tools can change without rewriting jobs | Kenji | Fewer tools, so no adapters, 25 Dec |
| 21 Dec 2026 | The anonymous persona is TK Ong | | Leon | The page says who makes it, 25 Dec |
| 21 Dec 2026 | The persona is called Uncle Raymond | | Leon | TK Ong, same day |
| 21 Dec 2026 | Notion holds takes, drafts, approvals and stats | Paid for, and Leon reviews there | Claude and Kenji | Turso, 22 Dec |
| 21 Dec 2026 | News comes from Perplexity | An older project used it | Claude | RSS feeds, free, Kenji's default |
| 21 Dec 2026 | GroundLevel becomes a weekly round-up | First plan | Claude | A monthly issue, 22 Dec |
| 21 Dec 2026 | Opus judges once a week. Cheap models do the repeated work | Pay for taste only | Claude | Claude writes the whole week, 25 Dec |
| 21 Dec 2026 | Leon's voice is cloned for his own pages only, from recordings of him alone | | Leon | |
