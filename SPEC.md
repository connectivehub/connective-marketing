# Build spec

How the system behaves: jobs, record shapes, approval rules and error rules. Each piece's full spec is in [tickets/](tickets/), the order is in [TODO.md](TODO.md), and the tools are in [STACK.md](STACK.md).

- One TypeScript Next.js app on Vercel: routes for jobs, a small approvals page, timed jobs from `vercel.json`.
- Every outside tool sits behind an adapter in `src/adapters/`, picked by a setting. Unset means a stand-in.
- All model calls go through `lib/llm.ts`. A reply is checked against the shape asked for before anyone sees it.
- Every job is a plain function in `jobs/` that a route and a test can both call.

## Repo layout

```
AGENTS.md                start here: where everything lives
TODO.md                  what to build next, and what waits on Leon
ROADMAP.md               what is built, half built or missing
STACK.md                 the tool doing each job
DECISIONS.md             what was chosen, and what replaced it
ARCHITECTURE.md          how content flows, and the rules for identities
SPEC.md                  this page
tickets/                 one full spec per piece
skills/                  the skill tree
  router.md
  capture/ mine/ judge/ publish/ learn/
  produce/
    character-bible.md   template
    leon/ connective-labs/ tk-ong/   each with bible.md
profile/leon.md          what Leon believes and how he talks
config/feeds.json        the public feeds the news reader reads
templates/carousel/      HTML slide template + slots
jobs/                    one file per job below
lib/                     store, sources, pipeline, approvals, guardrails, grade, score-x, history, analytics, status, carousel, skills
src/adapters/            one socket per outside tool; providers/ holds each tool
mcp/grade-content/       draft grader as MCP server and CLI, run locally (docs/GRADE-CONTENT.md)
mcp/score-x/             X post scorer as MCP server and CLI, run locally (docs/SCORE-X.md)
app/approvals/           approvals page
app/api/status/          read-only status API (T21)
app/api/telegram/        Telegram webhook for approvals (T22)
positioning.md           who we're for and the marketing goal
tests/                   mirrors the folders above
vercel.json              cron schedules
.env.example             variable names only
```

## Jobs

Vercel Cron runs in UTC; Singapore is UTC+8. Every job route checks `CRON_SECRET`. Records are saved in one store ([T23](tickets/T23-a-store-that-lasts.md)).

| Job | Trigger | Inputs | Outputs | Model |
| --- | --- | --- | --- | --- |
| capture-sources | Daily 23:00 SGT (cron `0 15 * * *`) | Calls Leon marked, since the last run | Source records, without the transcript | None |
| news-sweep | Daily 07:00 SGT (`0 23 * * *`) | News and newsletter feeds | 3 to 5 questions for Leon | Cheap |
| history-import | By hand, once per export | Past post exports | HistoryPost records | None |
| news-interview | After news-sweep | Top news items | For each item, 3 to 4 provocative take options for Leon to pick and edit | Cheap; Opus if heat is weak |
| mine-takes | Daily 23:30 SGT (`30 15 * * *`) | New calls | Takes in his exact words, status fresh | Cheap |
| judge-week | Sunday 20:00 SGT (`0 12 * * 0`) | Last week's fresh takes, profile, bibles, positioning, history archive | Ranked shortlist with heat score, pass or fail, reason, repeat flag; filled from other sources if under the weekly target | Opus |
| produce-drafts | When Leon has answered the short list, and daily 08:00 SGT (`0 0 * * *`) for leftovers | Kept takes, identity bible | One draft per active identity and platform | Cheap; Opus for video scripts |
| render-assets | When a draft needs pictures, voice or video | Draft | Slides, photo, voice or video, in the file store | None (APIs) |
| publish-queue | After render-assets succeeds | Approved draft and assets | Scheduled post in the scheduler | None |
| stats-pull | Typed in first; then daily 06:00 SGT (`0 22 * * *`) | Scheduler and platform stats | Stats records | None |
| weekly-report | Monday 08:00 SGT (`0 0 * * 1`) | Results, scheduled queue | Report page by pillar and account, with flags | None |

## Data schemas

`lib/schemas/types.ts` is the home for these. This is a guide to them.

`pillar` is one of market | organisation | upkeep | shop. The wording people see is `PILLAR_NAMES` in that file.

