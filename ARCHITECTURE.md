# Connective Labs Marketing Architecture

Dec 21, 2026 · @Leon

One pipeline turns Leon’s own words from calls into posts for several identities. Cheap models do the repeated work, Opus judges once a week, and Leon approves every batch before anything goes out. TK Ong is one instance of the system. Any new identity plugs into the same steps.

## Rules that apply to every identity

- No fake people passed off as real. A fictional character (TK Ong) may have a fictional backstory only if his bio says he is fictional; never real-sounding credentials, clients or results.
- Turn on each platform’s AI label for realistic AI video or voice.
- Leon approves each batch before it posts. Agents draft; a scheduler posts through official connections.
- Only Leon’s own words from client calls. No client, fund or person is named or traceable.
- Replies on X are AI-drafted and sent by Leon himself. No bot-posted replies.
- TK Ong has his own designed voice, never Leon’s clone or anyone else’s.

## 1. Meta layer

**Positioning:** practical, opinionated AI for traditional Singapore SMEs. Services is hospitality, not software. The build is cheap; staying with the owner is the value.

**Audiences:**

- **SME owners (towkays):** stretched by operations, not tech people. They reach Leon through word of mouth, trade and clan associations, and SME Centres, not tech fairs.
- **Referrers:** consultants, advisors, SME Centre staff and lecturers who take a reputational risk when they introduce Leon. LinkedIn is their channel.

**Identities (instances):**

| Identity | Accounts | Format | Audience | Voice |
| --- | --- | --- | --- | --- |
| Leon | LinkedIn, X (Premium) | Written opinion posts, replies he sends himself | Referrers, peers | His own words |
| Connective Labs | Instagram, Facebook, YouTube Shorts | Talking-head clips, talk footage | Owners | Leon’s voice clone (labelled) |
| TK Ong (Kopi and Cashflow, working name) | Instagram, Threads, Facebook, X | Carousels, short Reels, text tips | Owners | Cartoon towkay, designed voice; Chinese posts signed 王叔 |

**GroundLevel:** stops running as its own brand and becomes a weekly round-up of the best Leon and TK Ong takes on the existing Substack. The Substack stays because each article carries the backlink to connective-labs.com that helps AI search.

## 2. Pipeline

| Step | Input | Output | Owner | Tool |
| --- | --- | --- | --- | --- |
| 1. Capture | Client and partner calls | Transcripts and notes | Automatic | Granola, Notion meeting notes |
| 2. Mine | Last week’s transcripts | Candidate quotes in Leon’s words, tagged by topic | Repo script on a free model | GitHub repo, Notion API |
| 3. Heat check | Candidate quotes | Takes that pass: a real Singapore detail plus a stance someone could disagree with | Claude Duet (Opus), once a week | Take Bank in Notion |
| 4. Approve | Shortlist of takes | Kept or killed, on his phone | Leon | Notion approvals view |
| 5. Produce | Approved takes | Posts, carousel slide text, video scripts per identity | Opus for scripts; template filling by repo | HTML slide template, stock photos (Unsplash, Pexels), HeyGen, ElevenLabs |
| 6. Publish | Approved batch | Scheduled posts on all accounts | Scheduler | Buffer (Instagram, Facebook, LinkedIn, X, Shorts) |
| 7. Learn | Post stats, peer study | Updated voice rules and topic weights | Repo script pulls stats; Opus reviews monthly | Scheduler analytics, Notion |

**Who builds the repo:** Capy (Particle-1, free) for small one-file tasks, Infinitary and Grok for mid-size work, Claude Code on Sonnet for multi-file changes. Claude Duet acts as product manager and writes the specs.

## 3. Model routing and cost

- **Free or cheap models in the repo:** pulling notes, cutting quotes, formatting per platform, filling slide templates, rendering images, scheduling, pulling stats.
- **Opus, once a week:** the heat check and final scripts in one session, plus a monthly review of what worked. That’s a small slice of one day’s US$75 Claude Duet credit. The first run will give a real token count.
- **Rule:** anything that repeats unchanged goes to the repo. Anything that needs taste or judgement goes to Opus.

**Monthly tools (lean, USD):** HeyGen Pro $49, Buffer about $36 for 6 channels, X Premium $8, so about $93. ElevenLabs Creator $22 only if HeyGen’s voices fall short. Meta’s paid tiers are optional, from S$17.99 per account.

## 4. Technical requirements

- **Accounts (Leon creates them):** a separate Instagram business account for Kopi and Cashflow, plus its Threads and Facebook page; X Premium on his own account; HeyGen; ElevenLabs if needed; Buffer.
- **Free trials first:** HeyGen free (1 avatar, 1 voice clone), Buffer free (3 channels), ElevenLabs free (no cloning; Starter $6 adds it).
- **Storage:** Notion for the Take Bank, content calendar and approvals; Google Drive for images and video, including the Events & PR talk footage; GitHub for a new marketing repo beside TowkayAI (templates, scripts, prompts).
- **Connectors:** Granola, Notion, Google Drive and GitHub are connected now. HeyGen, ElevenLabs and the scheduler come next.
- **Instagram Reels and carousels by API** need business or creator accounts.

## 5. Learning loop

- **Take Bank (Notion database):** Leon’s exact words, date, source call, topic, stance, heat (pass or fail), and status (fresh, used or retired). A new take that changes his view links to the one it replaces, which is retired, so old views stop being used.
- **Stats:** each post’s reach and engagement come back weekly. Engagement is measured against follower count, not raw likes.
- **Peer study:** a recurring look at Singapore and Southeast Asian SME advice accounts and adjacent niches, scoring top posts by engagement against followers and checking Meta’s Ad Library for boosted posts. First results are being folded in here.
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

