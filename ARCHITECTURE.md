# Connective Labs Marketing Architecture

**v0.3, 27 December 2026.**

One approved report a quarter feeds everything else: an article every two weeks, videos, posts, clips and talks. Leon says yes to the report, then "go" to one batch a week. Agents and GitHub Actions do everything else. What's built is in [ROADMAP.md](ROADMAP.md), the tools are in [STACK.md](STACK.md), and the files and commands are in [SPEC.md](SPEC.md).

**This repo is public.** It holds the rules, the tools and the posts Leon has approved. Sources, opinions, drafts, scripts and reasons stay in [the private half](AGENTS.md#two-repos).

## 1. The line

```mermaid
flowchart LR
  subgraph private [Private folder]
    sources[Sources, and Leon's opinions] --> note
    note{{Report, each quarter}} --> batch[Next week's batch]
    past[Past posts] --> batch
    batch --> check[Checks and videos] --> go{{Leon: go}}
  end
  subgraph public [This repo]
    posts[Approved posts]
  end
  go --> posts --> buffer[Scheduled in Buffer]
  go -. starts the next week .-> batch
  classDef leon fill:#ff6b35,stroke:#ff6b35,color:#0b1626
  class note,go leon
```

**The goal** is in [positioning.md](positioning.md).

### The paths

Leon agreed this flow and its pace on 27 December 2026.

| Path | How often | For | Made from | Its own research |
| --- | --- | --- | --- | --- |
| **The report** | Each quarter | People who study AI properly | Sources, and Leon's opinions | [The eight steps](skills/research/SKILL.md) |
| **One-pager to forward** | With each report | An owner, sent by an advisor or an association on WhatsApp | The report | [One page for each format](skills/research/formats.md) |
| **GroundLevel** | Every two weeks | Traditional owners | A chapter, told through one local business | A business to follow, and its public sources |
| **Infographic Reels** | Two or three videos a week, dramas included. Daily once those work | Owners | Talking points from the report, rebuilt around a hook. A chapter turned straight into a Reel doesn't work | [Its own folder](skills/produce/infographic-reels/SKILL.md), from research into what does well on Instagram and TikTok |
| **AI drama** | Inside the same count | Owners | A short story | [Its own folder](skills/produce/drama/SKILL.md), with what isn't known yet |
| **X posts and clips** | Several a day | People who follow AI closely | Chapters, news, talks | First lines, and what gets replies |
| **LinkedIn** | Every week, as posts of its own and never trimmed X posts | Referrers: advisors, associations, peers | The chapter's argument | What those readers share |
| **Talks** | When one is booked | Rooms of owners | One chapter becomes one talk. The recording gives real clips | Which lines the room reacted to |
| **The way back** | Each week, and before each report | Us | Results, and what owners ask us | [skills/learn](skills/learn/SKILL.md) |

Research comes in at each path, because knowing what we think doesn't tell us how to open a video. The report needs none of the format research. For videos, that means [finding small accounts' breakout posts](skills/research/outliers.md) and [testing one hook against another](skills/produce/infographic-reels/testing.md).

**What this still needs,** before it can run at full pace:

- **X several times a day is more than Buffer's free plan holds.** It takes ten scheduled posts on each channel, and `release` and `send` work on a whole week. Until [**refill**](TODO.md#agents) is built, X gets ten a week at most.
- **A drama every day would use the whole free allowance** of today's clip maker: 30 seconds is about 15% of a week. Infographic videos cost nothing, so they fill the other days.
- **GroundLevel and the one-pager aren't sent by Buffer.** They're checked and shown to him [by hand](SPEC.md#pieces-sent-by-hand), in the same message as the batch, and then somebody signed in to Substack posts the article. Who that is hasn't been settled.

**Before the report** comes research: many sources and Leon's own opinions, worked into one view for each chapter. The steps, templates and checks are in [skills/research/SKILL.md](skills/research/SKILL.md). The chapter is then written to [the report's rules](skills/produce/leon/platforms/report.md), Leon comments on the draft, and the whole edition waits for his yes.

## 2. What Leon does

