# Build spec (SPEC.md)

This is the SPEC.md for the marketing repo. An AI agent should be able to build any ticket below from this page alone. Nothing is built, deployed or created yet.

## Stack

- TypeScript, one Next.js app on Vercel: API routes for jobs, a small approvals page, Vercel Cron for schedules.
- Notion for the Take Bank, drafts, approvals and stats. Google Drive for media. GitHub for code and skill files.
- All model calls go through one wrapper, `lib/llm.ts`, with a cheap model by default, and Opus only for the weekly judge and video scripts. `LLM_PROVIDER=routed` does that split: Groq for cheap calls, Anthropic for judge calls. Drafting-quality work can call `completeDraft`, which sends its cheap-tier calls to the Anthropic model `SONNET_MODEL_NAME` names, when one is set. A vendor's JSON reply is checked against the requested schema before a caller sees it.
- Every job is a plain function in `jobs/` that a route and a test can both call.

## Repo layout

```
SPEC.md                  this page
skills/                  the skill tree (architecture section 10)
  router.md
  capture/ mine/ judge/ publish/ learn/
  produce/
    character-bible.md   template
    leon/ connective-labs/ tk-ong/   each with bible.md
profile/leon.md          empty slot until Leon pastes his answers
templates/carousel/      HTML slide template + slots
jobs/                    one file per job below
lib/                     llm, notion, sources, news, elevenlabs, heygen, drive, stock, scheduler, guardrails, grade, pipeline
mcp/grade-content/       draft grader as MCP server and CLI, run locally (docs/GRADE-CONTENT.md)
app/approvals/           approvals page
app/api/status/          read-only status API (T21)
app/api/telegram/        Telegram webhook for approvals (T22)
positioning.md           Leon's positioning, filled by him
tests/                   one test file per job
vercel.json              cron schedules
.env.example             variable names only
```

## Jobs

Vercel Cron runs in UTC; Singapore is UTC+8. Every job route checks `CRON_SECRET`.

| Job | Trigger | Inputs | Outputs | Model |
| --- | --- | --- | --- | --- |
| capture-sources | Daily 23:00 SGT (cron `0 15 * * *`) | Meeting notes since last run (Granola or Notion meeting notes) | Source records in Notion | None |
| news-sweep | Daily 07:00 SGT (`0 23 * * *`) | News search results | 3 to 5 take prompts in Notion | Cheap |
| history-import | Once, then after each publish | Past post exports; newly posted drafts | HistoryPost records | Cheap (embeddings or summary for matching) |
| news-interview | After news-sweep | Top news items | For each item, 3 to 4 provocative take options for Leon to pick and edit | Cheap; Opus if heat is weak |
| mine-takes | Daily 23:30 SGT (`30 15 * * *`) | New sources, Leon’s answers to prompts | Take Bank entries, status fresh | Cheap |
| judge-week | Sunday 20:00 SGT (`0 12 * * 0`) | Last week's fresh takes, profile, bibles, positioning, history archive | Ranked shortlist with heat score, pass or fail, reason, repeat flag; filled from other sources if under the weekly target | Opus |
| produce-drafts | When Leon marks a take Keep | Kept take, identity bible | One draft per identity and platform | Cheap; Opus for video scripts |
| render-assets | When a draft is approved | Draft | Slide PNGs, voice MP3, avatar MP4, stock photo, saved to Drive | None (APIs) |
| publish-queue | After render-assets succeeds | Approved draft and assets | Scheduled post in the scheduler | None |
| stats-pull | Daily 06:00 SGT (`0 22 * * *`) | Scheduler and platform stats | Stats records | None |
| weekly-report | Monday 08:00 SGT (`0 0 * * 1`) | Stats, scheduled queue | Report page in Notion, with flags | Cheap |

## Data schemas

Field names are the Notion property names and the TypeScript types.

