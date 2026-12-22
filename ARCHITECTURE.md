# Connective Labs Marketing Architecture

**v0.1, draft, 2026-12-22.**

Everything flows in one line: positioning, research, one house note, four pillars, then the channels. Leon decides twice, on the note and on each week's batch. The picture is in [content-flow.html](docs/flow/content-flow.html). What's built is in [ROADMAP.md](ROADMAP.md) and the tools are in [STACK.md](STACK.md).

## Rules that apply to every identity

- No fake people passed off as real. A fictional character (TK Ong) may have a fictional backstory only if his bio says he is fictional; never real-sounding credentials, clients or results.
- Turn on each platform’s AI label for realistic AI video or voice.
- Leon approves each batch before it posts. Agents draft; a scheduler posts through official connections.
- Only Leon’s own words from client calls. No client, fund or person is named or traceable.
- Replies on X are AI-drafted and sent by Leon himself. No bot-posted replies.
- TK Ong has his own designed voice, never Leon’s clone or anyone else’s.

## 1. Core and edges

**The core is strategy:** [positioning](positioning.md), research, the house note, the pillars. **The edges are tactics:** personas, AI video, SEO and GEO, ads, extra accounts. Any tactic can be swapped without touching the core, and none of them decides what Connective thinks.

| Tactic | When (proposed) |
| --- | --- |
| SEO and GEO | First, by putting the house note on the website |
| TK Ong and other personas, more accounts, AI video | After two weeks of Leon's own posts |
| Ads | Last, and only behind posts that already did well |

**Identities:**

| Identity | Accounts | Format | Audience | Voice |
| --- | --- | --- | --- | --- |
| Leon | LinkedIn, X (Premium) | Written opinion posts, replies he sends himself | Referrers, peers | His own words |
| Connective Labs | Instagram, Facebook, YouTube Shorts | Talking-head clips, talk footage | Owners | Leon’s voice clone (labelled) |
| TK Ong (Kopi and Cashflow, working name) | Instagram, Threads, Facebook, X | Carousels, short Reels, text tips | Owners | Cartoon towkay, designed voice; Chinese posts signed 王叔 |

Leon's accounts start first. The others are turned on one at a time.

## 2. The line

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

**Rules that keep it one line**

1. **One door in.** Calls, news answers, profile answers and Leon's replies to writers he rates all become takes. An urgent news take jumps the queue; it doesn't go round it.
2. **One pillar per post.** Every take, position, draft and result carries a pillar.
3. **One lead position a week.** The house note holds about 12 positions, so it leads 12 weeks. The rest of the week comes from other takes.
4. **One door out.** Nothing is drafted before Leon picks, and nothing is posted before he approves.
5. **Client versions never flow back.** A version made for a client comes off the finished note and stays private.

**Rhythm**

| Layer | How often | What it is |
| --- | --- | --- |
| House note | Each quarter | The Connective Take: AI for Singapore SMEs. The dated position every channel draws from |
| GroundLevel | Each month | One Singapore business story, then Connective's position on it (suggested) |
| Posts | Each week | Leon argues the week's position |

A quarter has 13 weeks: 12 lead with one position each, and week 13 shows what we got right and wrong. If a position changes between notes, it is updated at once and the next GroundLevel issue says so.

**One week inside the line**

| When | What happens | Leon |
| --- | --- | --- |
| Each night | New marked calls are found and his exact quotes cut out | |
| Each morning | News worth an opinion becomes a question | Answers if he likes |
| Sunday evening | Takes are ranked and the best are sent to him | Keeps, kills or edits |
| Straight after | Drafts are written and scored | Approves the batch |
| Through the week | Posts go out | Posts by hand for the first two weeks |
| Monday | Results, by pillar | Reads three lines |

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
- **Positions** are what Connective thinks now. Each one gathers the takes behind it and holds one current view, public sources with dates, a prediction, and a date to check it again.

Search by meaning finds the same opinion said in other words, and catches a new take that contradicts an old position. Those go to Leon, who decides whether the position changes.