| How often | What | Steps |
| --- | --- | --- |
| Each quarter | Says yes to the report | 1 |
| Each week | Answers one message: "go", or "go, drop 3" | **1** |
| Once | [One sitting](TODO.md#only-leon) to connect Buffer | 2 |

Only five things ever reach him outside that: money, a change to positioning, a sensitive post, a new round of clips while the free allowance is small, and an answer that only he has. Everything else, agents decide and write down.

**His go is the approval for every post in that batch, and for nothing else.** A fingerprint of the exact words and videos is taken when the batch is shown. If one letter changes after that, it can't be released.

## 3. What starts each step

No clock. Each step starts because the one before it finished.

| This happens | It starts |
| --- | --- |
| A quarter ends, or Leon names a topic | The runner researches and drafts the next edition, and Leon comments |
| Leon says yes to the report | The runner [plans the 13 weeks](SPEC.md#the-quarters-plan) and makes week 1. It goes out from the day the report is published |
| A week passes its checks | The runner shows him the whole week in one message |
| Leon says go | The runner releases those posts to this repo, then makes the next week |
| A release reaches `main` | GitHub Actions schedules it in Buffer |

If he doesn't answer, nothing is posted and nothing nags. The posts go out in the next empty week, so answering late loses nothing.

## 4. A week

**Runner**, **clip maker** and **judge** are jobs, not names. [STACK.md](STACK.md#who-does-what-today) says who does each one today.

| # | Step | Who |
| --- | --- | --- |
| 1 | Read what was said in the last 90 days, the examples already used, and what Leon turned down | Runner |
| 2 | Take the next chapter, or a news slot when something that week changes what we think. Of the 13 weeks, those without a chapter are news slots: three when there are ten chapters | Runner |
| 3 | Open every source again. A source that won't open means the fact goes | Runner |
| 4 | Write the posts in [his voice](skills/produce/leon/SKILL.md), and [the brief](skills/produce/drama/brief.md) for the drama | Runner |
| 5 | Send the drama's story in words, then film it | Clip maker |
| 6 | Pass [eight gates](skills/craft/gates/README.md), build the videos, freeze the batch, then watch and read all of it | Runner |
| 7 | **Go** | **Leon** |
| 8 | Release what he approved, and add it to the past posts | Runner |
| 9 | Schedule it | GitHub Actions |

**What's in it**

| Piece | Goes to |
| --- | --- |
| The chapter's argument, written for LinkedIn | Leon LinkedIn |
| Two or three videos. One or two are infographic Reels of 20 to 45 seconds, each from [one talking point](skills/produce/infographic-reels/SKILL.md) in the chapter. One can be a drama of 30 to 60 seconds | Infographics: Reels on the Connective Labs Instagram, and the same Reels on TikTok. Two of them can be one video with [two openings, on TikTok](skills/produce/infographic-reels/testing.md). Drama: SG SME Stories on Instagram, once that account exists |
| Short takes and clips, up to ten for now. One of the week's posts may be [hot](skills/craft/edge/SKILL.md), and it's marked. The [X writer](STACK.md#who-does-what-today) makes these | Leon X |
| Every second week, a GroundLevel article. With week 1, the one-pager | Substack, and a file to forward. [Both by hand](SPEC.md#pieces-sent-by-hand) |

A thin week is fine. A post that says nothing new is dropped, whatever the pace says.

How each step talks to the next is in [STACK.md](STACK.md#how-the-parts-talk-to-each-other).

The drama never holds up the rest. If a clip is late, or wrong after two tries, the batch goes without it.

### Never twice

One private file has a row for every post: what it said, the example it leaned on, how it did, and whether Leon turned it down.

- The same point rests for 90 days on the same channel, unless it has a new example.
- An example is used once.
- A line he turned down never comes back.

## 5. Rules that never bend

- Nothing is scheduled without Leon's go on that exact batch. No setting skips it.
- Every post passes all [eight gates](skills/craft/gates/README.md), and there is a report to show it.
- Every line passes [the reader test](skills/judge/SKILL.md#the-reader-test) before it goes anywhere public, and merging here counts.
- What goes out in Leon's name is a view he has voiced, or one he has seen marked as new. No client or person is named or traceable.
- **A scripted story never claims that it happened,** that a character is a real person, or that one is a client. The page says who makes it: "By Connective Labs". If someone sincerely asks, tell them the truth.
- Realistic AI video or voice carries the platform's AI label.
- Replies on X are drafted, and Leon sends them himself.
- Leon's voice clone is for his own pages only, from recordings of him alone.

## 6. Core and edges

**The core is strategy:** [positioning](positioning.md), the report, the pillars. **The edges are tactics:** personas, AI video, SEO and GEO, ads, extra accounts. Any tactic can be swapped without touching the core.

**Identities:**

| Identity | Accounts | Format | Audience | Voice |
| --- | --- | --- | --- | --- |
| Leon | LinkedIn, X (Premium) | Written opinion posts, replies he sends himself | Referrers, peers | His own words |
| SG SME Stories (by Connective Labs) | Instagram | One short scripted drama a week | Owners | No narrator. [How it's written](skills/produce/drama/SKILL.md) |
| Connective Labs | Instagram, TikTok, Facebook, YouTube Shorts | Infographic Reels, talking-head clips, talk footage | Owners | Leon’s voice clone (labelled) |
| TK Ong (Kopi and Cashflow, working name) | Instagram, Threads, Facebook, X | Carousels, short Reels, text tips | Owners | Realistic AI video, a drawn towkay on carousels so far, designed voice; Chinese posts signed 王叔 |

The Connective Labs Instagram, TikTok and YouTube are in Buffer so far. Leon's LinkedIn and X go first, then SG SME Stories on Instagram. The others wait until those have shown what works.

### Pillars

Draft wording. An anchor is the one big piece kept up to date behind a pillar.

| Pillar | Belief | Anchor | Leads |
| --- | --- | --- | --- |
| What to buy, what to skip (`market`) | Most AI on sale isn't sized for a small business. Right-size it first. | The Connective Take, a new edition each quarter | Leon |
| Busier is not faster (`organisation`) | One person quick with AI doesn't make the whole company quick. | Leon's talk | Leon |
| The real cost is upkeep (`upkeep`) | Building is cheap now. Ask who picks up the phone. | The month-six checklist, now a sample carousel in [demo-week.md](demo/demo-week.md) | Connective Labs |
| Running the shop (`shop`) | Cash, staff, customers and handing over matter before any tool. | TK Ong's lessons, from [his bible](skills/produce/tk-ong/bible.md) | TK Ong |

TK Ong's staff, cashflow, rent and suppliers, customers and succession topics (about 85%) sit under `shop`. Tools and systems (about 15%) sit under `upkeep` or `market`, told as a shop story, with AI in at most 1 post in 5.

### Takes and positions

- **Takes** are his exact words, each with a date and a source.
- **Positions** are what Connective thinks now: one view, public sources with dates, a prediction, and a date to check it again.

**Outside writers** can start a thought. We read several, work out our own view, and write it in our own words. Nobody's sentences, structure or coined names are carried over, and every figure and quote links to its source. [The research steps](skills/research/SKILL.md) have the rest.

### The house note

Its layout has [its own page](docs/house-note/FORMAT.md). Public sources and Leon's opinion only: no client, project or person. Each prediction gets a date to check it.

## 7. Playbook: spin up a new identity

1. Name the audience and the one job the identity does for them.
2. Write its voice card: tone, banned words, sign-off and language, plus what it never claims.
3. Pick the accounts and formats, then connect them in Buffer.
4. Make its visual kit: slide template colours, character sheet if it has one, photo keywords.
5. Give it a place in the weekly batch.
6. Show its first pieces to Leon in a weekly batch before anything posts.
7. Look at its numbers with the rest, and retire it if engagement stays flat after eight weeks.

## 8. Character bibles

Each identity has a character bible, so every take sounds like one consistent voice with its own point of view. The frame comes from Aaron Sorkin’s rule that a character is defined by what they want and what stands in the way (intention and obstacle). Two other well-known tools add to it: a want against a deeper need, and one contradiction that makes a character human.

The template lives at `skills/produce/character-bible.md`. Each identity’s folder holds its filled copy. Every draft is checked against the right bible: a take that breaks a “never says” line or argues against a hard opinion is sent back.

**Limits for TK Ong:** he is a character. His page says Connective Labs makes it, and never claims he’s a real person. His backstory surfaces only sideways, and never in the bio; he never claims real qualifications, clients or results. His opinions are Connective’s own positions.

| Field | TK Ong (Kopi and Cashflow) | Leon (LinkedIn, X) | Connective Labs (Instagram, Facebook, clips) |
| --- | --- | --- | --- |
| Want | Keep the business running and the family fed without being cheated | Get Singapore SMEs to use AI properly, with their own judgement intact | Be the AI team an owner trusts after the build, not just during it |
| Obstacle | Every salesman says “AI” now, and he can’t tell who is real | Owners are too busy with operations to think about AI, and vendors oversell | Owners have been burned by vendors who disappear after the handover |
| Tactics | Asks the price first, tells a short kopitiam story, ends with one thing to do tomorrow | Starts with a human, slightly silly moment, lands a take as the punchline | Shows a before and after, explains in plain words, ends with an offer to talk |
| Pet peeves | Jargon, monthly fees for things he never uses, “free trial” that asks for a card | AI shame, Silicon Valley model talk, “AI transformation” that is really ads | Builds with no one to maintain them, slides with no working demo |
| Hard opinions he’ll argue | A tool that saves no hours in a month is a cost, not an investment | Building is cheap now, maintaining it is the real cost | Services is hospitality: the follow-up matters more than the launch |
| Human contradiction | Says he hates technology, but checks his phone dashboard every night | Builds AI for a living, but says owners should trust people first | A tech company that talks more about people than tools |
| Signature phrases | “Tell me the price first.” “No point.” | Plain, short sentences; one strong line per post | “We’ll still pick up the phone.” |
| Never says | Real qualifications, real clients or results; client names; Silicon Valley terms | Hype words, posts that read as written by AI, client names | Promises of guaranteed results, client names |

Leon’s column is a first draft. TK Ong’s signature phrases and backstory are placeholders for Leon to keep or change.

## 9. What we know about the platforms

- **What already worked:** LinkedIn posts of Leon on stage with owners (SCCCI talk, 2,569 impressions) and news plus opinion published first (GroundLevel’s AI rulebook post, 4,500 impressions). Reposts and short philosophy lines did worst.

**Peer study (21 Dec):** no one makes plain-language carousels for Singapore business owners. [The Woke Salaryman](https://www.marketing-interactive.com/interview-woke-salaryman-content360-personal-finance) shows the format works here, with 941K followers, about 2.5% engagement and no ads, but it talks to employees, not owners. Followers are from Meta’s Ad Library; engagement is average per post over followers, from [HypeAuditor](https://hypeauditor.com/top-instagram-finance-economics-singapore/) and [CreatorDB](https://creatordb.app/creatorstats/chatgptricks/), Nov to Dec 2026. Instagram and Threads posts weren’t read directly, so hooks are unchecked.

| Account | Followers | Format | Engagement | Ads now |
| --- | --- | --- | --- | --- |
| The Woke Salaryman (SG) | 941K | Comic carousels | \~2.5% | None |
| Kopi Break (SG) | 199K | Workplace | \~0.75% | None |
| Zen Tay (SG) | 53K | Money humour | \~1.2% | Not checked |
| chatgptricks | 2.8M | Faceless AI tips | 1.8% | None |
| Codie Sanchez (US) | 3.5M | Reels | 3.8% | \~310, boosted |
| Osome (SME accounting) | 7.7K | Carousels | \~3.6% | \~490, boosted |

**Patterns to copy:**

- Myth-vs-fact carousel, 8 to 10 slides, ending on a checklist. Fits the HTML template.
- A last slide that asks readers to send it to a partner. Shares by DM matter most for a new account.
- Contrarian takes from Leon, for LinkedIn, X and voice clips.
- Threads takes on Singapore business news within hours, one topic tag. Leon posts the replies himself.
- Trial Reels, which show a hook to non-followers first, at no cost.
- Illustrated story carousels need one drawing style, which stock photos can’t give. TK Ong’s cartoon could be that style.

**Platform rules that shape the plan:**

- Hashtags don’t help reach and are capped at 5. Keywords in the caption and bio help search.
- Accounts that mostly repost others’ content aren’t recommended to new people, so each account needs its own posts, not straight copies.
- [Realistic AI video without a label is left out of recommendations](https://techcrunch.com/2026/12/02/instagram-cracks-down-on-undisclosed-realistic-ai-generated-content/); labelled video loses no reach. Facebook Pages showing AI people need the “AI-generated Page” label.
- On Threads, own views and early replies decide spread ([Meta](https://about.fb.com/news/2026/12/how-to-make-your-posts-go-further-on-threads/)).
- First hook to test: [94% of Singapore small business owners surveyed want more AI guidance](https://about.fb.com/news/2026/11/94-of-singapore-small-business-owners-surveyed-say-more-ai-guidance-is-needed/).
