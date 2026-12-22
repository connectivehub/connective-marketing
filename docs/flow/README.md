# Content flow and pillars (draft)

**Status: draft for Leon's review, 22 December 2026.** Nothing here is in force. Until Leon accepts it, [ARCHITECTURE.md](../../ARCHITECTURE.md) and [SPEC.md](../../SPEC.md) stand, and no agent should build from this page.

Everything flows from one **house note**: what Connective thinks about AI for SMEs, dated and signed off by Leon. Above it sits [positioning.md](../../positioning.md): who we're for, what marketing should achieve and what we count. Every step answers to it. The picture is in [content-flow.html](content-flow.html) (open it in a browser). The same line, drawn by GitHub:

```mermaid
flowchart LR
  aim[Positioning and marketing goal] --> research[1 Research] --> note{{2 House note}}
  note --> pillars[3 Pillars]
  pillars --> gl[GroundLevel]
  pillars --> li[LinkedIn]
  pillars --> x[X]
  pillars --> sb[Storyboard] --> ig[Instagram]
  gl & li & x & ig --> approve{{4 Leon approves, weekly}} --> post[Post]
  note -.-> client[/Client versions, private/]
  classDef leon fill:#ff6b35,stroke:#ff6b35,color:#0b1626
  class note,approve leon
```

Leon decides twice: on the note, and on each week's batch.

## Order of work

1. **Now, research:** finish the list of Leon's opinions and an outline of the note.
2. **Next, the house note:** Leon keeps, cuts or sharpens the opinions, then the first full draft is written.
3. **Then, two weeks of posts:** pillars, posts and storyboards. Leon approves them and posts by hand.
4. **Last, automation and tactics.**

The first note does not wait for any tool. Capy can build the opinion database in the background.

## Core and edges

**The core is strategy:** research, house note, pillars. **The edges are tactics.** Any tactic can be swapped without touching the core, and none of them decides what Connective thinks.

| Tactic | When (proposed) |
| --- | --- |
| SEO and GEO | First, by putting the house note on the website |
| TK Ong and other personas, more accounts, AI UGC, video | After two weeks of Leon's own posts |
| Ads | Last, and only behind posts that already did well |

None of these is being built now. The rest of this page is detail for later.

## The rules that make it one line

1. **One door in.** Calls, news answers, profile answers and Leon's replies to writers he rates all enter the Take Bank. News has no track of its own; an urgent news take jumps the queue at Pick, not around it.
2. **One pillar per post.** Every take, position, draft and stat carries a pillar.
3. **One lead position a week.** The house note holds about 12 positions, so it leads 12 weeks. The rest of the week comes from the Take Bank.
4. **One door out.** Nothing is drafted before Leon picks, and nothing is queued before he approves.
5. **Client versions never flow back.** A version made for a client comes off the finished report and stays private.

## Rhythm (proposed)

| Layer | How often | What it is |
| --- | --- | --- |
| House note | Each quarter | The Connective Take: AI for Singapore SMEs. The official, dated position |
| GroundLevel | Each month | One Singapore business story, then Connective's position on it (suggested) |
| Posts | Each week | Leon argues the week's position. Later, TK Ong tells it as a shop story, mostly without saying AI |

A quarter has 13 weeks: 12 lead with one position each, and week 13 shows what we got right and wrong. If a position changes between editions, it is updated at once and the next GroundLevel issue says so.

## One opinion database

The Take Bank grows a second layer, so Leon's opinions live in one place.

- **Takes** are his exact words, each with a date and a source. This is what the Take Bank holds today.
- **Positions** are what Connective thinks now. Each one gathers the takes behind it and holds one current stance.

Every position carries a pillar, a topic, the tool it is about, Leon's view, the owner's version, public sources with dates, a prediction, and a date to recheck it. Sort by those tags first. Search by meaning sits on top, to find the same opinion said in other words and to catch a new take that contradicts an old position. Those go to Leon, who decides whether the position changes.

Until the daily job is live, a sweep of his calls every two weeks fills it, as he planned.

**Feeds go to the database, not to an agent.** A job in this repo reads each feed on a schedule and saves the title, link, date and a short note. Every agent then reads the same rows. The repo holds code and rules; the database holds content. A paid feed's private address is a secret, so it lives in the environment settings and never in this repo.

