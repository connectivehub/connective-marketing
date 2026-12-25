# Connective Labs Marketing Architecture

**v0.2, 2026-12-25.**

One approved report a quarter turns into one batch of posts a week. Leon says yes to the report, then "go" to each week's batch. Agents and GitHub Actions do everything else. What's built is in [ROADMAP.md](ROADMAP.md), the tools are in [STACK.md](STACK.md), and the files and commands are in [SPEC.md](SPEC.md).

## 1. The line

```mermaid
flowchart LR
  aim[Positioning and goal] --> note{{Report, each quarter}}
  calls[Leon's recorded calls] --> batch
  note --> batch[Next week's batch]
  batch --> check[Checks]
  batch --> media[Remotion and Muse]
  check & media --> go{{Leon: go}}
  go --> buffer[Scheduled in Buffer]
  go -. starts the next week .-> batch
  classDef leon fill:#ff6b35,stroke:#ff6b35,color:#0b1626
  class note,go leon
```

**The goal** is more first calls with owners who already trust us ([positioning.md](positioning.md)). In 2025 every paying client came through an introduction, so the posts that matter most are the ones an advisor can forward.

## 2. What Leon does

| How often | What | Steps |
| --- | --- | --- |
| Each quarter | Says yes to the report | 1 |
| Each week | Answers one message in the main chat: "go", or "go, drop 3" | **1** |
| Once | [One sitting](TODO.md#only-leon) to connect Buffer | 2 |

Only four things ever reach him outside that: money, a change to positioning, a post on policy or one meant to split readers, and an answer that only he has. Everything else, agents decide and write down.

**His go is the approval for every post in that batch, and for nothing else.** The scheduling step takes a fingerprint of the exact words and the exact video when the batch is shown. If one letter changes after that, it refuses.

## 3. What starts each step

No clock. Each step starts because the one before it finished.

| This happens | It starts |
| --- | --- |
| Leon says yes to the report | Claude Duet plans the 13 weeks and writes week 1 |
| A week's files reach `main` | GitHub Actions checks them, builds the video and freezes the batch |
| The batch is frozen | Claude Duet shows Leon the week, whole, in one message |
| Leon says go | Claude Duet records it. Actions schedules those posts in Buffer. Claude Duet starts the next week |

If he doesn't answer, nothing is posted and nothing nags. The posts go out in the next empty week, so answering late loses nothing.

## 4. A week

| # | Step | Who |
| --- | --- | --- |
| 1 | Take the next chapter, or a news slot when something that week changes what we think. Ten chapters, three slots | Claude Duet |
| 2 | Look through his recorded calls since the last batch for one story or line that fits. [The rules](#his-stories) are strict | Claude Duet |
| 3 | Open every source again. A figure that moved is updated, and noted for the next report. A source that won't open means the fact goes | Claude Duet |
| 4 | Write the posts with [his voice files](skills/produce/leon/language.md), and the [Muse spec](skills/produce/muse/SKILL.md) for the drama | Claude Duet |
| 5 | Ask Muse for the clips, on Pachat. It posts them back | Muse |
| 6 | `week:check` with the private list of client names, before anything is pushed | Claude Duet |
| 7 | Build the infographic, join the drama's clips, add captions and the end card, freeze the batch | GitHub Actions |
| 8 | Watch both videos, read every post once more, send the batch | Claude Duet |
| 9 | **Go** | **Leon** |
| 10 | Schedule exactly what he approved | GitHub Actions |

**What's in it**

| Piece | Goes to |
| --- | --- |
| The chapter's argument | Leon LinkedIn |
| Its strongest number, as a Remotion infographic | Leon LinkedIn and Leon X |
| Two short takes | Leon X |
| One drama, about 30 seconds | SG SME Stories on Instagram, once that account exists |

The drama never holds up the rest. If a clip is late or wrong after two tries, the batch goes without it.

### His stories

- Only his own words and his own experience, from calls he recorded.
- Never a client's name, and never a detail that would let a client recognise themselves: trade plus size, a place, a date, a sum, a project.
- If it's not clear that it's safe, it's left out. A week without a story is fine. A made-up one isn't.

## 5. Rules that never bend

- Nothing is scheduled without Leon's go on that exact batch. No setting skips it.
- No client is named or traceable, in posts, files, tests or pull requests.
- **We don't say that something is fiction, unless Leon asks.** Even then, keep it vague. The page says who makes it: "By Connective Labs". We also never say that a story really happened, that a character is a real person, or that one is a client. If someone sincerely asks, tell them the truth.
- Realistic AI video or voice carries the platform's AI label.
- Replies on X are drafted, and Leon sends them himself.
- Leon's voice clone is for his own pages only, and never made from client calls.

## 6. Core and edges

**The core is strategy:** [positioning](positioning.md), the report, the pillars. **The edges are tactics:** personas, AI video, SEO and GEO, ads, extra accounts. Any tactic can be swapped without touching the core.

**Identities:**

| Identity | Accounts | Format | Audience | Voice |
| --- | --- | --- | --- | --- |
| Leon | LinkedIn, X (Premium) | Written opinion posts, replies he sends himself | Referrers, peers | His own words |
| Connective Labs | Instagram, Facebook, YouTube Shorts | Talking-head clips, talk footage | Owners | Leon’s voice clone (labelled) |
| TK Ong (Kopi and Cashflow, working name) | Instagram, Threads, Facebook, X | Carousels, short Reels, text tips | Owners | Cartoon towkay, designed voice; Chinese posts signed 王叔 |

Leon's LinkedIn and X run now. SG SME Stories comes next. The others wait until those two weeks have shown what works.

### Pillars

Draft wording. An anchor is the one big piece kept up to date behind a pillar.

| Pillar | Belief | Anchor | Leads |
| --- | --- | --- | --- |
| What to buy, what to skip (`market`) | Most AI on sale isn't sized for a small business. Right-size it first. | The Connective Take, a new edition each quarter | Leon |
| Busier is not faster (`organisation`) | One person quick with AI doesn't make the whole company quick. | The 200+ owners report, already launched, and Leon's talk | Leon |
| The real cost is upkeep (`upkeep`) | Building is cheap now. Ask who picks up the phone. | The month-six checklist, now a sample carousel in [demo-week.md](demo/demo-week.md) | Connective Labs |
| Running the shop (`shop`) | Cash, staff, customers and handing over matter before any tool. | TK Ong's lessons, from [his bible](skills/produce/tk-ong/bible.md) | TK Ong |

TK Ong's staff, cashflow, rent and suppliers, customers and succession topics (about 85%) sit under `shop`. Tools and systems (about 15%) sit under `upkeep` or `market`, told as a shop story, with AI in at most 1 post in 5.

### Takes and positions

- **Takes** are his exact words, each with a date and a source.
- **Positions** are what Connective thinks now: one view, public sources with dates, a prediction, and a date to check it again.

**Writers he rates** (Nate B. Jones, and Ben Thompson's Stratechery) can start a thought. Only his take and a link are kept. Their words are never copied or lightly reworded, and an idea that is theirs is credited.

### The house note

Its layout has [its own page](docs/house-note/FORMAT.md). Public sources and Leon's opinion only: no client, project or person, and nothing learned under an NDA. Each prediction is later marked held, missed or too early.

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

The template lives at `skills/produce/character-bible.md`. Each identity’s folder holds its filled copy. The judge stage checks every draft against the right bible: a take that breaks a “never says” line or argues against a hard opinion is sent back.

**Limits for TK Ong:** he is a cartoon character. His page says Connective Labs makes it, and nothing about him being made up or real. His backstory surfaces only sideways, and never in the bio; he never claims real qualifications, clients or results. His opinions come from the composite owner views in Leon’s calls, with no client named.

| Field | TK Ong (Kopi and Cashflow) | Leon (LinkedIn, X) | Connective Labs (Instagram, Facebook, clips) |
| --- | --- | --- | --- |
| Want | Keep the business running and the family fed without being cheated | Get Singapore SMEs to use AI properly, with their own judgement intact | Be the AI team an owner trusts after the build, not just during it |
| Obstacle | Every salesman says “AI” now, and he can’t tell who is real | Owners are too busy with operations to think about AI, and vendors oversell | Owners have been burned by vendors who disappear after the handover |
| Tactics | Asks the price first, tells a short kopitiam story, ends with one thing to do tomorrow | Starts with a human, slightly silly moment, lands a take as the punchline | Shows a before and after, explains in plain words, ends with an offer to talk |
| Pet peeves | Jargon, monthly fees for things he never uses, “free trial” that asks for a card | AI shame, Silicon Valley model talk, “AI transformation” that is really ads | Builds with no one to maintain them, slides with no working demo |
| Hard opinions he’ll argue | A tool that saves no hours in a month is a cost, not an investment | Building is cheap now, maintaining it is the real cost | Services is hospitality: the follow-up matters more than the launch |
| Human contradiction | Says he hates technology, but checks his phone dashboard every night | Builds AI for a living, but says owners should trust people first | A tech company that talks more about people than tools |
| Signature phrases | “Tell me the price first.” “Uncle ask you ah…” | Plain, short sentences; one strong line per post | “We’ll still pick up the phone.” |
| Never says | Real qualifications, real clients or results; client names; Silicon Valley terms | Hype words, posts that read as written by AI, client names | Promises of guaranteed results, client names |

Leon’s column is a first draft from his recorded words on calls and his LinkedIn voice guide. His written answers to the questions below replace it. TK Ong’s signature phrases are placeholders for Leon to keep or change.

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
- Contrarian takes from Leon’s calls, for LinkedIn, X and voice clips.
- Threads takes on Singapore business news within hours, one topic tag. Leon posts the replies himself.
- Trial Reels, which show a hook to non-followers first, at no cost.
- Illustrated story carousels need one drawing style, which stock photos can’t give. TK Ong’s cartoon could be that style.

**Platform rules that shape the plan:**

- Hashtags don’t help reach and are capped at 5. Keywords in the caption and bio help search.
- Accounts that mostly repost others’ content aren’t recommended to new people, so each account needs its own posts, not straight copies.
- [Realistic AI video without a label is left out of recommendations](https://techcrunch.com/2026/12/02/instagram-cracks-down-on-undisclosed-realistic-ai-generated-content/); labelled video loses no reach. Facebook Pages showing AI people need the “AI-generated Page” label.
- On Threads, own views and early replies decide spread ([Meta](https://about.fb.com/news/2026/12/how-to-make-your-posts-go-further-on-threads/)).
- First hook to test: [94% of Singapore small business owners surveyed want more AI guidance](https://about.fb.com/news/2026/11/94-of-singapore-small-business-owners-surveyed-say-more-ai-guidance-is-needed/).
