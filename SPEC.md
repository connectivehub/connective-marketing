# Build spec (SPEC.md)

This is the SPEC.md for the marketing repo. An AI agent should be able to build any ticket below from this page alone. Nothing is built, deployed or created yet.

## Stack

- TypeScript, one Next.js app on Vercel: API routes for jobs, a small approvals page, Vercel Cron for schedules.
- Notion for the Take Bank, drafts, approvals and stats. Google Drive for media. GitHub for code and skill files.
- All model calls go through one wrapper, `lib/llm.ts`, with two settings: a cheap model by default, and Opus only for the weekly judge and video scripts.
- Every job is a plain function in `jobs/` that a route and a test can both call.

## Repo layout

```
SPEC.md                  this page
skills/                  the skill tree (architecture section 10)
  router.md
  capture/ mine/ judge/ publish/ learn/
  produce/
    character-bible.md   template
    leon/ connective-labs/ uncle-raymond/   each with bible.md
profile/leon.md          empty slot until Leon pastes his answers
templates/carousel/      HTML slide template + slots
jobs/                    one file per job below
lib/                     llm, notion, sources, news, elevenlabs, heygen, drive, stock, scheduler, guardrails
app/approvals/           approvals page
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
| mine-takes | Daily 23:30 SGT (`30 15 * * *`) | New sources, Leon’s answers to prompts | Take Bank entries, status fresh | Cheap |
| judge-week | Sunday 20:00 SGT (`0 12 * * 0`) | Fresh takes, profile, bibles | Heat score, pass or fail, reason | Opus |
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
  kill_reason?, replaces? (TakeBankEntry id), identities: leon | connective_labs | uncle_raymond []
}
Draft {
  id, take_id, identity, platform: linkedin | x | instagram | threads | facebook | youtube_shorts,
  format: text | carousel | clip | reel, body, slides? [{heading, text, photo_query}], script?,
  ai_label_required: bool, status: draft | approved | rejected | scheduled | posted | failed,
  approved_by?, approved_at?, scheduled_for?, scheduler_post_id?, error?
}
Asset {
  id, draft_id, kind: slide_png | voice_mp3 | avatar_mp4 | stock_photo,
  drive_file_id, source: render | elevenlabs | heygen | unsplash | pexels, credit?, ai_generated: bool
}
StatsRecord {
  id, draft_id, platform, captured_at, impressions, reach, likes, comments, shares, saves, dm_shares?, followers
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
| Meeting notes | GRANOLA\_API\_KEY | Confirm Granola API access; fallback is Notion meeting notes |
| News | PERPLEXITY\_API\_KEY | Same service csocial used |
| Models | CHEAP\_MODEL\_NAME, CHEAP\_MODEL\_API\_KEY, ANTHROPIC\_API\_KEY, OPUS\_MODEL\_NAME | Cheap model is swappable |
| ElevenLabs | ELEVENLABS\_API\_KEY, ELEVENLABS\_VOICE\_LEON, ELEVENLABS\_VOICE\_RAYMOND | Raymond’s voice is designed, not cloned |
| HeyGen | HEYGEN\_API\_KEY, HEYGEN\_AVATAR\_LEON | Leon’s own pages only |
| Scheduler | SCHEDULER\_API\_TOKEN, SCHEDULER\_PROFILE\_IDS | Buffer by default; confirm API access before T14 |
| Google Drive | GOOGLE\_SERVICE\_ACCOUNT\_JSON, DRIVE\_MEDIA\_FOLDER\_ID | Media only |
| Stock photos | UNSPLASH\_ACCESS\_KEY, PEXELS\_API\_KEY | Keep photographer credit |
| Jobs and alerts | CRON\_SECRET, ALERT\_WEBHOOK\_URL |  |

## Approval flow

1. judge-week puts the week’s passing takes in a Notion view. Leon marks each Keep or Kill, with a reason for a kill.
2. produce-drafts writes drafts for kept takes. Leon approves the batch in one weekly sitting.
3. publish-queue only accepts drafts with status approved and approved\_by set. There is no setting or flag that skips approval.
4. A kill reason becomes a suggested line for `profile/leon.md`, added only when Leon confirms it.
5. Replies on X are drafted, never sent: Leon posts them himself.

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

## Reuse from old projects

The four old repos (connectivehub/tweeper, csocial, cblog, NateBJones-Writer) couldn’t be read from here, so nothing is copied yet. Once an agent has access: start T4 and T6 from NateBJones-Writer’s transcript pipeline, T5 from csocial’s news research step, and take cblog’s writing rules into the GroundLevel skill.