**Writers he rates** (Nate B. Jones, and Ben Thompson's Stratechery) work like the news: a piece becomes a question to Leon, and only his answer is stored. Their words are never copied or lightly reworded, and an idea that is theirs is credited.

**X bookmarks** are the weakest signal. They only suggest a subject to ask Leon about.

**The build** of the database, grouping and search is written up for Capy in [CAPY-OPINION-MAP.md](../handoff/CAPY-OPINION-MAP.md), on made-up data in a local file.

**Model scores** already on the website stay there. The house note links to them instead of repeating them.

## Pillars

Draft wording. An anchor is the one big piece kept up to date behind a pillar.

| Pillar | Belief | Anchor | Leads |
| --- | --- | --- | --- |
| What to buy, what to skip (`market`) | Most AI on sale isn't sized for a small business. Right-size it first. | The Connective Take, a new edition each quarter | Leon |
| Busier is not faster (`organisation`) | One person quick with AI doesn't make the whole company quick. | The 200+ owners report, already launched, and Leon's talk | Leon |
| The real cost is upkeep (`upkeep`) | Building is cheap now. Ask who picks up the phone. | The month-six checklist, now a sample carousel in [demo-week.md](../../demo/demo-week.md) | Connective Labs |
| Running the shop (`shop`) | Cash, staff, customers and handing over matter before any tool. | TK Ong's lessons, from [his bible](../../skills/produce/tk-ong/bible.md) | TK Ong |

TK Ong's six topics stay as they are. Staff, cashflow, rent and suppliers, customers and succession (about 85%) sit under `shop`. Tools and systems (about 15%) sits under `upkeep` or `market`, told as a shop story, with AI in at most 1 post in 5. So the house note never becomes his main subject.

## The house note as an anchor

- **What it is:** Connective Labs' own view of where AI is and where it is going, for SMEs. Opinionated, general, and safe to share with any client.
- **Shape:** about 12 positions. Each has a pillar, a dated source for every fact, Leon's view, the owner's version, and a prediction with a date to check it.
- **Checked first:** every factual claim is checked against a public source before the note goes out. A view that doesn't hold up as worded is reworded or dropped.
- **Score:** each prediction is later marked held, missed or too early. Being open about the misses makes good posts too.
- **Limits:** public sources and Leon's opinion only. No client, project or person, and nothing learned under an NDA.

## Where each stop stands

Checked against `main` at `29de1d4` on 22 December 2026. "Works in tests" means invented data and stand-in services. No live service has been called.

| Stop | Built | Missing |
| --- | --- | --- |
| 1 Listen | Granola and Notion readers; off-the-record filter | Daily job, news sweep |
| 2 Take Bank | Mining of exact quotes | A store that lasts. `lib/store` is held in memory, so a restart clears it |
| 3 Anchor | Nothing, new here | Position records, note template, first edition |
| 4 Pick | Keep and Kill from Telegram | Weekly ranking (T08), pillar on each take, edit |
| 5 Make | Text drafts, carousel slides, ElevenLabs voice | Photos, avatar video, GroundLevel issue |
| 6 Check | Draft grader, guardrails, repeat check | Real client blocklist |
| 7 Approve | Approvals page and Telegram | A live bot |
| 8 Post | Nothing | Scheduler connection (T15) |
| 9 Learn | Weekly report layout, history import | Stats pull (T16), results by pillar, prediction scores |

**The one break in the line today:** `runTextPipeline` drafts from takes that are still `fresh`, so it writes posts before Leon has picked. SPEC.md has drafting start only at Keep.

## Changes this would need in the code

Not started. Listed so they can become tickets once Leon accepts the draft.

1. `TakeBankEntry`, `Draft` and `StatsRecord` gain `pillar`: market, organisation, upkeep or shop. `TakeBankEntry` and `Draft` gain an optional `position_id`.
2. New `Anchor` record: id, pillar, kind (report, issue, talk, checklist, lessons), title, edition, published_at, next_check_at.
3. New `Position` record: id, anchor_id, pillar, topic, tool, view, owner_version, take_ids, sources with dates, prediction, recheck_on, status (current, changed, retired), result (open, held, missed, too_early), replaces.
4. `runTextPipeline` splits in two: capture and mine, then draft from `kept` takes only.
5. Capture reads only calls Leon marks as usable, instead of every call not marked off the record.
6. The store stays behind `RecordStore`, with Turso behind it. It gains search by meaning over takes and positions.
7. The weekly report counts by pillar as well as by account.

## Automation, in order

This starts after the first two weeks of posts, apart from the database library.

| # | Step | Who |
| --- | --- | --- |
| 1 | Correct the first drafts of [positioning.md](../../positioning.md) and [profile/leon.md](../../profile/leon.md) | Leon |
| 2 | Open the opinion database on Turso. Leon signs in once; no database or key exists yet. Do not create the Notion databases in T02 | Leon, then agents |
| 3 | Load `GUARDRAIL_CLIENT_BLOCKLIST` and switch capture to marked calls, before `GRANOLA_API_KEY` is set | Leon, then agents |
| 4 | Join the steps into one run: capture, mine, weekly pick, draft | Agents |
| 5 | Create the Vercel project and add keys: `CRON_SECRET`, `APPROVALS_SECRET`, Granola, the cheap model, Anthropic, Telegram | Leon, then agents |
| 6 | Export past posts from LinkedIn, X and Meta, then import them | Leon, then agents |
| 7 | Scheduler | Agents |
| 8 | TK Ong's accounts, then voice, video and the other tactics | Leon, then agents |

## Decided

- **The opinion database lives on Turso, as long as it stays free** (Leon, 22 December 2026). It sorts by tag and has [search by meaning built in](https://docs.turso.tech/guides/vector-search). Supabase bought Turso in October 2026, so the free plan could change. That is why the library keeps a plain export and hides the database behind one file.

## Open choices

- **Is the house note public?** Suggested: yes, free to download like the 200+ owners report. Client versions stay private.
- **Is the rhythm right?** Quarterly report, monthly GroundLevel issue, weekly posts.

## What would change in the architecture Doc

The Doc has not been touched. If Leon accepts this draft:

- **Section 1, meta layer:** add the four pillars.
- **Section 2, pipeline:** add the house note, and bring news in through the same door as calls.
- **Section 3 and phases 2 and 3, tactics:** move personas, voice, video and extra accounts to the edges, after the core works.
- **Section 4, storage:** one opinion database on Turso, in place of Notion.
- **Section 5, learning loop:** score predictions, and count results by pillar.
- **Section 7, running at scale:** add the quarterly house note and monthly issue above the weekly cycle.
- **GroundLevel:** a monthly issue, one story and one position, in place of the weekly round-up.
- **Catching up with this repo:** the Doc still says Uncle Raymond, and has no sections on positioning, Leon's inputs, content history, the status API or Telegram approvals (15 to 19 here).
