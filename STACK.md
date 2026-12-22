# Stack

**Keeper:** Kenji. Anyone can propose a change as a pull request to this page.

The jobs stay the same for years. The tools doing them will change, so each job is one row. Code asks for the job, never the tool: every tool sits behind an adapter in `src/adapters/`, and one setting picks it. To swap a tool, add its adapter, change the setting, then change its row here and add a line to [DECISIONS.md](DECISIONS.md).

**State:** `live` is running with real accounts. `built` passes its tests on stand-ins but has never called the real service. `stub` is a name the code knows and refuses to run. `none` is not in the code.

## The app

| Job | Tool today | State | Setting | Why | Switch when |
| --- | --- | --- | --- | --- | --- |
| Hold code, rules and plans | GitHub, this repo | live | | Every agent can already read and write it | No reason in sight |
| Run the app and the timed jobs | Next.js on Vercel (Pro) | built | `CRON_SECRET` | TowkayAI runs the same way; Pro allows the job schedule | Drawing pictures or video runs past its time limit. Move that part off Vercel first |
| Keep records: calls, takes, drafts, results | Turso, one database named `connective-opinions` | none. Infinitary creates it once Leon signs in on the PC | `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` | Free, plain SQL, one database for everything. T23 | The free plan ends or a limit blocks us. The export makes leaving easy |
| Find opinions by meaning | Our own library, with a small language model run by us | built (T31), not joined up (T32) | same | No outside service sees the words | Search quality drops below its test score |
| Keep pictures, audio and video | Not settled: Vercel Blob or Google Drive | stub (`drive`) | `ASSET_PROVIDER` | See "Conflicts to settle" | |

## Getting material in

| Job | Tool today | State | Setting | Why | Switch when |
| --- | --- | --- | --- | --- | --- |
| Read Leon's calls | Granola | built | `SOURCE_PROVIDER=granola`, `GRANOLA_API_KEY` | He already records calls there, on a plan with API access until June 2027 | The plan loses API access, or he changes note taker. Notion notes are already built as the spare |
| Read news and writers Leon rates | RSS feeds | built | `RESEARCH_PROVIDER=rss`, `PRIVATE_FEEDS` | Free, and the reading list is ours: [config/feeds.json](config/feeds.json). T33 | Feeds miss stories that matter. Next choices: Perplexity's search, then Exa, Firecrawl or Apify |
| Read newsletters Leon rates | His Gmail, read by Claude Duet when researching the note | by hand | | Nate B. Jones's already arrives there, and its public feed is on the list above. Stratechery isn't set up yet. **Only Leon's take and a link are kept here, never the article:** Stratechery's terms don't allow sharing its emails or feeds | There are too many to read by hand |
| Turn voice notes into text | ElevenLabs | stub | `STT_PROVIDER=elevenlabs`, `SPEECH_TO_TEXT_API_KEY` | One account covers voice and text. T34 | It mishears Singlish or Mandarin. Next choice: Fish Audio |

## Thinking and writing

| Job | Tool today | State | Setting | Why | Switch when |
| --- | --- | --- | --- | --- | --- |
| Everyday model work: cutting quotes, sorting news | Groq | built | `LLM_PROVIDER=routed`, `CHEAP_MODEL_NAME`, `CHEAP_MODEL_API_KEY` | Cheap and fast | Quotes come back altered too often, or a free model does as well through OpenRouter |
| Drafting posts | Same as everyday, or a Claude Sonnet model when named | built | `SONNET_MODEL_NAME` | Better writing only where it shows | Drafts from the cheap model grade as well |
| Weekly judging and scripts | Claude Opus through the Anthropic API | built, not agreed | `ANTHROPIC_API_KEY`, `OPUS_MODEL_NAME` | Taste is the one place the best model pays off | See "Conflicts to settle" |
| Scoring a draft | `grade-content`, our own code | live, run locally | `GRADE_MCP_TOKEN` (optional) | Free, and gives the same score every time | It keeps missing a wrong voice. Turn on its second layer, which asks a model |
| Seeing how X would weigh a post | `score-x`, our own code on X's published weights | live, run locally | `SCORE_MCP_TOKEN` (optional) | Free, and uses X's own weights. The chances are our guesses. T40 | X changes its weights: run `npm run score:sync-weights`. Or it stops publishing them |

## Approving, posting, learning

