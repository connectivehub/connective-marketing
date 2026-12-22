# To-dos

**Leon only has to say "read the to-dos".** Everything needed to build this system is on this page and in the ticket each row links to. Nothing depends on a chat.

## Pick up an item

1. Get the latest `main`.
2. Go down [the list](#the-list) and take the first ticket that is all of these:
   - its **Status** says `open` or `half`
   - everything under **Needs** says `done`
   - **Who** allows you
   - nobody holds it: `git ls-remote origin "refs/heads/take/*"` shows every ticket in someone's hands
3. Take it, using its number:

   ```
   git switch -c take/T24 origin/main
   git commit --allow-empty -m "Take T24: <your name>"
   git push origin take/T24
   ```

   If the push is refused, someone took it first. Go back to step 2. Never force it.
4. Build it on that branch, or on your own and leave `take/T24` as the marker.
5. In the same pull request, set the ticket's Status to `done (#number)` and update its row in [ROADMAP.md](ROADMAP.md). If a tool changed, update [STACK.md](STACK.md) and [DECISIONS.md](DECISIONS.md) too.
6. Merge once every check on GitHub passes. Leon has said not to wait for him. Then delete `take/T24`.
7. Start again at step 1.

A marker with no new commit for 24 hours is free to take again. Say so in your first commit.

**When nothing is left to take,** stop and tell Leon two things: what got built, and which lines under [Only Leon](#only-leon) would unblock the most.

## Rules for every item

- Follow the limits in [AGENTS.md](AGENTS.md). In short: draft only, no live calls, no spending, no client details, no secrets.
- Build only what the ticket says. If it looks wrong, write why in the ticket, open that as a small pull request, and take the next item.
- Every "Done when" line becomes a test. Tests use made-up data and never touch the network.
- Run `npm run typecheck`, `npm test` and `npm run build` before each push. The carousel tests need Chromium: `npx playwright install chromium`.
- Tools stay behind `src/adapters/`. Jobs never import a vendor's code.
- Times are Singapore time. Vercel's schedule is written in UTC, eight hours earlier.
- Use the cheapest model that passes the tests. Use a stronger one only after two failed tries.
- Stuck after two tries: write what you tried under a "Stuck" heading in the ticket, free it, and take the next item.
- Code that needs a new setting adds its name to `.env.example`, with a comment and no value.

## The list

In order. `capy-safe` items are small, stand alone, and use made-up data only.

### 1. Make it remember and run

Needs nothing from Leon to build.

| Ticket | What it gives us | Needs | Who |
| --- | --- | --- | --- |
| [T24](tickets/T24-pillars-and-positions.md) | The record fields everything else reads | | Infinitary |
| [T26](tickets/T26-only-calls-leon-marks.md) | Only calls Leon marks are ever read | | Infinitary |
| [T33](tickets/T33-rss-reader.md) | News and newsletters from their feeds | | `capy-safe` |
| [T34](tickets/T34-voice-notes-to-text.md) | Voice notes as text | | `capy-safe` |
| [T25](tickets/T25-draft-only-what-leon-kept.md) | Nothing is drafted before Leon picks | T24, T26 | Infinitary |
| [T23](tickets/T23-a-store-that-lasts.md) | Records survive a restart | T25 | Infinitary |
| [T27](tickets/T27-job-runner.md) | One safe way to run every timed job | T23 | Infinitary |

### 2. Join the weekly line

| Ticket | What it gives us | Needs | Who |
| --- | --- | --- | --- |
| [T04](tickets/T04-capture-sources-job.md) | New calls found each night | T27 | Infinitary |
| [T06](tickets/T06-mine-takes-job.md) | His quotes cut out each night | T04 | Infinitary |
| [T18](tickets/T18-history-import.md) | Past posts brought in, so nothing repeats | T23 | `capy-safe` |
| [T28](tickets/T28-edit-and-pick.md) | Pick and edit on the phone or the page | T23 | Infinitary |
| [T08](tickets/T08-judge-week-job.md) | The week's best takes, sent on Sunday | T06 | Infinitary |
| [T13](tickets/T13-produce-drafts-job.md) | Drafts written once he has picked | T08, T28 | Infinitary |
| [T29](tickets/T29-post-by-hand.md) | Copy, post, mark as posted | T13 | Infinitary |
| [T16](tickets/T16-stats-pull-job.md) step 1 | Results typed in | T29 | Infinitary |
| [T17](tickets/T17-weekly-report-job.md) | A Monday report by pillar | T16 step 1 | Infinitary |
| [T30](tickets/T30-rehearse-a-week.md) | One command that proves the whole week joins up | T17 | Infinitary |
| [T38](tickets/T38-go-live.md) part 1 | A check of every connection | T30 | Infinitary |

**Stop here for Leon.** T38 part 2 switches it on, with him.

### 3. Opinions and news

Can be built beside part 2 once their needs are done.

| Ticket | What it gives us | Needs | Who |
| --- | --- | --- | --- |
| [T31](tickets/T31-opinion-map.md) | The opinion library | | Capy, started: piece 1 of 7 is in |
| [T32](tickets/T32-join-the-opinion-library.md) | Positions Leon can keep, edit or drop | T23, T31 | Infinitary |
| [T05](tickets/T05-news-sweep-job.md) | News worth an opinion each morning | T27, T33 | Infinitary |
| [T20](tickets/T20-news-interview.md) | He answers in one tap | T05, T28, T34 | Infinitary |

### 4. After two weeks of posts by hand

| Ticket | What it gives us | Needs | Who |
| --- | --- | --- | --- |
| [T10](tickets/T10-stock-photo-picker-with-credit.md) | Photos with credit | | `capy-safe` |
| [T35](tickets/T35-storyboards.md) | Storyboards and Instagram carousels | T13, T10 | Infinitary |
| [T36](tickets/T36-groundlevel-issue.md) | The monthly GroundLevel issue | T32, Leon's answer | Infinitary |
| [T37](tickets/T37-keep-pictures-and-video.md) | A place for pictures and video | T23, a storage choice | Infinitary |
| [T15](tickets/T15-publish-queue-job.md) | The scheduler, paused until Leon says go | T29, T37 | Infinitary |
| [T16](tickets/T16-stats-pull-job.md) step 2 | Results collected by themselves | T15 | Infinitary |

### 5. Tactics at the edges

Marked `later`. Don't take these until Leon changes their Status to `open`.

[T39](tickets/T39-turn-on-an-identity.md) turns on Connective Labs and TK Ong, [T11](tickets/T11-elevenlabs-voice-job.md) voice, [T12](tickets/T12-heygen-avatar-job.md) video. Ads have no ticket: there is nothing to put money behind yet.

### Not built here

- **The house note itself.** Leon and Claude Duet write it. Its layout is in [FORMAT.md](docs/house-note/FORMAT.md).
- **Putting the note on the website.** That is the website's repo.

## Only Leon

None of this blocks parts 1 and 2 from being built. Part A is needed to switch on.

**Never paste a key into a chat or this repo.** Keys go in the Vercel project's settings, under the names shown.

### A. One sitting, to switch on

- [ ] **Turso:** sign in if asked. Infinitary was asked on 22 December to create one empty free database named `connective-opinions`; no reply yet. Then put its address and token in `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`.
- [ ] **Vercel:** say yes to a new project for this repo, on the plan you already pay for.
- [ ] **Telegram:** the Nova bot's token in `TELEGRAM_BOT_TOKEN`, and your own chat number in `TELEGRAM_LEON_CHAT_ID`.
- [ ] **Granola:** an API key in `GRANOLA_API_KEY`.
- [ ] **Client names:** the list of names that must never appear, in `GUARDRAIL_CLIENT_BLOCKLIST`, separated by commas. Do this before the Granola key.
- [ ] **Everyday model:** a Groq key in `CHEAP_MODEL_API_KEY`.
- [ ] **Passwords we make up:** let the agent with access generate `CRON_SECRET`, `APPROVALS_SECRET`, `TELEGRAM_WEBHOOK_SECRET` and `STATUS_API_KEYS` straight into Vercel.
- [ ] **Past posts:** ask LinkedIn and X for your data export. They can take a while to arrive, so start early.

### B. Answers

- [ ] **Weekly judging:** the Anthropic API, which bills by use, or Claude Duet once a week by hand?
- [ ] **Records:** is it fine for all records to sit in Turso, with nothing new in Notion?
- [ ] **Marking calls:** will you add `[use]` to a call's title when its words may be used?
- [ ] **Pillars:** are the four names right? They are in [ARCHITECTURE.md](ARCHITECTURE.md#pillars).
- [ ] **GroundLevel:** one Singapore business story a month, then Connective's position on it?
- [ ] **Positioning and profile:** correct the guesses in [positioning.md](positioning.md) and [profile/leon.md](profile/leon.md).

### C. Later, only when its turn comes

- [ ] **ElevenLabs** key, for voice notes and voices.
- [ ] **Pictures and video:** Google Drive or Vercel Blob.
- [ ] **Buffer** account, after two weeks of posting by hand.
- [ ] **TK Ong's** accounts, bio and drawing.
- [ ] **HeyGen** account.
