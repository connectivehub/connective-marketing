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

**When nothing is left to take,** stop and tell Leon what got built, and which lines under [Only Leon](#only-leon) would unblock the most.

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

Start at the top. Each ticket holds the full spec; the last column is only the main check. Finished work isn't listed here: it's in [ROADMAP.md](ROADMAP.md).

### Now: Infinitary, in this order

| # | Ticket | Build | Needs | Who | Finished when |
| --- | --- | --- | --- | --- | --- |
| 1 | [T24](tickets/T24-pillars-and-positions.md) | Pillars, positions and the new record fields |  | Infinitary | Old takes still type-check, and one of each new record builds |
| 2 | [T26](tickets/T26-only-calls-leon-marks.md) | Read only the calls Leon marks |  | Infinitary | An unmarked call's transcript is never requested |
| 3 | [T25](tickets/T25-draft-only-what-leon-kept.md) | Draft only what Leon kept | T24, T26 | Infinitary | A fresh take gets no draft; a kept one does |
| 4 | [T23](tickets/T23-a-store-that-lasts.md) | A store that lasts | T25 | Infinitary | A saved record is there after a restart |
| 5 | [T27](tickets/T27-job-runner.md) | One way to run every job | T23 | Infinitary | Good, failing and overlapping runs are each logged |
| 6 | [T32](tickets/T32-join-the-opinion-library.md) | Join the finished opinion library | T23 | Infinitary | Rebuilding its index gives the same positions |
| 7 | [T04](tickets/T04-capture-sources-job.md) | Nightly: find new calls | T27 | Infinitary | Two runs save each call once |
| 8 | [T06](tickets/T06-mine-takes-job.md) | Nightly: cut his quotes | T04 | Infinitary | Every quote is word for word in its call |
| 9 | [T28](tickets/T28-edit-and-pick.md) | Pick and edit takes, on phone or page | T23 | Infinitary | An edit from either place saves the same record |
| 10 | [T08](tickets/T08-judge-week-job.md) | Sunday: rank the week's takes | T06 | Infinitary | Eight labelled takes go out, once |
| 11 | [T13](tickets/T13-produce-drafts-job.md) | Write drafts once he has picked | T08, T28 | Infinitary | Three keeps give one message with six drafts |
| 12 | [T29](tickets/T29-post-by-hand.md) | Copy, post, mark as posted | T13 | Infinitary | A posted thought is refused the next time |
| 13 | [T16](tickets/T16-stats-pull-job.md) | Type in the results (step 1) | T29 | Infinitary | A blank box is reported as missing, not 0 |
| 14 | [T17](tickets/T17-weekly-report-job.md) | Monday report by pillar | T16 step 1 | Infinitary | A made-up week adds up |
| 15 | [T30](tickets/T30-rehearse-a-week.md) | Rehearse a whole week | T17 | Infinitary | `npm run rehearse:week` passes with no network |
| 16 | [T38](tickets/T38-go-live.md) | Check every connection (part 1) | T30 | Infinitary | No setting's value ever shows in the output |

**Stop after 16.** Switching on needs Leon.

### Beside it: small, separate, made-up data only

| # | Ticket | Build | Needs | Who | Finished when |
| --- | --- | --- | --- | --- | --- |
| 17 | [T40](tickets/T40-score-x-posts.md) | Score X posts with X's own published weights |  | Capy | Same post, same score, on every way in |
| 18 | [T33](tickets/T33-rss-reader.md) | Read news from feeds |  | Capy or Infinitary | A private feed's address appears nowhere |
| 19 | [T34](tickets/T34-voice-notes-to-text.md) | Voice notes to text |  | Capy or Infinitary | The transcription contract passes |
| 20 | [T18](tickets/T18-history-import.md) | Read LinkedIn, X and Meta exports | T23 | Capy or Infinitary | Importing twice adds nothing |
| 21 | [T10](tickets/T10-stock-photo-picker-with-credit.md) | Stock photos with credit |  | Capy or Infinitary | No photo comes back without a credit |

### Next

| # | Ticket | Build | Needs | Who | Finished when |
| --- | --- | --- | --- | --- | --- |
| 22 | [T05](tickets/T05-news-sweep-job.md) | Morning news worth an opinion | T27, T33 | Infinitary | Every question carries a link from the feed |
| 23 | [T20](tickets/T20-news-interview.md) | Leon answers the news in one tap | T05, T28, T34 | Infinitary | Only his chosen words are saved |
| 24 | [T35](tickets/T35-storyboards.md) | Storyboards and carousels | T13, T10 | Infinitary | One take gives six slides |
| 25 | [T36](tickets/T36-groundlevel-issue.md) | Monthly GroundLevel issue | T32, Leon's answer | Infinitary | No issue without a story from Leon |
| 26 | [T37](tickets/T37-keep-pictures-and-video.md) | A place for pictures and video | T23, a storage choice | Infinitary | Unapproved files have no open address |
| 27 | [T15](tickets/T15-publish-queue-job.md) | The scheduler, paused until Leon says go | T29, T37 | Infinitary | An unapproved draft is refused |
| 28 | [T16](tickets/T16-stats-pull-job.md) | Results by themselves (step 2) | T15 | Infinitary | One record per post per day |

Tactics come after that and are marked `later`: [T39](tickets/T39-turn-on-an-identity.md) other identities, [T11](tickets/T11-elevenlabs-voice-job.md) voice, [T12](tickets/T12-heygen-avatar-job.md) video. Don't take them until Leon changes their Status.

### Not built here

- **The house note itself.** Leon and Claude Duet write it. Its layout is in [FORMAT.md](docs/house-note/FORMAT.md), and the v0.1 writing is in [docs/house-note/v0.1](docs/house-note/v0.1/).
- **Putting the note on the website.** That is the website's repo.

## Only Leon

None of this stops items 1 to 16. **Never paste a key into a chat or this repo.** Keys go in the Vercel project's settings, under the names shown.

### Answer

- [ ] **The Copilot take:** approve or change it in [stage 1](docs/samples/end-to-end/1-research.md). The end-to-end sample is paused there.
- [ ] **The 38 opinions:** mark each Keep, Cut or Sharpen in [positions.md](docs/house-note/v0.1/positions.md). The house note is written from what stays.
- [ ] **Records:** all in Turso, with nothing new in Notion?
- [ ] **Weekly judging:** the Anthropic API, billed by use, or a weekly run by hand?
- [ ] **Marking calls:** add `[use]` to a call's title when its words may be used?
- [ ] **Pillars:** are the [four names](ARCHITECTURE.md#pillars) right?
- [ ] **GroundLevel:** one Singapore business story a month, then Connective's position on it?
- [ ] **How readers get the house note:** free, for an email address, or paid?
- [ ] **Guesses to correct** in [positioning.md](positioning.md) and [profile/leon.md](profile/leon.md).

### Switch on, in one sitting

- [ ] **Turso:** sign in on the PC, so Infinitary can make the free `connective-opinions` database. Then `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`.
- [ ] **Vercel:** say yes to a project for this repo.
- [ ] **Client names** that must never appear: `GUARDRAIL_CLIENT_BLOCKLIST`. Before the Granola key.
- [ ] **Keys:** `GRANOLA_API_KEY`, `CHEAP_MODEL_API_KEY` (Groq), `TELEGRAM_BOT_TOKEN` and `TELEGRAM_LEON_CHAT_ID` (Nova).
- [ ] **Made-up passwords**, generated by the agent straight into Vercel: `CRON_SECRET`, `APPROVALS_SECRET`, `TELEGRAM_WEBHOOK_SECRET`, `STATUS_API_KEYS`.
- [ ] **Past posts:** ask LinkedIn and X for your data export. It can take a while.

### Later

ElevenLabs key, Google Drive or Vercel Blob, Buffer, TK Ong's accounts and bio, HeyGen.