| Job | Tool today | State | Setting | Why | Switch when |
| --- | --- | --- | --- | --- | --- |
| Leon's keep, kill and approve | Telegram, the Nova bot | built | `APPROVAL_PROVIDER=telegram`, `TELEGRAM_*` | It is on his phone | He stops using it. The approvals page does the same job |
| The same, in a browser | Our approvals page | built | `APPROVALS_SECRET` | A spare that needs no other service | |
| Post, first two weeks | Leon, by hand | none | | Learn what lands before automating. T29 | Two weeks are done |
| Post, after that | Buffer | stub | `PUBLISHER_PROVIDER=buffer`, `SCHEDULER_API_TOKEN` | One connection for every channel. T15 | Its API is closed to us, or price per channel climbs. Next choices: Zernio, Postiz run by us, or each platform direct. Substack articles are always posted by hand |
| Collect results | Typed in, then Buffer | stub | `ANALYTICS_PROVIDERS` | Follows whoever posts. T16 | Buffer leaves out a number we need. Add that platform's own. First calls with owners never come from a social tool |
| Let other agents see progress | Our read-only status API | built | `STATUS_API_KEYS` | No agent needs a login to our tools | |
| Alert when a job fails | Any chat webhook | none | `ALERT_WEBHOOK_URL` | T27 | |

## Tactics, for later

| Job | Tool today | State | Setting | Switch when |
| --- | --- | --- | --- | --- |
| Carousel slides | Our own template, drawn by a headless browser | built, run locally | `IMAGE_PROVIDER=html_chromium` (stub) | We need drawn pictures. Next choice: fal.ai |
| Stock photos | Unsplash, then Pexels | built | `IMAGE_PROVIDER=unsplash` or `pexels`, `UNSPLASH_ACCESS_KEY`, `PEXELS_API_KEY` | Unsplash gets in the way: it starts at 50 requests an hour (a photo takes two) and asks for use that is not automated. Next choice: Pexels |
| Voice | ElevenLabs | built | `VOICE_PROVIDER=elevenlabs`, `ELEVENLABS_*` | Price per character starts to matter for TK Ong. Next choices for him: Fish Audio or Cartesia |
| Leon talking on video | HeyGen, paid by use | stub | `VIDEO_PROVIDER=heygen`, `HEYGEN_*` | We make enough clips that a monthly plan is cheaper |
| TK Ong's cartoon Reels | Remotion | stub | `VIDEO_PROVIDER=remotion` | The team grows past its free licence |

## Who builds

| Agent | Best at |
| --- | --- |
| Infinitary (Claude Code) | Items that touch several files, the database, and joining parts together |
| Capy (`particle-1`, free) | Small items marked `capy-safe`, on made-up data only |
| Grokbot (Kenji, Camille) | This page, reviews, news and first drafts |
| Claude Duet | Priorities, Leon's opinions, the house note |

## Conflicts to settle

This page joins two sources: what the code on `main` does, checked on 22 December 2026, and Kenji's stack notes of the same day. Where they agree, it's one row above. Where they don't, it's here.

| Question | Kenji | Other view | Until settled |
| --- | --- | --- | --- |
| **Where do records sit?** | Notion, because it's paid for and Leon reviews there. Move to a database if it outgrows Notion | Turso. On 22 December Leon chose it for the opinions, if it stays free, and said he plans to leave Notion | Turso for all records, so there is one database. Leon can overrule |
| Where do pictures and video sit? | Google Drive. Move if a public web address becomes a problem | Vercel Blob. A scheduler needs a plain web address it can open, and Drive files don't have one by default (Claude) | Nothing needs it until T37. Kenji and Leon choose then |
| Who does the weekly judging? | Open: the Anthropic API, paid per use, or a weekly run by hand in Claude Duet or Infinitary | | T08 builds it either way and tests on a stand-in. Leon picks before it goes live |
| What backs up Telegram for approvals? | A Notion page | Our own approvals page, already built | Our own page |

**Closed since Kenji's notes.** He lists the Vercel plan, the Granola plan, ElevenLabs and a separate bot as open. The [Wave 2 brief](docs/handoff/WAVE-2-BRIEF.md) records Leon confirming all four on 21 December: Vercel Pro, Granola Business, ElevenLabs active, and a bot called Nova.

**Not checked:** every price in Kenji's notes. Look a price up on the day before paying it.