```
TakeBankEntry {
  id, words (exact quote), speaker: "Leon", date,
  source_type: call | news_answer | profile, source_ref (meeting id; never a client name),
  topic, stance, heat: 0-10, status: fresh | kept | killed | used | retired,
  kill_reason?, replaces? (TakeBankEntry id), identities: leon | connective_labs | tk_ong [],
  categories: policy | divisive [] (empty for an ordinary take)
}
Draft {
  id, take_id, identity, platform: linkedin | x | instagram | threads | facebook | youtube_shorts | substack | substack_notes,
  format: text | carousel | clip | reel, body, slides? [{heading, text, photo_query}], script?,
  ai_label_required: bool, status: draft | approved | rejected | scheduled | posted | failed,
  approved_by?, approved_at?, scheduled_for?, scheduler_post_id?, error?
}
Asset {
  id, draft_id, kind: slide_png | voice_mp3 | avatar_mp4 | stock_photo,
  drive_file_id, source: { provider, kind } (provider e.g. elevenlabs, heygen, unsplash, pexels, render), credit?, ai_generated: bool
}
StatsRecord {
  id, draft_id, platform, captured_at, impressions, reach, likes, comments, shares, saves, dm_shares?, followers,
  persona, topic?, replies?, profile_visits?, clicks?, inbound_leads?, source: aggregator | platform_api | csv_import | manual | attribution,
  missing: string[] (fields the platform or source cannot supply; left unset, never 0)
}
HistoryPost {
  id, identity, platform, posted_at, url, text, summary, topic, take_id?, metrics?,
  rerun_of? (HistoryPost id), source: import | published
}
NewsPrompt {
  id, news_url, headline, options [string] (3-4 provocative takes), leon_choice?, leon_edit?, status: open | answered | skipped
}
CharacterBible {
  identity, want, obstacle, tactics [], pet_peeves [], hard_opinions [], contradiction,
  signature_phrases [], never_says [], voice_id?, look?
}
```

## Integrations and environment variables

Names only. Values live in Vercel’s environment settings, never in the repo.

| Integration | Variables | Note |
| --- | --- | --- |
| Notion | NOTION\_TOKEN, NOTION\_TAKE\_BANK\_DB, NOTION\_SOURCES\_DB, NOTION\_DRAFTS\_DB, NOTION\_STATS\_DB | Databases created by ticket T2 |
| Meeting notes | GRANOLA\_API\_KEY | Confirm Granola API access; fallback is Notion meeting notes. SOURCE\_PROVIDER is granola or notion\_notes (which reads NOTION\_TOKEN) |
| News | PERPLEXITY\_API\_KEY | Same service csocial used |
| Models | CHEAP\_MODEL\_NAME, CHEAP\_MODEL\_API\_KEY, ANTHROPIC\_API\_KEY, OPUS\_MODEL\_NAME, SONNET\_MODEL\_NAME (optional) | Cheap model is swappable |
| ElevenLabs | ELEVENLABS\_API\_KEY, ELEVENLABS\_VOICE\_LEON, ELEVENLABS\_VOICE\_TKONG | TK Ong’s voice is designed, not cloned |
| HeyGen | HEYGEN\_API\_KEY, HEYGEN\_AVATAR\_LEON | Leon’s own pages only |
| Scheduler | SCHEDULER\_API\_TOKEN, SCHEDULER\_PROFILE\_IDS | Buffer by default; confirm API access before T14 |
| Google Drive | GOOGLE\_SERVICE\_ACCOUNT\_JSON, DRIVE\_MEDIA\_FOLDER\_ID | Media only |
| Stock photos | UNSPLASH\_ACCESS\_KEY, PEXELS\_API\_KEY | Keep photographer credit |
| Jobs and alerts | CRON\_SECRET, ALERT\_WEBHOOK\_URL |  |
| Telegram approvals | TELEGRAM\_BOT\_TOKEN, TELEGRAM\_WEBHOOK\_SECRET, TELEGRAM\_LEON\_CHAT\_ID, TELEGRAM\_ALLOWED\_USER\_IDS, SPEECH\_TO\_TEXT\_API\_KEY | The dedicated Nova bot. The allowed list is optional and comma separated |
| History and status API | NOTION\_HISTORY\_DB, NOTION\_NEWS\_PROMPTS\_DB, STATUS\_API\_KEYS | Comma-separated read-only keys, one per agent, so a key can be revoked alone |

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

1. judge-week puts the week’s spiciest passing takes in a Notion view, topped up from other sources if too few. Leon’s only inputs are this keep-or-kill and editing news interview answers. Leon marks each Keep or Kill, with a reason for a kill.
2. produce-drafts writes drafts for kept takes. Leon approves the batch in one weekly sitting.
3. publish-queue only accepts drafts with status approved and approved\_by set. There is no setting or flag that skips approval.
4. A kill reason becomes a suggested line for `profile/leon.md`, added only when Leon confirms it.
5. Replies on X are drafted, never sent: Leon posts them himself.
6. Steps 1, 2 and the news interview can be done in Telegram (T22). The bot writes the same Notion fields as the approvals page and acts only on messages from the ids in `TELEGRAM_ALLOWED_USER_IDS`, or from `TELEGRAM_LEON_CHAT_ID` when that list is unset. Only Leon approves drafts and adds voice notes to the Take Bank.