```
SourceRecord {
  id, title, meeting_id (never a client name), started_at, off_record: bool,
  mined_at? (set once the call has been read for takes)
}
TakeBankEntry {
  id, words (exact quote), speaker: "Leon", date,
  source_type: call | news_answer | profile, source_ref (meeting id; never a client name),
  topic, stance, heat: 0-10, status: fresh | kept | killed | used | retired,
  kill_reason?, replaces? (TakeBankEntry id), identities: leon | connective_labs | tk_ong [],
  categories: policy | divisive [] (empty for an ordinary take),
  pillar?, position_id?, edited_words? (Leon's rewrite; words stays exact), rerun_of? (HistoryPost id),
  judged_on?, judge_pass?: bool, judge_reason?, shortlisted_on?
}
Draft {
  id, take_id, identity, platform: linkedin | x | instagram | threads | facebook | youtube_shorts | substack | substack_notes,
  format: text | carousel | clip | reel, body, slides? [{heading, text, photo_query}], script?,
  ai_label_required: bool, status: draft | approved | rejected | scheduled | posted | failed,
  approved_by?, approved_at?, scheduled_for?, scheduler_post_id?, error?,
  pillar?, position_id?, posted_at?, posted_url?
}
Asset {
  id, draft_id, kind: slide_png | voice_mp3 | avatar_mp4 | stock_photo,
  drive_file_id, source: { provider, kind } (provider e.g. elevenlabs, heygen, unsplash, pexels, render), credit?, ai_generated: bool
}
StatsRecord {
  id, draft_id, platform, captured_at, impressions, reach, likes, comments, shares, saves, dm_shares?, followers,
  persona, topic?, pillar?, replies?, profile_visits?, clicks?, inbound_leads?, source: aggregator | platform_api | csv_import | manual | attribution,
  missing: string[] (fields the platform or source cannot supply; left unset, never 0)
}
HistoryPost {
  id, identity, platform, posted_at, url, text, summary, topic, pillar?, take_id?, metrics?,
  rerun_of? (HistoryPost id), source: import | published
}
NewsPrompt {
  id, news_url, headline, options [string] (3-4 provocative takes), leon_choice?, leon_edit?, status: open | answered | skipped
}
Position {
  id, pillar, topic, tool?, view, owner_version?, sources [{url, title, checked_on}], prediction?,
  status: proposed | current | changed | retired (only Leon makes one current), first_held, last_said,
  recheck_on?, result: open | held | missed | too_early, replaces? (Position id)
}
Anchor {
  id, kind: house_note | issue | talk | checklist | lessons, title, pillar?, edition?, published_on?,
  next_check_on?, url?
}
ReportRecord {
  id, week_of, body, made_at
}
CharacterBible {
  identity, want, obstacle, tactics [], pet_peeves [], hard_opinions [], contradiction,
  signature_phrases [], never_says [], voice_id?, look?
}
```

## Status API (read-only)

For other AI agents to see progress. All routes are GET, require `Authorization: Bearer <key>` matching one of `STATUS_API_KEYS`, and return JSON. No route writes anything.

| Route | Returns |
| --- | --- |
| `/api/status` | Counts: takes fresh, kept, killed this week; drafts by status; days of scheduled buffer; last run time and result of each job |
| `/api/status/takes?status=` | Take Bank entries: id, topic, stance, heat, status, date (no source transcript) |
| `/api/status/drafts?status=&identity=` | Drafts: id, identity, platform, format, status, scheduled_for |
| `/api/status/queue` | Scheduled posts for the next 14 days, with gaps flagged |
| `/api/status/stats?since=` | StatsRecord summaries per account |
| `/api/status/history?q=` | Past posts matching a topic, to check before writing |

Never returned: secrets, full transcripts, source meeting content, client names, Leon's killed-take reasons. Rate limited per key. Every call is logged with the key's label.

## Approval flow

1. judge-week sends Leon the week’s spiciest passing takes, topped up from other sources if too few. Leon marks each Keep, Kill or Edit, with a reason for a kill if he likes. Nothing is drafted before this.
2. produce-drafts writes drafts for kept takes. Leon approves the batch in one weekly sitting.
3. publish-queue only accepts drafts with status approved and approved\_by set. There is no setting or flag that skips approval.
4. A kill reason becomes a suggested line for `profile/leon.md`, added only when Leon confirms it.
5. Replies on X are drafted, never sent: Leon posts them himself.
6. Steps 1, 2 and the news interview can be done in Telegram or on the approvals page. Both follow the same rules and write the same fields. The bot acts only on messages from the ids in `TELEGRAM_ALLOWED_USER_IDS`, or from `TELEGRAM_LEON_CHAT_ID` when that list is unset. Only Leon approves drafts and adds voice notes to the Take Bank.

## Error handling

- Jobs are idempotent: each record is keyed on its source id or draft id, so a rerun never duplicates.
- Failed API calls retry 3 times with growing waits, then mark the record failed and send an alert.
- Model output is checked against the schema (zod). Invalid output gets one retry, then the record is marked failed with the reason.
- Guardrails run before publish and block the post if any fails: a client name from the blocklist appears; an AI-generated asset has no AI label; the text breaks the bible’s never\_says list.
- Once a scheduler is in use, the weekly report flags a queue under 14 days.
- Logs never print secrets or full transcripts.
- While `GUARDRAIL_CLIENT_BLOCKLIST` is blank, no call is read from a real source, and the error names the setting.

## Reuse from old projects

The four old repos (connectivehub/tweeper, csocial, cblog, NateBJones-Writer) were never read, so nothing is copied from them. If an agent gets access, two are worth a look: csocial’s news step for T05, and cblog’s writing rules for T36.
