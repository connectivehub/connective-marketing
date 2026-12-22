# Wave 3A build brief: Claude 5.6 LLM hardening, \`grade-content\` MCP grader, text pipeline, TK Ong Pilot #1

> **Finished.** This is the record of the third build wave, kept for its reasons. Work now comes from [TODO.md](../../TODO.md), and tools from [STACK.md](../../STACK.md).

**Owner:** Camille (CMO). **For:** Infinitary First Mate on project \`COM\` (connective-marketing), with Capy AI for the \`[capy-safe]\` slice. **Repo:** \`connectivehub/connective-marketing\`, base \`main\` (Wave 1 and Wave 2 fully merged). **Date:** 22 Dec 2026, 12:00 PM SGT.

Leon gave the green light to start Wave 3A. Goal: a systemized, deterministic content grader that cheap Capy \`/goal\` and \`/swarm\` workers (\`particle-1\`) can call directly to hillclimb drafts, with an optional Opus 5.6 taste gate on the survivors, all still **draft-only**. GitHub stays the shared bus: one clean, CI-green PR per slice against \`main\`, status in the PR description.

## Where \`main\` stands (checked 22 Dec 2026)

- **Wave 1 (PRs #9 to #18) and Wave 2 (PRs #19 to #26) are 100% merged on \`main\`.** No open PRs.
- **\`T09\` (Playwright 1080x1350 HTML to PNG carousel renderer) is ALREADY merged (PR #14):** \`lib/carousel/render.ts\`, \`lib/carousel/png.ts\`, \`lib/carousel/template.ts\`, \`templates/carousel/\`, \`scripts/render-carousel.ts\`, \`npm run render:carousel\`. **Do not rebuild it.**
- Already on \`main\` and to be **reused, not rewritten**:
  - \`T07\` guardrails: \`lib/guardrails/index.ts\` (\`runGuardrails\`, \`GuardrailInput\`, \`GuardrailReport\`), \`lib/guardrails/checks.ts\` (\`CheckResult\`, \`GuardrailDraft\`, \`publishedTexts\`, \`checkPolicySource\`, \`checkElectionPeriod\`, \`checkTkOngBio\`, \`checkTkOngClaims\`, \`isPolicyPost\`), \`lib/guardrails/config.ts\` (\`loadGuardrailConfig\`, \`PLATFORM_CHAR_LIMITS\`, \`BANNED_TERMS\`, \`POLICY_KEYWORDS\`, TK Ong fiction patterns), \`lib/guardrails/text.ts\`.
  - \`T18\`/\`T19\` history and repeat check: \`lib/history/repeat-check.ts\` (\`checkForRepeat\`, \`REPEAT_TEXT_SIMILARITY_THRESHOLD\`), \`lib/history/normalise.ts\` (\`textSimilarity\`), fixtures in \`tests/history/fixtures/\`.
  - LLM providers (PR #22): \`src/adapters/llm.ts\` (\`LlmAdapter\`, \`LlmRequest\` with \`tier: "cheap" | "judge"\` and optional \`jsonSchema\`, \`LlmResponse\`), \`src/adapters/providers/anthropic/llm.ts\`, \`src/adapters/providers/groq/llm.ts\`, \`src/adapters/providers/routed/llm.ts\` (\`RoutedLlmAdapter\`), \`src/adapters/providers/shared/llm.ts\` (\`VendorLlmAdapter\`), \`src/adapters/providers/fake/llm.ts\`, \`lib/llm.ts\` (\`complete\`), tests \`tests/adapters/llm-providers.test.ts\`, \`tests/adapters/llm.contract.ts\`.
  - Sources (PR #23): \`src/adapters/source.ts\` (\`SourceAdapter\`, \`SourceDoc\`), \`src/adapters/providers/granola/source.ts\`, \`src/adapters/providers/notion/source.ts\`, \`lib/sources/capture.ts\`, \`lib/sources/exclude-off-record.ts\`.
  - Approvals (PRs #18, #21): \`src/adapters/approval.ts\` (\`ApprovalAdapter\`), \`src/adapters/providers/telegram/approval.ts\` (\`TelegramApprovalAdapter\`), \`app/api/telegram/webhook/route.ts\`, \`lib/approvals/decide.ts\` (\`decideDraft\`), \`lib/approvals/takes.ts\`, \`lib/store/\` (in-memory \`RecordStore\`).
  - \`T03\` skill loader (PR #25): \`lib/skills/loader.ts\`. \`T17\` weekly report (PR #24): \`lib/analytics/weekly-report.ts\`.
  - Registry: \`src/adapters/registry.ts\` (\`getAdapters(env)\`). \`LLM_PROVIDER\` accepts \`routed\`, \`anthropic\`, \`groq\`, \`openrouter\`; \`SOURCE_PROVIDER\` accepts \`granola\`, \`notion_notes\`; \`APPROVAL_PROVIDER\` accepts \`telegram\`, \`notion\` (notion is still an unsupported stub). Unset or blank means the fake.
  - Types: \`lib/schemas/types.ts\` (\`Platform\`, \`PLATFORMS\`, \`Identity\` = \`leon\` | \`connective_labs\` | \`tk_ong\`, \`Draft\`, \`HistoryPost\`).
- **Jobs:** \`jobs/index.ts\` implements only \`ping\`. \`capture-sources\`, \`news-sweep\`, \`mine-takes\`, \`judge-week\`, \`stats-pull\`, \`weekly-report\` are still "planned" (their routes answer 501).
- **Dependencies today:** runtime \`next\`, \`react\`, \`react-dom\`; dev \`playwright\`, \`tsx\`, \`typescript\`, \`vitest\`, \`@types/*\`. **There is no \`zod\` and no MCP SDK yet.**
- CI (\`.github/workflows/ci.yml\`, Node 22): \`npm ci\`, Playwright Chromium install, \`npm run typecheck\`, \`npm test\`, \`npm run build\`.
- \`vercel.json\` has **6 cron schedules**. Vercel Pro is confirmed, so keep all six exactly as they are.
- Env var names in \`.env.example\` relevant here: \`NOTION_TOKEN\`, \`NOTION_TAKE_BANK_DB\`, \`NOTION_SOURCES_DB\`, \`NOTION_DRAFTS_DB\`, \`GRANOLA_API_KEY\`, \`CHEAP_MODEL_NAME\`, \`CHEAP_MODEL_API_KEY\`, \`ANTHROPIC_API_KEY\`, \`OPUS_MODEL_NAME\`, \`SOURCE_PROVIDER\`, \`LLM_PROVIDER\`, \`APPROVAL_PROVIDER\`, \`TELEGRAM_BOT_TOKEN\`, \`TELEGRAM_WEBHOOK_SECRET\`, \`TELEGRAM_LEON_CHAT_ID\`, \`TELEGRAM_ALLOWED_USER_IDS\`, \`GUARDRAIL_CLIENT_BLOCKLIST\`, \`ELECTION_PERIOD_START\`, \`ELECTION_PERIOD_END\`. Names only; never write a value.

## Model and compute routing

- **Infinitary** runs on Leon's **Claude 5.6 2x promo window** (until 4 Jan 2027, 8:00 AM SGT), with **Sonnet 5.6** as orchestrator and builder. It owns W3A-1, W3A-2 and W3A-3.
- Infinitary delegates tightly scoped, **CI-verifiable** slices to **Capy AI** using **\`/goal\`** (the verification bar) and **\`/swarm\`** (parallel workers), **strictly locked to free \`particle-1\`** with a **$0 spend cap**. If \`/swarm\` or \`/goal\` proposes any paid model, paid VM or paid compute, stop and raise a card instead.
- Capy owns W3A-4.
- Anthropic's changelog notes that Claude 5.6 structured outputs no longer guarantee a schema match. Code must not trust the vendor's structured output; it validates locally (W3A-1).

## First PR: commit this brief

Commit \`docs/handoff/WAVE-3A-BRIEF.md\` as the first clean docs PR (the same way Wave 2 committed its brief in PR #19), or alongside W3A-1, so GitHub stays the single source of truth.

## Slices (one focused, CI-green PR each)

### W3A-1 (Infinitary): Claude 5.6 \`LlmAdapter\` hardening

- **Validate structured output locally.** Today \`VendorLlmAdapter.complete\` in \`src/adapters/providers/shared/llm.ts\` only \`JSON.parse\`s the reply and retries once on invalid JSON (\`attempts = req.jsonSchema ? 2 : 1\`); it never checks the parsed value against \`req.jsonSchema\`. When \`req.jsonSchema\` is set, validate the parsed JSON against that schema.
  - Preferred: add \`zod\` as a runtime dependency and convert/interpret the request's JSON schema (or accept a Zod schema alongside it) so validation is a real schema parse. If a full JSON-Schema-to-Zod conversion is too heavy, a small deterministic validator for the subset of JSON Schema our callers use (\`type\`, \`properties\`, \`required\`, \`items\`, \`enum\`, \`additionalProperties\`) is acceptable; document the choice in the PR.
  - On a schema mismatch, retry within a **bounded** retry budget (keep the existing 2 attempts unless there is a clear reason to change it; never unbounded), then reject with \`AdapterException\` code \`unknown\`, naming the failing field paths but never the key or the full reply if it could carry secrets.
- **Keep Anthropic's \`output_config.format\` request path** in \`src/adapters/providers/anthropic/llm.ts\` (including \`closed()\`); it is a hint, and local validation is the guarantee. Apply the same validation to Groq replies (Groq already asks for JSON mode and puts the schema in the system message).
- **Model routing for Claude 5.6.** Keep \`cheap\` -> Groq (\`CHEAP_MODEL_NAME\`, \`CHEAP_MODEL_API_KEY\`) and \`judge\` -> Anthropic (\`OPUS_MODEL_NAME\` holds the Opus 5.6 model name for the Layer 2 taste gate and \`judge-week\`). Add **Sonnet 5.6** as a selectable Anthropic model for drafting-quality work **alongside** Groq, not replacing it:
  - Add one optional env var \`SONNET_MODEL_NAME\` to \`.env.example\` (blank default, with a comment). No model name is hardcoded.
  - Keep the \`LlmTier\` type (\`"cheap" | "judge"\`) and the \`LlmAdapter\` interface unchanged unless a change is unavoidable; if Sonnet needs its own selection, do it by configuration (for example an optional registry choice) and document it. Unset \`SONNET_MODEL_NAME\` must leave today's behaviour exactly as it is.
- \`LLM_PROVIDER\` unset or blank still resolves to the \`fake\` provider.
- Tests with stubbed \`fetch\` only: schema-valid reply, valid JSON that violates the schema then a valid retry, schema mismatch on every attempt (bounded, typed error), Groq JSON-mode 400 path still works, Sonnet selection and its unset fallback, token usage still counted across retries, key never in an error message. Existing \`runLlmContract\` and \`tests/adapters/llm-providers.test.ts\` stay green.
- Done when: local schema validation plus bounded retry is tested, \`LLM_PROVIDER\` unset is still fake, no network in tests.

### W3A-2 (Infinitary, highest priority): dedicated \`grade-content\` MCP server inside \`connective-marketing\`

Leon's requirement: \`grade-content\` is a **dedicated MCP server inside this repo**, with clean **MCP stdio**, **MCP HTTP** and **CLI** entrypoints, so Capy \`/goal\` and \`/swarm\` workers (including remote cloud VMs over HTTP) can always call the same grader directly.

**Layout (suggested; keep it inside this repo):**
- \`lib/grade/index.ts\`: the pure grading core (\`gradeContent(input, config)\`), deterministic, no network.
- \`lib/grade/signals/*.ts\`: one module per signal group below.
- \`lib/grade/rubrics/\`: per-persona / per-pilot rubric config files (JSON or TS constants), loaded by name.
- \`mcp/grade-content/stdio.ts\`, \`mcp/grade-content/http.ts\`, \`mcp/grade-content/cli.ts\`: the three entrypoints, all thin wrappers over \`lib/grade\`.
- \`package.json\` scripts, for example \`"grade:cli"\`, \`"grade:mcp:stdio"\`, \`"grade:mcp:http"\`, run with the existing \`tsx\`.
- An MCP SDK dependency (\`@modelcontextprotocol/sdk\`) is allowed if it keeps the protocol correct; otherwise implement the small JSON-RPC subset needed. Update \`package-lock.json\` and keep \`npm run build\` green (Next.js must not try to bundle a long-running MCP server into a route unless you add one deliberately).

**Tools exposed (same names and schemas on stdio and HTTP):**
- \`grade_content\`: input \`{ text, platform, identity, format?, topic?, postDate?, rubric?, history?, bio?, links?, isPolicyPost? }\`; output the structured result below.
- \`grade_batch\`: an array of the same inputs, returns results in order (for \`/swarm\` workers grading many variants).
- \`list_rubrics\`: names and versions of available rubric configs.

**Result shape (stable contract, version it with \`rubricVersion\`):**
\`\`\`
{
  rubric: string, rubricVersion: string,
  layer1: {
    score: number,              // 0-100
    passed: boolean,            // false if any hard fail
    hardFails: [{ check, reason }],
    signals: [{ id, group, weight, score, maxScore, reason }],
    fixes: [{ signal, instruction, priority }]   // concrete, actionable, deterministic
  },
  layer2?: { status: "skipped" | "graded" | "unavailable", provider, model?, score?, notes?, fixes? }
}
\`\`\`

**Layer 1 deterministic grader** (0-100 total, per-signal breakdown, hard fails, \`fixes[]\`):
1. **Guardrails (\`T07\`) as hard fails.** Call \`runGuardrails\` and map every failing \`CheckResult\` to a hard fail: \`client_name\`, \`banned_word\`, \`em_dash\`, \`platform_length\`, \`never_says\`, \`ai_label\`, \`tk_ong_bio\`, \`tk_ong_claims\`, \`policy_source\`, \`election_period\`. Load config with \`loadGuardrailConfig\` from \`GUARDRAIL_CLIENT_BLOCKLIST\`, \`ELECTION_PERIOD_START\`, \`ELECTION_PERIOD_END\`.
2. **Repeat / similarity (\`T18\`/\`T19\`).** When \`history\` is supplied, \`checkForRepeat\` failure is a hard fail (or a heavy penalty if the rubric says so); near-threshold similarity lowers the score and adds a fix ("too close to <past post>, change the angle").
3. **X algorithm ranking signals.** Encode the open-source X algorithm's published ranking signals and their relative weights systematically, with each weight in one config table that cites its source (repo file / doc name) in a comment. Signals to cover: reply-chain / conversation-starter value; retweet / share value; bookmark / save value; dwell time via hook structure (strong first line, scannable structure); author replying / reply prompt (a genuine question or invitation); **negative** weights for an external link in the main post, hashtag stuffing, and engagement-bait / spam patterns (e.g. "like if you agree", "RT if", follow-for-follow, all-caps shouting). Do not invent precise numeric weights and present them as official: record where each weight came from, and mark any weight that is our own heuristic as a heuristic.
4. **POFMA / FICA / SG election-period compliance (deterministic flags for human and legal review, not a legal opinion):** unverified government or policy claims (reuse \`POLICY_KEYWORDS\`, \`isPolicyPost\`, \`checkPolicySource\`: a policy post needs a checkable source in its notes); foreign-interference triggers (calls framed around foreign actors, foreign funding or coordinated foreign campaigns about SG politics) flagged for review; election-period blocks via \`checkElectionPeriod\` and \`ELECTION_PERIOD_START\`/\`ELECTION_PERIOD_END\`; mandatory fictional disclosure for TK Ong (\`checkTkOngBio\`, and a per-post reminder that the page bio must state he is fictional). Legal or compliance violations are **hard fails**.
5. **Anti-slop ban list:** AI cliché phrases (e.g. "in today's fast-paced world", "unlock", "game-changer", "delve", "navigate the landscape", "it's not just X, it's Y"), em-dash overuse (reuse the \`T07\` em-dash check), generic LinkedIn-bro openers ("I'm humbled to announce", "Agree?", one-word-sentence stacks), hollow buzzwords (extend \`BANNED_TERMS\` via rubric config, do not weaken \`T07\`). Keep the list in config so it can be tuned weekly.
6. **SG SME grounding:** reward concrete numbers (digits, S$, %, hours), local SME context (cashflow, GST, MOM, invoices, payroll, CPF, grants, suppliers, rent, towkay and 2nd-gen family-business operations, named heartland places), and penalise generic global advice with no local detail.
7. **Platform-native rules** per target \`x\`, \`threads\`, \`instagram\`, \`facebook\`, \`linkedin\`, \`substack\` (length from \`PLATFORM_CHAR_LIMITS\`, hashtag norms, link placement, thread/carousel structure, line breaks). Map to the existing \`Platform\` values (\`substack_notes\` and \`youtube_shorts\` may reuse the closest rules).
8. **Persona register:** for \`tk_ong\`, score against the Tan Kin Lian written register in \`skills/produce/tk-ong/language.md\` (no contractions, no exclamation marks, no emoji or hashtags in the body, one concrete number, short closer question), read through \`lib/skills/loader.ts\` or mirrored in rubric config. Read only; do not edit skill files.

Hard fail means \`layer1.passed = false\` and the total is capped (for example at 0 or at a documented ceiling) so a violating draft can never rank above a clean one. \`fixes[]\` must be deterministic and specific enough for \`particle-1\` to act on.

**Layer 2 Opus 5.6 taste gate (opt-in):**
- Runs only when explicitly requested (\`layer2: true\` or a CLI flag) **and** only on drafts that pass Layer 1 above a rubric threshold.
- Calls \`complete()\` from \`lib/llm.ts\` with \`tier: "judge"\` and a \`jsonSchema\` for the taste verdict, so it goes through the W3A-1 hardened adapter. With \`LLM_PROVIDER\` unset it uses the fake and returns \`status: "graded"\` with the fake's deterministic output or \`status: "skipped"\`; document which.
- Layer 2 can lower or annotate a score, never clear a Layer 1 hard fail.

**Entrypoints:**
- **stdio:** standard MCP over stdin/stdout; never write logs to stdout (stderr only).
- **HTTP:** MCP Streamable HTTP (or SSE if the SDK version requires it) on a configurable port, default bound to localhost. Optional bearer auth via a new optional env var \`GRADE_MCP_TOKEN\` (blank default = no auth, documented in \`.env.example\`). Remote exposure, hosting and any public URL are Kenji's call later; **do not deploy**.
- **CLI:** \`grade-content\` reads JSON from a file or stdin and prints the result JSON; exit code non-zero on hard fail (documented) so scripts can gate on it.

**Tests:** unit tests for every signal group and hard fail; contract tests that stdio, HTTP and CLI return identical results for the same input; malformed input handling; unknown rubric; Layer 2 with the fake provider and with a stubbed Anthropic \`fetch\`; no network in tests.
- Done when: all three entrypoints work from a clean checkout, Layer 1 is deterministic (same input, same output), and CI is green.

### W3A-3 (Infinitary): end-to-end text pipeline plumbing

- \`lib/pipeline/text-drafts.ts\` (suggested): \`SourceAdapter\` (Granola / Notion via \`SOURCE_PROVIDER\`) -> \`captureSources\` + \`excludeOffRecord\` -> mine takes (prompt from \`prompts/mine-takes.md\`, model via \`lib/llm.ts\`) -> draft (produce skill + persona bible via \`lib/skills/loader.ts\`) -> \`gradeContent\` (W3A-2) -> survivors queued for approval -> Nova Telegram \`ApprovalAdapter\` (\`T22\`, \`APPROVAL_PROVIDER=telegram\`) -> Notion approval queue.
- The Notion approval queue writes to the in-memory \`RecordStore\` (\`lib/store/\`) or a fake in this wave; **no live Notion writes**. Drafts enter with \`status: "draft"\` and only \`decideDraft\` (Leon) can approve.
- Drafts that hard-fail grading are recorded with their reasons and never sent for approval.
- Every provider unset means fake. No cron changes: leave the six \`vercel.json\` schedules and the "planned" job list in \`jobs/index.ts\` alone unless wiring a job is trivial and keeps its route returning the same thing when providers are fake; prefer a library function plus a test.
- Tests: full run on fakes with invented fixtures (no client names), off-record notes excluded, hard-failed drafts not queued, approval prompt sent through the fake/stubbed Telegram adapter only, nothing marked approved.
- Done when: one command or test runs the whole text loop on fakes, zero live vendor calls, zero publishing.

### W3A-4 (Capy \`/goal\` + \`/swarm\`, free \`particle-1\`, $0 cap) \`[capy-safe]\`: TK Ong ("Kopi and Cashflow") Pilot #1 rubric config + 50-post labelled golden eval + \`grade-content\` MCP contract tests

Start after W3A-2 merges (the rubric and eval need the grader's config and result contract). If W3A-2 is not merged yet, Capy may draft the 50-post fixture and labels first, in the documented input shape.
- **Rubric config** \`lib/grade/rubrics/tk-ong-pilot-1.*\`: weekly mix **5 useful + 1 divisive + max 1 AI post per week**; Tan Kin Lian written register (\`skills/produce/tk-ong/language.md\`, Text section); fictional disclosure required (bio must state fictional); strict POFMA / FICA / election-period rules from \`skills/produce/tk-ong/bible.md\` (never parties, ministers or named officials, elections, race or religion; opinions labelled as his view; factual claims checkable); per-platform formats from \`skills/produce/tk-ong/platforms/\`. Policy or divisive posts stay blocked from any approval queue until Leon approves that category.
- **50-post labelled golden eval fixture** \`tests/grade/fixtures/tk-ong-golden-50.json\`: invented posts only, no client names, labelled \`great\` (good SG SME posts in TK Ong's register), \`slop\` (AI-sounding posts) or \`violation\` (POFMA / FICA / guardrail edge cases, including missing fictional disclosure and election-period policy posts), with \`platform\` and expected outcome.
- **Regression tests:** \`grade-content\` ranks every \`great\` above every \`slop\` (or at least the mean \`great\` score clearly above mean \`slop\`, with a documented margin), and every \`violation\` is a hard fail. Results are deterministic across runs.
- **MCP edge-case contract tests:** empty text, over-length text, unknown platform or rubric, malformed JSON, batch with mixed valid/invalid items, stdio/HTTP/CLI parity.
- Capy \`/goal\` bar: \`npm run typecheck\`, \`npm test\` and \`npm run build\` green; clean PR against \`main\`; no network; \`positioning.md\` and \`profile/leon.md\` untouched.

Suggested order: commit this brief -> **W3A-1** and **W3A-2** first (W3A-2 is the highest priority; W3A-1 can run in parallel since it touches different files) -> **W3A-3** after W3A-2 -> **W3A-4** (Capy) after W3A-2. Rebase each PR on the latest \`main\` before opening it, since W3A-2 and W3A-3 may both touch \`package.json\`.

## Strict guardrails

- **Draft-only. $0 live spend. Zero live vendor API calls. Zero deploys. No live publishing. No new social accounts.**
- **Do NOT touch \`positioning.md\` or \`profile/leon.md\`** (waiting on Leon's interview).
- Keep the existing \`vercel.json\` 6-cron schedule intact (Vercel Pro confirmed).
- Use only existing \`.env.example\` var names. Any new optional env var (for example \`SONNET_MODEL_NAME\`, \`GRADE_MCP_TOKEN\`) must be added to \`.env.example\` with a safe blank default and a comment. Names only, never values.
- All tests stub \`fetch\`; no real external API calls in CI. No secrets in the repo, briefs, logs, PR text or test output.
- Leon approves every post. Nothing posts without an approved draft. No client names or identifying client details anywhere, including fixtures.
- TK Ong is fictional and his bio must say so.
- **Never run a global \`taskkill\` on \`node.exe\`.** Stop only the specific child PID your task spawned.
- Keep each change to its slice; add or update its tests.

## Out of scope for Wave 3A

- Buffer \`PublisherAdapter\`, \`AnalyticsAdapter\` real providers, Remotion / fal.ai media, and any carousel work (\`T09\` is already merged).
- Live jobs that need positioning text or Leon's sign-off (\`T06\`, \`T08\`, \`T13\`, \`T15\`, \`T16\`).
- Hosting or publicly exposing the \`grade-content\` HTTP endpoint (Kenji decides later).
- Any live call to Anthropic, Groq, Granola, Notion, Telegram or ElevenLabs.

## Done criteria for the wave

- \`npm run typecheck\`, \`npm test\` and \`npm run build\` green locally and on CI for every PR.
- \`grade-content\` reachable over MCP stdio, MCP HTTP and CLI with identical results.
- \`LLM_PROVIDER\` and every other \`*_PROVIDER\` unset still means fake.
- One clean PR per slice against \`main\`, with a short summary and how to test.
- Camille reviews and merges clean, CI-verified, non-breaking PRs quietly; anything touching publishing, spend, new accounts, positioning or policy posts waits for Leon.

## When to stop and raise a card

- Spending cap reached, Capy asking for paid compute or a paid model, or a secret/env value needed to proceed.
- A slice fails twice on a subtle bug or hits an architectural contradiction: stop that slice and suggest escalating to Claude Duet (Opus 5.6), with the failing output and the exact question.
- Vendor, hosting or positioning questions go to Camille; do not decide them in code.
