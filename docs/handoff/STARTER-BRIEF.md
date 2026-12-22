# Starter build brief: Infinitary + Capy AI (stack-agnostic wave)

> **Finished.** This is the record of the first build wave, kept for its reasons. Work now comes from [TODO.md](../../TODO.md), and tools from [STACK.md](../../STACK.md).

**Owner:** Camille (CMO). **For:** Infinitary (local, Sonnet 5.5 orchestrator / Haiku 5.5 simpler tasks) and Capy AI (free Particle 1, tightly scoped subtasks). **Repo:** \`connectivehub/connective-marketing\`, base \`main\` @ \`c63f2b6\`. **Date:** 21 Dec 2026.

This file is the single source of truth for the first build wave. GitHub is the shared bus: open PRs against \`main\`, and write status notes in the PR description.

## Goal

Build the foundation that does not depend on which vendors we pick or on the final wording of \`positioning.md\` and \`profile/leon.md\`: app scaffold, provider adapter layer with fakes, data types, deterministic guardrails, and the independent pieces that can be built and tested against fakes.

Leon has not yet confirmed the stack (Kenji's recommendation is in review) or signed off \`positioning.md\` / \`profile/leon.md\`. Nothing in this wave may lock in a vendor or depend on positioning text.

## Read first

- [SPEC.md](../../SPEC.md): layout, jobs, schemas, env names, approval flow, acceptance tests.
- [ARCHITECTURE.md](../../ARCHITECTURE.md): rules for every identity.
- The ticket files under [tickets/](../../tickets/), named exactly:
  - [tickets/T01-scaffold.md](../../tickets/T01-scaffold.md): "T1: Scaffold: Next.js app, vercel.json crons, \`lib/llm.ts\`, CRON_SECRET check, .env.example". Done when: app builds; a test job route returns 200 with the secret, 401 without.
  - [tickets/T01b-adapters.md](../../tickets/T01b-adapters.md): provider adapter layer (new, this wave).
  - [tickets/T02-notion-databases-and-types.md](../../tickets/T02-notion-databases-and-types.md): "T2: Notion databases and TypeScript types for the five schemas". Done when: script creates the databases; types compile.
  - [tickets/T07-guardrails-library.md](../../tickets/T07-guardrails-library.md): "T7: Guardrails library". Acceptance test: a draft with a blocklisted client name is blocked.
  - [tickets/T09-carousel-html-template-and-render-script.md](../../tickets/T09-carousel-html-template-and-render-script.md): "T9: Carousel HTML template and render script". Done when: renders 6 PNGs from a sample draft.
  - [tickets/T14-approvals-page-and-approval-api.md](../../tickets/T14-approvals-page-and-approval-api.md): "T14: Approvals page and approval API". Done when: approve and reject update the draft status.
  - [tickets/T18-history-import.md](../../tickets/T18-history-import.md): "T18: history-import job and HistoryPost database". Acceptance test: a draft that repeats a past post is flagged with that post's link.
  - [tickets/T19-repeat-check.md](../../tickets/T19-repeat-check.md): "T19: Repeat check in judge-week and produce-drafts". Done when: a repeat take fails with a link to the past post unless Leon marks it a re-run.
  - [tickets/T21-status-api.md](../../tickets/T21-status-api.md): "T21: Read-only status API". Acceptance test: no key or a wrong key gets 401; a valid key gets data; no route accepts POST, PUT or DELETE; responses hold no blocklisted client name.

Where a ticket's original "Needs" names a job that is out of scope for this wave, build the in-scope part against fakes, as described below.

## Who does what

### Infinitary owns

| Ticket | Build in this wave | Done when |
| --- | --- | --- |
| **T01** scaffold | Next.js + TypeScript app, \`vercel.json\` cron entries, job runner where every job is a plain function a route and a test can both call, \`CRON_SECRET\` check on job routes, \`.env.example\` with names only (add the \`*_PROVIDER\` names from T01b), \`npm run typecheck\`, \`npm test\`, \`npm run build\` scripts, CI workflow running those three. Event jobs ("when Leon marks Keep", "when approved") are triggered by the approval action, not cron (Vercel Hobby cron runs at most once a day). No \`lib/llm.ts\` vendor call: \`lib/llm.ts\` becomes a thin re-export of the \`LlmAdapter\` from T01b, or is left for later. | App builds; a test job route returns 200 with the secret, 401 without. |
| **T01b** adapters | All interfaces, \`registry.ts\`, fake implementations, contract test harness. See [T01b-adapters.md](../../tickets/T01b-adapters.md). Infinitary lands the interfaces, types and registry first (small PR) so Capy can start; Capy then adds fakes and contract tests. | As in T01b. |
| **T02** schemas and types | TypeScript types for TakeBankEntry, Draft, Asset, StatsRecord, HistoryPost, NewsPrompt, CharacterBible, with Kenji's changes: \`Draft.platform\` adds \`substack\` and \`substack_notes\`; \`Asset.source\` becomes vendor-neutral (\`provider\` + \`kind\`, e.g. \`provider: "elevenlabs"\`, instead of the enum \`render \| elevenlabs \| heygen \| unsplash \| pexels\`); \`StatsRecord\` adds \`persona\`, \`topic\`, \`replies\`, \`profile_visits\`, \`clicks\`, \`inbound_leads\`, \`source\` (\`aggregator \| platform_api \| csv_import \| manual \| attribution\`) and \`missing: string[]\`. Notion database setup script: write it, but in this wave it must support a dry-run that prints the schemas and must not be run against live Notion (creating databases needs Leon's OK and a token). Types are the contract Capy builds against; land them early. | Types compile; dry-run prints all six database schemas; unit test checks the new fields exist. |
| **T07** guardrails | Deterministic, pure functions in \`lib/guardrails\`, no model calls: banned/hype words (\`delve\`, \`leverage\`, \`utilize\`, \`facilitate\`, \`synergy\`, \`transformation\` unless mocking, \`game-changer\`); no em dashes; per-platform character limits (put the limits in one config file so they can be corrected later); client-name blocklist filter (blocklist loaded from config/env, fixtures use invented placeholder names only); bible \`never_says\` check; AI-generated asset without AI label blocked; TK Ong fictional-bio check (a TK Ong profile/bio passes only if it states he is fictional; his posts never claim real qualifications, clients or results); POFMA/election flags for TK Ong policy posts (flag for human/legal review, do not auto-approve: factual claims need a source in draft notes; policy or government posts are flagged during an election period, driven by a configured date range). Each check returns pass/fail plus a reason. Infinitary writes the library and the ticket acceptance test; Capy writes the wider suite. | Ticket acceptance test passes: a draft with a blocklisted client name is blocked. |
| **Review and integration** | Review every Capy PR, keep \`main\` green, resolve conflicts, keep the adapter boundary intact. | All wave PRs merged or ready for Leon with green checks. |

### Delegate to Capy AI (\`[capy-safe]\`)

Each item is independent and CI-verifiable. Do not add artificial \`blocked_by\` chains: once Infinitary has landed the T01 scaffold, the T01b interfaces/types and the T02 types, all five can run in parallel.

1. **[capy-safe] T01b fakes and contract tests.** Fake implementations for all 11 adapters and the contract suite in \`tests/adapters/\`, including registry tests. Needs: T01b interfaces and registry.
2. **[capy-safe] T07 guardrail test suite.** Edge cases: Singlish and local spelling not falsely flagged; client-name leak traps (case, punctuation, possessives, spacing, partial matches that should not trip); each platform's length limit at, just under and just over the limit; each banned word, including "transformation" used mockingly if the library supports that exception; em dash detection; TK Ong bio with and without the fictional statement; AI label missing; POFMA/election flags. Needs: T07 library.
3. **[capy-safe] T09 carousel renderer.** HTML template to PNG at 1080x1350 using headless Chromium, using dummy copy from [templates/carousel/sample-draft.json](../../templates/carousel/sample-draft.json) (6 slides), one draft per render, snapshot tests on the PNG dimensions and rendered output. Save to the fake asset store, not Drive. Needs: T01.
4. **[capy-safe] T18 history import and T19 repeat check.** T18: import past posts from CSV and JSON fixtures into HistoryPost records (in memory or fake store), idempotent on re-run. T19: a pure repeat-check function that compares a draft or take against HistoryPost records and returns the matching past post's link; a repeat fails unless marked as a re-run (\`rerun_of\`). In this wave T19 is the standalone function with fixtures only; wiring it into judge-week and produce-drafts happens later with those jobs. Needs: T02 types.
5. **[capy-safe] T14 approvals and T21 status API.** T14: approvals page and approval API that set draft status to approved (with \`approved_by\`) or rejected, backed by the fake store, not live Notion. T21: read-only GET status routes from SPEC.md backed by the fake store; \`/api/status/stats\` exposes the new StatsRecord fields and shows unavailable fields as missing, not zero. Needs: T02 types (T21 also uses T14's status fields).

## Out of scope for this wave (do not build live vendor calls)

- **T08** judge-week (Opus path not decided).
- **T11 / T12** live voice (ElevenLabs) and avatar video (HeyGen).
- **T13** produce-drafts.
- **T15** live Buffer publishing.
- **T16** live analytics pulls.
- **T22** live Telegram bot.
- Also not in this wave: T04, T05, T06, T10, T17, T20 live jobs, and any real provider under \`src/adapters/providers/<vendor>/\`.
- **Do not edit \`positioning.md\` or \`profile/leon.md\`.** Leon is redlining drafts of both.

## Rules that never bend

- Leon approves every post. Nothing posts without an approved draft (\`status: approved\`, \`approved_by\` set). No flag skips this.
- No client names or identifying client details anywhere, including tests and fixtures.
- TK Ong is fictional and his bio must say so.
- No secrets in the repo. Variable names only in \`.env.example\`.
- No paid API calls, no new paid services, no deploys in this wave.
- Keep each change to its ticket; add or update its test.

## Done criteria for the wave

- \`npm run typecheck\`, \`npm test\` and \`npm run build\` all green, locally and on CI.
- Zero hardcoded vendor keys or secrets; no network calls in tests.
- Every in-scope ticket's "Done when" / acceptance test passes.
- PRs opened cleanly against \`main\`, one per ticket (T18+T19 and T14+T21 may share a PR), each with a short summary and how to test. Infinitary reviews; merging follows Leon's normal approval.

## Escape hatch

If a task fails twice on a subtle bug, or you hit an architectural contradiction in the codebase or between this brief and SPEC.md, stop that task and tell Leon to escalate to Claude Duet (Opus 5.5), with the failing output and the exact question. Do not loop a third time. Questions about vendors, stack or positioning go to Leon via Camille; do not decide them in code.

## Open items (not blocking this wave)

Kenji's confirmations for Leon: Vercel Hobby or Pro; Granola Business or Basic; ElevenLabs Creator plan still active; judge-week via Anthropic API or offline in Claude Duet; which Telegram bot T22 reuses.
