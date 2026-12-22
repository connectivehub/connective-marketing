# connective-marketing

The marketing system for Connective Labs: one pipeline that turns Leon's own words from calls into posts for three identities, with Leon approving every batch before anything goes out.

**Status (22 Dec 2026):** the text loop from call notes to drafts awaiting approval works in tests, on stand-in services. Of the scheduled jobs only the `ping` smoke job runs; the rest answer 501. Nothing is deployed, no accounts are connected, nothing has been posted. Stop by stop: [docs/flow](docs/flow/README.md), which also holds a draft of the content pillars and a simpler flow for Leon's review.

Run the checks with `npm run typecheck`, `npm test` and `npm run build`. Node 22 or newer.

To score a draft before anyone reads it, use [grade-content](docs/GRADE-CONTENT.md): a command line tool and MCP server that runs on your own computer.

`runTextPipeline` in `lib/pipeline/text-drafts.ts` takes call notes to takes, drafts and grades, queues what passes as drafts and sends Leon a batch approval prompt. It never approves or publishes, and every provider left unset is a fake. `npx vitest run tests/pipeline` runs the whole loop on invented calls. No job runs it on a schedule yet.

Copied from the claude.ai Doc "Connective Labs Marketing Architecture" on 21 Dec 2026 (Architecture tab rev 10, Build spec tab rev 1) and "Demo week: six accounts from one call" (rev 5). If those Docs change later, this repo is the copy coding agents should work from; update both together.

## If you're an AI agent, start here

1. Read [ARCHITECTURE.md](ARCHITECTURE.md) for the why and the rules, and [ROADMAP.md](ROADMAP.md) for what comes next.
2. Open [skills/router.md](skills/router.md). It sends each job to one stage skill, which may send you one level deeper. Load only what the job needs.
3. To build code, read [SPEC.md](SPEC.md), then pick a ticket from [tickets/](tickets/) whose "Needs" are done. One ticket per session.

## Identities

| Identity | Accounts | Format |
| --- | --- | --- |
| Leon | LinkedIn, X | Written posts in his own words; X replies drafted, he sends them |
| Connective Labs | Instagram, Facebook, YouTube Shorts | Clips in Leon's labelled voice clone |
| TK Ong, page Kopi and Cashflow (working names) | Instagram, Threads, Facebook, X | Carousels, Reels, tips; an openly cartoon character with a designed voice |

## Layout

```
ARCHITECTURE.md      the plan (19 sections)
ROADMAP.md           phases 0 to 4 with tickets and exit criteria
positioning.md       who we're for and the marketing goal (first draft; only the goal is agreed)
SPEC.md              build spec: stack, jobs, schemas, env names, approval flow, tests
tickets/             T01 to T22, one file each
skills/router.md     entry point to the nested skill tree
skills/<stage>/      capture, mine, judge, produce, publish, learn (each has SKILL.md)
skills/produce/<identity>/   bible.md plus voice, look and format files
profile/leon.md      Leon's profile (part filled; Leon still to correct it)
templates/carousel/  HTML slide template and a sample draft
lib/grade/           draft grader: hard fails, score, fixes
lib/pipeline/        text loop: call notes to takes, drafts and the approval queue
mcp/grade-content/   the grader as MCP server (stdio, HTTP) and CLI
prompts/             cheap-model and Opus prompts
demo/                demo week of drafts from one call
.env.example         variable names only
```

## Storage split

Notion is the brain (Take Bank, calendar, approvals, stats). Google Drive holds media. GitHub holds code and skills.

## Leon's role

Taste and heat only: keep or kill the week's spiciest takes, and pick or edit news takes, from Telegram. The system fills, propagates and schedules the rest, and checks every draft against past posts so nothing repeats.

## Rules that never bend

- Leon approves every post. No setting skips approval.
- No client names or identifying client details anywhere, including tests.
- No fake people passed off as real. TK Ong is a fictional character, labelled as one in his bio; he never claims real qualifications, clients or results.
- Realistic AI voice or video carries the platform's AI label.
- No secrets in the repo.
- Opus only for the weekly heat check and final scripts; cheap models for everything else, apart from drafting when `SONNET_MODEL_NAME` names a model for it.

## Not built yet

- The scheduled jobs (T04 to T06, T08, T13, T15, T16, T20), stock photos (T10), avatar video (T12) and a store that outlasts a restart. The libraries behind some of these are built.
- Positioning (Leon is drafting it).
- Leon's profile (waiting on his answers).
- Accounts: Kopi and Cashflow Instagram, Threads and Facebook page; X Premium; HeyGen; ElevenLabs; Buffer.
- Confirm Granola API and Buffer API access before T04 and T15.
- TK Ong's drawing and voice.
- Old repos (NateBJones-Writer, csocial, cblog, tweeper) not read yet; see SPEC.md "Reuse".

## Free tiers for testing

HeyGen free (1 avatar, 1 voice clone), Buffer free (3 channels), ElevenLabs free (no cloning; Starter US$6 adds it), Unsplash and Pexels APIs (free with credit).