- **Scheduled jobs:** weekly jobs (pull call notes, mine quotes, render slides, pull stats) run in the marketing repo on Vercel, set up like TowkayAI.
- **Two-week buffer:** the scheduler always holds two weeks of approved posts, so a busy week doesn’t stop posting.
- **One approval sitting a week:** Leon keeps or kills the week’s takes and approves the batch in one session.
- **Weekly stats report:** posts per account, reach and shares by DM, with a flag when an account falls behind its schedule or the buffer drops below two weeks.

**Voice clone (decided 21 Dec):** Leon clones his own voice for his own pages only. A few minutes of clean solo audio usually suffices, and ElevenLabs may ask him to verify. Old clips can serve if only Leon is speaking. Client call recordings don’t qualify, because other people’s voices are on them. Candidates in Drive to check by ear:

- The 15 short topic clips from Jul 2025 in Zenith’s Drive, such as “Creating Effective Prompt Contracts for AI”. These look like Nicholas’s Shorts cuts, but who is speaking is unconfirmed.
- Event phone clips from 27 Apr 2026 (IMG\_7831 to IMG\_7874). Stage audio may be noisy.
- YC\_App\_Vid and demo\_vid, if Leon narrates them.

## 8. News sweep

Each morning a job reads the latest Singapore business and AI news, sorts out what matters for SME owners, and turns it into 3 to 5 take prompts for Leon.

- **Input:** news sources and searches (the old csocial tool used Perplexity’s sonar-pro for this).
- **Output:** a short digest in Notion, with each item as a question for Leon, such as “Your take on the new grant cap?”
- **Leon’s part:** answer one prompt by voice note or a line of text. His answer goes into the Take Bank like any quote from a call.
- **Threads speed:** a strong item can become a Threads take within hours, as the peer study advises.

## 9. Leon profile

Every take is checked against a written profile of Leon before it reaches him. The profile comes from Leon’s own written answers to five themed question sets (section 13), which he pastes back. Until then it is an empty slot:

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
  - `skills/mine/`: extract quotes, write Take Bank entries.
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

The full spec is in [SPEC.md](SPEC.md), with one file per ticket in [tickets/](tickets/).

## 15. Positioning first

Leon is drafting a mini positioning doc before any content work. It lives at [positioning.md](positioning.md) and outranks the bibles: the judge stage checks every take against it once it's filled. Until then, section 1 is the working positioning.

## 16. Leon's inputs: taste and heat only

Leon's time goes only to the highest-taste, highest-heat decisions. Everything else is the system's job.

- **Weekly takes:** the system brings his spiciest takes from the last week of calls, ranked by heat. He keeps or kills each. If too few pass, the system fills the gap from other sources (older Take Bank entries not yet used, his past posts, interview answers, the news sweep) and marks where each came from. He still approves every one.
- **News:** for each strong news item, the system runs a tiny interview: it offers the most likely provocative takes Leon could hold, as short options. He picks one, edits it in his own words, or writes his own. Only his edited version enters the Take Bank.
- **Propagation:** once a take is approved, the produce stage turns it into a version for every identity and channel it fits, following each bible, with no further input from him beyond the weekly batch approval.

## 17. Content history

Every past post is kept in a history archive, so material is never repeated.

- **Import:** past posts from LinkedIn, X, Instagram, Facebook, TikTok, YouTube Shorts and GroundLevel are imported once (exports or APIs), then every new post is added when it publishes.
- **Check:** before a take reaches Leon, the judge stage compares it with the archive. A take or draft that says the same thing as a past post is flagged with a link to that post. Leon can still keep it as a deliberate repeat, but by default it fails.
- **Reuse on purpose:** a top past performer can be marked for a planned re-run with a new angle, logged so it isn't re-run again too soon.

## 18. Status API

The dashboard exposes a read-only API so other AI agents (Grok, Capy, Cursor, Claude) can see pipeline progress without Notion access: takes waiting, drafts by status, the scheduled queue and its days of buffer, recent stats, and job runs with errors. It's authenticated by API key, returns no secrets, transcripts or client details, and can't change anything. Details are in SPEC.md.

## 19. Telegram approvals

Leon approves from his phone through a Telegram bot, reusing one of his existing bots ("Celestia" or another; name to confirm). Notion stays the record; the bot is only the surface.

- **Weekly takes:** one message per take with Keep, Kill and Edit buttons. Kill asks for a one-line reason.
- **News mini-interview:** the item plus 3 to 4 take options as buttons. He taps one, edits it, or replies with his own text or a voice note, which is transcribed and saved in his words.
- **Batch approval:** a summary of the week's drafts with Approve all and per-draft Reject.
- **Only Leon's chat counts:** the bot acts only on messages from his own Telegram account, set by ID. Anyone else is ignored.

## Open questions

- Exact handles for Leon’s X and Connective Labs’ Instagram, Facebook and TikTok.
- Which old clips have clean solo audio of Leon for the voice clone.
- English only, or Mandarin posts too, beyond TK Ong’s sign-off.
- Hours a week Leon can give to approvals.
- Which existing Telegram bot to reuse for approvals.
- Where past posts can be exported from for the history archive (LinkedIn and Meta exports, X archive).