**Writers he rates** (Nate B. Jones, and Ben Thompson's Stratechery) work like the news: a piece becomes a question to Leon, and only his answer and a link are kept. Their words are never copied or lightly reworded, and an idea that is theirs is credited. **X bookmarks** only suggest a subject to ask about.

### The house note

Its layout has [its own page](docs/house-note/FORMAT.md). Public sources and Leon's opinion only: no client, project or person, and nothing learned under an NDA. Each prediction is later marked held, missed or too early.

## 3. Which model does what

- **Free or cheap models:** cutting quotes, sorting news, filling templates. Fixed rules need no model at all.
- **Opus, once a week:** judging the takes, and final video scripts.
- **Rule:** anything that repeats unchanged goes to the repo. Anything that needs taste goes to Opus.

The tools behind each are in [STACK.md](STACK.md).

## 4. Accounts

Leon creates accounts and holds the keys. What's needed now, and what can wait, is in [TODO.md](TODO.md#only-leon). Instagram Reels and carousels can only be posted by a scheduler to a business or creator account.

## 5. Learning loop

- **By pillar:** results are counted by pillar as well as by account, and first calls with owners come first, because that is the goal.
- **Predictions:** each one in the house note is marked held, missed or too early when its date comes.
- **Changed minds:** a new take that changes his view links to the one it replaces, which is retired, so old views stop being used.
- **Stats:** each post’s reach and engagement come back weekly. Engagement is measured against follower count, not raw likes.
- **Peer study:** a recurring look at Singapore and Southeast Asian SME advice accounts and adjacent niches, scoring top posts by engagement against followers and checking Meta’s Ad Library for boosted posts.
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

**Names:** no page called Kopi and Cashflow found on Meta or the web. Kopi Break is close in name. The Instagram handle still needs checking at setup.

## 6. Playbook: spin up a new identity

1. Name the audience and the one job the identity does for them.
2. Write its voice card: tone, banned words, sign-off and language, plus what it never claims.
3. Pick the accounts and formats, then add them to the scheduler.
4. Make its visual kit: slide template colours, character sheet if it has one, photo keywords.
5. Point the produce step at the identity, so approved takes also draft for it.
6. Run two weeks of drafts through Leon’s approval before anything posts.
7. Add its stats to the weekly learning loop, and retire it if engagement stays flat after eight weeks.

## 7. Running at scale

The system runs on a fixed weekly rhythm so it stays consistent for years, not weeks.

- **Timed jobs** run on Vercel. Their times are in [SPEC.md](SPEC.md#jobs).
- **Two-week buffer:** once there is a scheduler, it always holds two weeks of approved posts, so a busy week doesn’t stop posting.
- **One approval sitting a week:** Leon keeps or kills the week’s takes and approves the batch in one session.
- **Monday report:** results by pillar and account, with a flag when an account falls behind or the buffer drops below two weeks.

**Voice clone (decided 21 Dec):** Leon clones his own voice for his own pages only. A few minutes of clean solo audio usually suffices, and ElevenLabs may ask him to verify. Old clips can serve if only Leon is speaking. Client call recordings don’t qualify, because other people’s voices are on them. Candidates in Drive to check by ear:

- The 15 short topic clips from Jul 2025 in Zenith’s Drive, such as “Creating Effective Prompt Contracts for AI”. These look like Nicholas’s Shorts cuts, but who is speaking is unconfirmed.
- Event phone clips from 27 Apr 2026 (IMG\_7831 to IMG\_7874). Stage audio may be noisy.
- YC\_App\_Vid and demo\_vid, if Leon narrates them.

## 8. News sweep

Each morning a job reads the latest Singapore business and AI news, sorts out what matters for SME owners, and turns it into 3 to 5 take prompts for Leon.

- **Input:** news and newsletter feeds.
- **Output:** each item as a question for Leon, such as “Your take on the new grant cap?”
- **Leon’s part:** answer one by a tap, a voice note or a line of text. His answer becomes a take, like any quote from a call.
- **Threads speed:** a strong item can become a Threads take within hours, as the peer study advises.

## 9. Leon profile

Every take is checked against a written profile of Leon before it reaches him. The profile comes from Leon’s own written answers to five themed question sets (section 13), which he pastes back. [profile/leon.md](profile/leon.md) is part filled from his calls until then:

1. Values: what he will and won’t do in business.
2. AI philosophy: where AI helps SMEs and where it doesn’t.
3. No-go topics: subjects, names and tones he never touches.
4. Story: how Connective Labs started and what he learned the hard way.
5. Voice: phrases he uses, words he hates, how he argues.

The profile is a plain file in the repo (`profile/leon.md`). It is updated when Leon kills a take and says why. The heat check fails any take that clashes with it.

## 10. Skill tree

The system is written as nested skills: one router skill sends each job to a stage skill, and stage skills call sub-skills. Each skill is a plain Markdown file in the marketing repo, so Grok, Capy or Claude can read and follow it without setup.

- `skills/router.md`: reads the job and picks the stage.
  - `skills/capture/`: pull call notes, the news sweep, interview transcripts.
  - `skills/mine/`: extract quotes, write takes.
  - `skills/judge/`: heat check, profile check (Opus, weekly).
  - `skills/produce/`: one sub-skill per identity.
    - `leon/`: character bible, voice guide, LinkedIn and X formats.
    - `connective-labs/`: character bible, clip scripts, voice clone settings.
    - `tk-ong/`: character bible, voice, look, cartoon style, sign-off rules.
  - `skills/publish/`: scheduler upload, AI labels, posting times.
  - `skills/learn/`: weekly stats report, peer study refresh.

Each file states its inputs, outputs, model and the rules it must keep (no client names, Leon approves, AI labels).

## 11. Existing tools on Vercel

Four old projects already cover parts of this. All were last deployed in 2025, and none are live now. Their code wasn’t read because the repos aren’t open to this session; the notes below come from deployment history.

| Project | What it does | Worth reusing |
| --- | --- | --- |
| NateBJones-Writer (Jul 2025, Zenith) | Call transcript to draft to redraft, with job history, Supabase storage and Claude | The transcript-to-draft pipeline: closest to capture and mine |
| csocial (May 2025) | Tweet generator that researches current news with Perplexity, 70% news and 30% set themes | The news research step for the sweep |
| cblog (May 2025) | Blog post generator with style, structure and SEO rules for Singapore SMEs | The writing rules, for GroundLevel round-ups |
| tweeper (Apr 2025, two copies) | Tweets from a single prompt | Little beyond the prompt; superseded by csocial |

## 12. Character bibles

Each identity has a character bible, so every take sounds like one consistent voice with its own point of view. The frame comes from Aaron Sorkin’s rule that a character is defined by what they want and what stands in the way (intention and obstacle). Two other well-known tools add to it: a want against a deeper need, and one contradiction that makes a character human.

The template lives at `skills/produce/character-bible.md`. Each identity’s folder holds its filled copy. The judge stage checks every draft against the right bible: a take that breaks a “never says” line or argues against a hard opinion is sent back.

**Limits for TK Ong:** he is an openly fictional character, and his bio says so. His backstory (draft: storeman at 16, trading company at 28, later a few board seats, now retired) is fiction and surfaces only sideways; he never claims real qualifications, clients or results. His opinions come from the composite owner views in Leon’s calls, with no client named.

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

## 13. Questions for the Leon profile

Five question sets, one theme each, that Leon answers on his own and pastes back as text. There are no right answers. His answers fill `profile/leon.md` and replace the draft column in his character bible.

1. **Values:** What would you refuse to build, even for good money? Who in business do you admire, and why? What did a bad project teach you?
2. **AI philosophy:** Where does AI truly help a small company today, and where is it a waste? What should an owner never hand to AI? What does “AI with a heart” mean to you?
3. **No-go topics:** Which subjects, people or companies do you never comment on? What tone makes you cringe in other people’s posts? Where is the line on criticising competitors?
4. **Story:** How did Connective Labs start? What is the worst mistake you made with a client, without naming them? What changed your mind about something big?
5. **Voice:** Which phrases do you use all the time? Which words do you hate? How do you argue when you disagree with someone? Read three old posts aloud and say what feels wrong.

Short answers with one example each work best. Anything Leon marks off the record stays out of the profile.

## 14. Build spec

How it behaves is in [SPEC.md](SPEC.md), with one full spec per piece in [tickets/](tickets/).

## 15. Positioning first

[positioning.md](positioning.md) outranks the bibles and this page on who we're for and what we want them to do. Only its lines marked Agreed or Said can fail a take. The rest are flags for Leon.

## 16. Leon's inputs: taste and heat only

Leon's time goes only to the highest-taste, highest-heat decisions. Everything else is the system's job.

- **Weekly takes:** the system brings his spiciest takes from the last week of calls, ranked by heat. He keeps or kills each. If too few pass, the system fills the gap from other sources (older takes not yet used, his past posts, interview answers, the news sweep) and marks where each came from. He still approves every one.
- **News:** for each strong news item, the system runs a tiny interview: it offers the most likely provocative takes Leon could hold, as short options. He picks one, edits it in his own words, or writes his own. Only his chosen or edited version becomes a take.
- **Propagation:** once a take is approved, the produce stage turns it into a version for every identity and channel it fits, following each bible, with no further input from him beyond the weekly batch approval.

## 17. Content history

Every past post is kept in a history archive, so material is never repeated.

- **Import:** past posts from LinkedIn, X, Instagram, Facebook, TikTok, YouTube Shorts and GroundLevel are imported once (exports or APIs), then every new post is added when it publishes.
- **Check:** before a take reaches Leon, the judge stage compares it with the archive. A take or draft that says the same thing as a past post is flagged with a link to that post. Leon can still keep it as a deliberate repeat, but by default it fails.
- **Reuse on purpose:** a top past performer can be marked for a planned re-run with a new angle, logged so it isn't re-run again too soon.

## 18. Status API

The dashboard exposes a read-only API so other AI agents (Grok, Capy, Cursor, Claude) can see progress without a login to anything: takes waiting, drafts by status, the scheduled queue and its days of buffer, recent stats, and job runs with errors. It's authenticated by API key, returns no secrets, transcripts or client details, and can't change anything. Details are in SPEC.md.

## 19. Telegram approvals

Leon approves from his phone through a dedicated Telegram bot, Nova. The bot is only the surface; the store keeps the record, and the approvals page does the same job.

- **Weekly takes:** one message per take with Keep, Kill and Edit buttons. Kill asks for a one-line reason.
- **News mini-interview:** the item plus 3 to 4 take options as buttons. He taps one, edits it, or replies with his own text or a voice note, which is transcribed and saved in his words.
- **Batch approval:** a summary of the week's drafts with Approve all and per-draft Reject.
- **Only listed accounts count:** the bot acts only on messages from Telegram accounts set by ID, his own when no list is set. Anyone else is ignored. Only Leon approves drafts.

## Open questions

- Exact handles for Leon’s X and Connective Labs’ Instagram, Facebook and TikTok.
- Which old clips have clean solo audio of Leon for the voice clone.
- English only, or Mandarin posts too, beyond TK Ong’s sign-off.
- Hours a week Leon can give to approvals.
- Where past posts can be exported from for the history archive (LinkedIn and Meta exports, X archive).