## Error handling

- Jobs are idempotent: each record is keyed on its source id or draft id, so a rerun never duplicates.
- Failed API calls retry 3 times with growing waits, then mark the record failed and send an alert.
- Model output is checked against the schema (zod). Invalid output gets one retry, then status needs\_review.
- Guardrails run before publish and block the post if any fails: a client name from the blocklist appears; an AI-generated asset has no AI label; the text breaks the bible’s never\_says list.
- If the scheduled queue holds less than 14 days of posts, the weekly report flags it.
- Logs never print secrets or full transcripts.

## Acceptance tests

| Step | Passes when |
| --- | --- |
| capture-sources | Two runs on the same notes create each source once |
| news-sweep | Writes 3 to 5 prompts, each with a link to its news item |
| mine-takes | Every entry’s words appear word for word in its source, spoken by Leon |
| judge-week | A take containing a never\_says phrase fails with that reason |
| produce-drafts | A draft exists for each identity the take allows, under each platform’s length limit |
| render-assets | A sample draft gives 6 slide PNGs at 1080 x 1350 in Drive |
| publish-queue | A draft not approved is refused; an approved draft gets a scheduler post id |
| guardrails | A draft with a blocklisted client name is blocked |
| stats-pull | Writes one record per post per day, no duplicates |
| weekly-report | A queue under 14 days shows a flag |
| history-import | A draft that repeats a past post is flagged with that post’s link |
| news-interview | Each item gets 3 to 4 options; only Leon’s chosen or edited text reaches the Take Bank |
| telegram | A Keep tap sets the take to kept; a message from any other chat ID changes nothing; a voice note is saved as text in the Take Bank |
| status API | No key or a wrong key gets 401; a valid key gets data; no route accepts POST, PUT or DELETE; responses hold no blocklisted client name |

## Tickets

Each ticket fits one agent session (Capy, Grok, Cursor or Claude Code) and has its own test.

| # | Ticket | Needs | Done when |
| --- | --- | --- | --- |
| T1 | Scaffold: Next.js app, vercel.json crons, `lib/llm.ts`, CRON\_SECRET check, .env.example | None | App builds; a test job route returns 200 with the secret, 401 without |
| T2 | Notion databases and TypeScript types for the five schemas | T1 | Script creates the databases; types compile |
| T3 | Skill files: router, stage skills, three bibles copied from the architecture Doc | None | Every skill file lists inputs, outputs, model and rules |
| T4 | capture-sources job | T2 | Its acceptance test passes |
| T5 | news-sweep job | T2 | Its acceptance test passes |
| T6 | mine-takes job | T4 | Its acceptance test passes |
| T7 | Guardrails library | T2 | Its acceptance test passes |
| T8 | judge-week job, loading profile and bibles | T3, T6, T7 | Its acceptance test passes |
| T9 | Carousel HTML template and render script | T1 | Renders 6 PNGs from a sample draft |
| T10 | Stock photo picker with credit | T9 | Returns a photo and credit for a keyword |
| T11 | ElevenLabs voice job | T1 | Makes an MP3 from a sample script for each voice |
| T12 | HeyGen avatar job | T11 | Makes an MP4 from a sample MP3 |
| T13 | produce-drafts job | T3, T8 | Its acceptance test passes |
| T14 | Approvals page and approval API | T2 | Approve and reject update the draft status |
| T15 | publish-queue job | T7, T13, T14 | Its acceptance test passes |
| T16 | stats-pull job | T15 | Its acceptance test passes |
| T17 | weekly-report job | T16 | Its acceptance test passes |
| T18 | history-import job and HistoryPost database | T2 | Its acceptance test passes |
| T19 | Repeat check in judge-week and produce-drafts | T8, T18 | A repeat take fails with a link to the past post unless Leon marks it a re-run |
| T20 | news-interview job and Notion prompt view | T5 | Its acceptance test passes |
| T21 | Read-only status API | T2, T14 | Its acceptance test passes |
| T22 | Telegram approvals bot: takes, news interview, batch approval, voice notes | T14, T20 | Its acceptance test passes |

## Reuse from old projects

The four old repos (connectivehub/tweeper, csocial, cblog, NateBJones-Writer) couldn’t be read from here, so nothing is copied yet. Once an agent has access: start T4 and T6 from NateBJones-Writer’s transcript pipeline, T5 from csocial’s news research step, and take cblog’s writing rules into the GroundLevel skill.
