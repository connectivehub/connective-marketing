# Wave 2 overnight build brief: real provider adapters + Capy slices

> **Finished.** This is the record of the second build wave, kept for its reasons. Work now comes from [TODO.md](../../TODO.md), and tools from [STACK.md](../../STACK.md).

**Owner:** Camille (CMO). **For:** Infinitary First Mate on project `COM` (connective-marketing), with Capy AI for the `[capy-safe]` slices. **Repo:** `connectivehub/connective-marketing`, base `main` @ `e13277a` (Wave 1 fully merged: PRs #10 to #18). **Date:** 21 Dec 2026, 10:40 PM SGT.

Leon asked to keep Infinitary going overnight. Wave 2 adds the **real provider adapters behind the Wave 1 adapter boundary**, now that the stack is confirmed. GitHub stays the shared bus: one PR per task against `main`, status in the PR description.

## Stack confirmed by Leon (21 Dec 2026)

| Item | Decision | Effect on Wave 2 |
| --- | --- | --- |
| Vercel | **Pro** | The six cron schedules in `vercel.json` are supported. Keep `vercel.json` and the deploy config as they are and Vercel-ready. **No live deploy is required** until env vars are added in Vercel. |
| Granola | **Business** (until 19 Jun 2027) | Build `GranolaSourceAdapter`; keep `NotionSourceAdapter` as the fallback behind `SourceAdapter`. |
| ElevenLabs | **Active** (10k credits/month) | Build `ElevenLabsVoiceAdapter`. Voice IDs for Leon and TK Ong are chosen later; read them from env only. |
| Telegram (T22) | **Dedicated Nova Telegram bot** (not LENS) | Build the Telegram approval adapter and webhook route. Update the `.env.example` TODO comment that asks which bot to reuse: it is the dedicated Nova bot. |
| judge-week (T08) | Anthropic API recommended (Leon has not confirmed yet) | Build `AnthropicLlmAdapter` and `GroqLlmAdapter` behind `LlmAdapter`, so the choice stays swappable by env. |

## Read first

- [docs/handoff/STARTER-BRIEF.md](STARTER-BRIEF.md): Wave 1 conventions and rules.
- [tickets/T01b-adapters.md](../../tickets/T01b-adapters.md): adapter interfaces, registry, error model.
- Existing code: `src/adapters/*.ts` (interfaces), `src/adapters/registry.ts`, `src/adapters/providers/fake/*`, `src/adapters/unsupported.ts`, `tests/adapters/*.contract.ts`, `tests/adapters/support.ts` (`useNoNetwork`), `lib/approvals/decide.ts`, `lib/cron-auth.ts`, `lib/bearer-auth.ts`.
- Tickets: [T04](../../tickets/T04-capture-sources-job.md), [T11](../../tickets/T11-elevenlabs-voice-job.md), [T17](../../tickets/T17-weekly-report-job.md), [T22](../../tickets/T22-telegram-approvals.md), [T03](../../tickets/T03-skill-files.md).

## Conventions Wave 1 established (keep them)

- Real providers live in `src/adapters/providers/<vendor>/` and implement the existing interface unchanged. `registry.ts` picks them by the `*_PROVIDER` env var; unset or blank still means the fake.
- Failures reject with `AdapterException` carrying a typed `AdapterError` (`auth`, `rate_limit`, `invalid_input`, `unsupported`, `transient`, `unknown`). No raw vendor error escapes.
- Tests: Vitest, contract suites in `tests/adapters/`. Checks: `npm run typecheck`, `npm test`, `npm run build`.
- No new runtime dependencies unless clearly needed; prefer plain `fetch`.

## Env var names (use the names already in `.env.example`)

- Voice: `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_LEON`, `ELEVENLABS_VOICE_TKONG`.
- Telegram: `TELEGRAM_BOT_TOKEN` (will hold the dedicated Nova bot token), `TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_LEON_CHAT_ID`. A multi-user allowlist may add `TELEGRAM_ALLOWED_USER_IDS` (comma separated); if unset, fall back to `TELEGRAM_LEON_CHAT_ID`.
- Sources: `SOURCE_PROVIDER` accepts `granola` and `notion_notes` (existing registry names). Keys: `GRANOLA_API_KEY`, `NOTION_TOKEN`.
- LLM: `ANTHROPIC_API_KEY`, `OPUS_MODEL_NAME`, `CHEAP_MODEL_NAME`, `CHEAP_MODEL_API_KEY`.

Names only. Never write, print, log or commit a value.

## Infinitary owns (Wave 2 core)

### W2-A. `ElevenLabsVoiceAdapter` (T11 adapter plumbing)
- `src/adapters/providers/elevenlabs/voice.ts`, `VOICE_PROVIDER=elevenlabs`, wired into `registry.ts` in place of the unsupported stub.
- Calls the ElevenLabs text-to-speech endpoint with header `xi-api-key` read from `ELEVENLABS_API_KEY`. Returns `VoiceResult` with `aiGenerated: true` and `provider: "elevenlabs"`. `listVoices` optional.
- Missing key or 401/403 -> `auth` (not retryable); 429 -> `rate_limit` (retryable); 5xx/network -> `transient`; empty text or voiceId -> `invalid_input`.
- Where audio bytes go (in-memory `data:` URL, temp file, or asset store) must be a small, documented choice; do not upload anywhere.
- Tests with stubbed `fetch` only: happy path, each error mapping, header sent, no key in any error message. Run the existing `runVoiceContract` against the adapter with stubbed `fetch`.
- Done when: `VOICE_PROVIDER=elevenlabs` resolves to the real adapter, tests green, no network in tests.

### W2-B. `TelegramApprovalAdapter` + T22 Nova webhook route
- `src/adapters/providers/telegram/approval.ts`, `APPROVAL_PROVIDER=telegram`, wired into `registry.ts`.
- `send` posts an approval prompt with inline buttons (Keep, Kill, Edit; news options; Approve all / Reject) via the Bot API using `TELEGRAM_BOT_TOKEN`, to the allowed chat.
- `parseInbound` checks the `X-Telegram-Bot-Api-Secret-Token` header against `TELEGRAM_WEBHOOK_SECRET` (constant-time compare) and maps callback queries/messages to `ApprovalEvent`.
- `isAuthorized`: strict allowlist from `TELEGRAM_ALLOWED_USER_IDS` or `TELEGRAM_LEON_CHAT_ID`. Empty allowlist means nobody is authorized.
- Route `app/api/telegram/webhook/route.ts` (SPEC names `app/api/telegram/`): rejects a bad/missing secret with 401; an unauthorized sender gets 200 with **no state change**; a Keep tap on a draft goes through the existing approval logic in `lib/approvals/` so the same fields are written as the approvals page; Kill records the reason when given. Voice notes: fetch the file reference (`getFile`) through an injectable hook and hand off to `TranscriptionAdapter` (fake by default); saving the transcript as text in the Take Bank can be a stubbed store in this wave.
- Telegram never publishes anything. Approval only changes draft/take status.
- Tests with stubbed `fetch`: secret check, allowlist (allowed, other chat, empty allowlist), Keep, Kill, malformed payload, voice-note hook called. **Zero live bot calls.**
- Done when: ticket T22 acceptance behaviour holds in tests: "A Keep tap sets the take to kept; a message from any other chat ID changes nothing; a voice note is saved as text in the Take Bank" (Take Bank write may target the in-memory/fake store this wave).

### W2-C. `GranolaSourceAdapter` + `NotionSourceAdapter` fallback (T04 capture-sources plumbing)
- `src/adapters/providers/granola/source.ts` and `src/adapters/providers/notion/source.ts`, selected by `SOURCE_PROVIDER=granola` or `SOURCE_PROVIDER=notion_notes`, wired into `registry.ts`.
- Map vendor notes to `SourceDoc` (`id`, `startedAt`, `title`, `transcript`, `speakers`, `offRecord`). Keep `offRecord` on the doc (contract requires it); add a small pure helper (e.g. `lib/sources/exclude-off-record.ts`) that the future capture-sources job uses to drop off-record docs before saving.
- Optional: a pure, idempotent capture helper that turns `SourceDoc[]` into source records keyed by source id, so "two runs on the same notes create each source once" is testable without Notion. Do not write to live Notion.
- Tests with stubbed `fetch` and invented fixtures (no client names): run `runSourceContract`, pagination if the API pages, error mapping, off-record helper.
- Done when: both providers resolve from the registry, contract passes, off-record helper tested.

### W2-D. `AnthropicLlmAdapter` + `GroqLlmAdapter` (LlmAdapter providers)
- `src/adapters/providers/anthropic/llm.ts` and `src/adapters/providers/groq/llm.ts`, wired into `registry.ts` for `LLM_PROVIDER=anthropic|groq` (and `openrouter` may reuse the Groq/OpenAI-compatible shape if trivial).
- Tier routing: `cheap` -> Groq (model from `CHEAP_MODEL_NAME`, key `CHEAP_MODEL_API_KEY`); `judge` -> Anthropic (model from `OPUS_MODEL_NAME`, key `ANTHROPIC_API_KEY`). If the registry can only hold one LLM provider, add a small router adapter (e.g. `LLM_PROVIDER=routed`) that picks by `req.tier`; document the choice in the PR.
- JSON: when `jsonSchema` is set, request structured output, parse it, and on invalid JSON retry once then fail with `unknown` (not retryable beyond that). Record `inputTokens`/`outputTokens` from the response and accumulate usage per call in a returned/inspectable counter so cost can be tracked later.
- Make `lib/llm.ts` delegate to the registry adapter (it currently throws), keeping its exported types.
- Tests with stubbed `fetch`: tier routing, JSON parse success/failure, token usage captured, error mapping, key never logged. Run `runLlmContract`.
- Done when: providers resolve, routing tested, no network in tests.

Suggested order: W2-A and W2-B first (Leon asked for voice and Telegram), then W2-D, then W2-C. They touch `registry.ts`, so rebase each on latest `main` before opening its PR.

## Delegate to Capy AI (`[capy-safe]`)

Run these with Capy **`/goal`** (the verification bar below) and **`/swarm`** locked to free **Particle 1** with a **$0 spend cap**. If `/swarm` proposes any paid cloud VM or paid model, stop and raise a card instead. Each slice is independent.

1. **[capy-safe] T17 weekly report formatter.** `lib/analytics/weekly-report.ts`: pure, deterministic function that takes `PostMetrics[]` (plus optional attribution records and the scheduled queue) and returns a report grouped per persona, topic and platform: totals for replies, shares, saves, reach, profile visits, inbound leads; top and bottom posts; a `missing[]` gap list per group (unavailable fields shown as missing, never as 0); and a flag when the scheduled queue holds less than 14 days of posts. Markdown output is fine. Tests with invented fixtures. Needs: nothing beyond Wave 1.
2. **[capy-safe] T03 skill loader.** `lib/skills/loader.ts`: reads `skills/**/*.md` and `skills/router.md` from the repo, returns path, front-matter-free body and headings, resolves a stage/persona to its skill and bible files. Read-only, no network. Tests against the real `skills/` tree (reading only; do not edit skill files).
3. **[capy-safe] Wave 2 contract test suites.** Once each real adapter lands, extend `tests/adapters/` so the ElevenLabs, Telegram, Granola, Notion and LLM providers run the shared contract suites with stubbed `fetch`, plus edge cases (timeouts, malformed vendor JSON, empty lists). Coordinate with Infinitary so this starts after the matching adapter PR merges.

Capy `/goal` bar for every slice: `npm run typecheck`, `npm test` and `npm run build` green; clean PR against `main`; `positioning.md`, `profile/leon.md` and live vendor/paid-API work untouched; no network in tests.

## Out of scope for Wave 2

- Live jobs that need positioning text or Leon's sign-off: T06 mine-takes and T08 judge-week logic (only the LLM adapters are built), T13 produce-drafts, T15 publishing, T16 live analytics pulls.
- Any live call to ElevenLabs, Telegram, Granola, Notion, Anthropic, Groq or OpenRouter from code paths that run in tests or CI.
- Setting the Telegram webhook, adding Vercel env vars, deploying, creating Notion databases, creating voice clones.
- **Do not edit `positioning.md` or `profile/leon.md`.** Leon does his positioning interview tomorrow.

## Rules that never bend

- Leon approves every post. Nothing posts without an approved draft (`status: approved`, `approved_by` set). No flag skips this.
- No client names or identifying client details anywhere, including tests and fixtures.
- TK Ong is fictional and his bio must say so.
- No secrets in the repo, briefs, logs, PR text or test output. Variable names only.
- Zero live publishing, zero paid third-party spend, zero live Notion DB creation.
- All tests mock/stub `fetch`; no real external API calls in CI.
- **Never run a global `taskkill` on `node.exe`.** Stop only the specific child PID your task spawned.
- Keep each change to its task; add or update its test.

## Done criteria for the wave

- `npm run typecheck`, `npm test` and `npm run build` green locally and on CI for every PR.
- Registry resolves each new provider by env; unset still means fake.
- One clean PR per task against `main`, with a short summary and how to test.
- Camille reviews and merges clean, CI-verified, non-breaking PRs; anything touching publishing, spend, new accounts, positioning or policy posts waits for Leon.

## When to stop and raise a card

- Spending cap reached, Capy asking for paid compute, or a secret/env value needed to proceed.
- A task fails twice on a subtle bug or hits an architectural contradiction: stop that task and suggest escalating to Claude Duet (Opus 5.5), with the failing output and the exact question.
- Vendor or positioning questions go to Camille; do not decide them in code.
