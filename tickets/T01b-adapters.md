# T01b: Provider adapter layer (interfaces, registry, fakes, contract tests)

**Status:** removed 25 Dec 2026 with the server. It was: done (#11, #15). The live tool choices now live in [STACK.md](../STACK.md).
**Status:** done (#11, #15). The live tool choices now live in [STACK.md](../STACK.md).
**Status:** done (#11, #15). The live tool choices now live in [STACK.md](../STACK.md).
**Needs:** T01
**Done when:** Every adapter interface and its fake implementation exist; the registry picks providers from env and defaults to fakes; the contract test suite passes against every fake; no vendor SDK or HTTP call exists anywhere in the repo; `npm run typecheck`, `npm test` and `npm run build` are green.

Source: Kenji (CTO) swappable stack decision for `connectivehub/connective-marketing` @ `c63f2b6`. This ticket is stack-agnostic: it defines the seams only. Live vendor implementations come in later tickets (T04, T05, T08 to T13, T15, T16, T22) and are **out of scope** here.

## Why

SPEC.md puts vendor code in `lib/` (`lib/elevenlabs`, `lib/heygen`, `lib/scheduler`), which binds every job to one vendor. With this layer, every job imports only from `src/adapters/*`. Swapping a vendor later means adding a provider folder and changing one env var.

## Rules

- Jobs and routes import only from `src/adapters/*` (interfaces, types, registry). They never import a provider.
- Vendor SDKs and HTTP calls live only inside `src/adapters/providers/<vendor>/`. In this wave that folder holds only fakes.
- Provider selection is env-driven in `registry.ts`.
- Every adapter exposes `readonly name: string` and never throws vendor-specific error types; failures come back as `AdapterError` (returned or wrapped in a typed `AdapterException`).
- No secrets in code or commits. `.env.example` holds variable names only.
- No client names or identifying client details anywhere, including fixtures.
- Nothing posts without an approved draft (`status: approved`, `approved_by` set). No flag skips this. The `PublisherAdapter` interface does not relax this; the publish job (T15, later) checks approval before calling it.

## Files

```
src/adapters/
  types.ts          shared types (Platform, Persona, MediaRef, AdapterError)
  source.ts         SourceAdapter
  research.ts       ResearchAdapter
  llm.ts            LlmAdapter
  image.ts          ImageAdapter
  voice.ts          VoiceAdapter
  transcription.ts  TranscriptionAdapter
  video.ts          VideoAdapter
  asset-store.ts    AssetStoreAdapter
  publisher.ts      PublisherAdapter
  approval.ts       ApprovalAdapter
  analytics.ts      AnalyticsAdapter, PostMetrics, AttributionRecord
  registry.ts       getAdapters(env)
  providers/fake/   one fake per adapter (in-memory, deterministic)
tests/adapters/     contract tests, one file per adapter, run against fakes
```

## Shared types

```ts
// src/adapters/types.ts
export type Platform = "linkedin" | "x" | "instagram" | "threads" | "facebook" | "youtube_shorts" | "substack" | "substack_notes";
export type Persona = "leon" | "connective_labs" | "tk_ong" | "groundlevel";
export interface MediaRef { url: string; mime: string; kind: "image" | "video" | "audio"; bytes?: number }
export interface AdapterError { provider: string; code: "auth" | "rate_limit" | "invalid_input" | "unsupported" | "transient" | "unknown"; message: string; retryable: boolean }
```

## Interfaces (Kenji's spec, copied verbatim apart from file placement)

```ts
// src/adapters/source.ts  (call notes: Granola, Notion meeting notes)
export interface SourceDoc { id: string; startedAt: string; title?: string; transcript: string; speakers?: string[]; offRecord?: boolean }
export interface SourceAdapter { readonly name: string; listSince(sinceIso: string): Promise<SourceDoc[]>; get(id: string): Promise<SourceDoc> }

// src/adapters/research.ts  (news / heat / peer study)
export interface ResearchQuery { query: string; country?: string; sinceIso?: string; domains?: string[]; maxResults?: number }
export interface ResearchItem { url: string; title: string; publishedAt?: string; snippet?: string; source: string; engagement?: number }
export interface ResearchAdapter { readonly name: string; search(q: ResearchQuery): Promise<ResearchItem[]>; fetchText?(url: string): Promise<string> }

// src/adapters/llm.ts
export type LlmTier = "cheap" | "judge";
export interface LlmRequest { tier: LlmTier; system?: string; prompt: string; jsonSchema?: object; maxTokens?: number }
export interface LlmResponse { text: string; json?: unknown; provider: string; model: string; inputTokens?: number; outputTokens?: number }
export interface LlmAdapter { readonly name: string; complete(req: LlmRequest): Promise<LlmResponse> }

// src/adapters/image.ts  (carousel render, stock, generated)
export interface ImageRequest { kind: "carousel_slide" | "stock" | "generated"; template?: string; slots?: Record<string, string>; query?: string; prompt?: string; width: number; height: number }
export interface ImageResult { media: MediaRef; credit?: string; aiGenerated: boolean; provider: string }
export interface ImageAdapter { readonly name: string; render(req: ImageRequest): Promise<ImageResult> }

// src/adapters/voice.ts
export interface VoiceRequest { text: string; voiceId: string; persona: Persona; language?: "en" | "zh"; format?: "mp3" }
export interface VoiceResult { media: MediaRef; durationSec?: number; aiGenerated: true; provider: string }
export interface VoiceAdapter { readonly name: string; synthesize(req: VoiceRequest): Promise<VoiceResult>; listVoices?(): Promise<{ id: string; name: string }[]> }

// src/adapters/transcription.ts  (Kenji's report put this in voice.ts; split out here to match the file list)
export interface TranscriptionAdapter { readonly name: string; transcribe(audio: MediaRef, opts?: { language?: string }): Promise<{ text: string }> }

// src/adapters/video.ts  (avatar, programmatic, generative). Long jobs are async.
export interface VideoRequest { kind: "avatar" | "programmatic" | "generative"; persona: Persona; audio?: MediaRef; avatarId?: string; script?: string; slides?: MediaRef[]; prompt?: string; aspect: "9:16" | "1:1" | "4:5"; captions?: boolean }
export interface VideoJob { provider: string; jobId: string; status: "queued" | "running" | "done" | "failed"; media?: MediaRef; aiGenerated: boolean; error?: AdapterError }
export interface VideoAdapter { readonly name: string; submit(req: VideoRequest): Promise<VideoJob>; poll(jobId: string): Promise<VideoJob> }

// src/adapters/asset-store.ts  (Kenji's report names this file assets.ts)
export interface AssetStoreAdapter { readonly name: string; put(path: string, data: Uint8Array, mime: string): Promise<MediaRef>; getPublicUrl(ref: MediaRef): Promise<string> } // publishers need a fetchable URL

// src/adapters/publisher.ts
export interface PublishRequest { draftId: string; persona: Persona; platform: Platform; channelId: string; text: string; title?: string; media: MediaRef[]; scheduledFor?: string; aiLabel: boolean; firstComment?: string; idempotencyKey: string }
export type PublishResult =
  | { status: "scheduled" | "published"; providerPostId: string; scheduledFor?: string }
  | { status: "manual_required"; reason: string; handoff: { text: string; media: MediaRef[] } } // Substack articles
  | { status: "failed"; error: AdapterError };
export interface PublisherAdapter {
  readonly name: string;
  capabilities(): Record<Platform, { autoPublish: boolean; notes?: string }>;
  schedule(req: PublishRequest): Promise<PublishResult>;
  status(providerPostId: string): Promise<"scheduled" | "published" | "failed" | "unknown">;
  cancel(providerPostId: string): Promise<void>;
  queueDepth(): Promise<{ channelId: string; scheduled: number; limit?: number }[]>;
}

// src/adapters/approval.ts  (Telegram primary, Notion view backup)
export type ApprovalKind = "take_keep_kill" | "news_interview" | "batch";
export interface ApprovalPrompt { kind: ApprovalKind; refId: string; text: string; options?: { id: string; label: string }[]; media?: MediaRef[] }
export interface ApprovalEvent { kind: ApprovalKind; refId: string; action: "keep" | "kill" | "edit" | "approve_all" | "reject" | "choose" | "voice_answer"; value?: string; voice?: MediaRef; actorId: string; at: string }
export interface ApprovalAdapter { readonly name: string; send(p: ApprovalPrompt): Promise<{ messageId: string }>; parseInbound(payload: unknown, headers: Record<string, string>): Promise<ApprovalEvent | null>; isAuthorized(actorId: string): boolean }

// src/adapters/analytics.ts
export interface AnalyticsQuery { persona?: Persona; platform?: Platform; channelIds?: string[]; since: string; until: string }
export interface PostMetrics {
  draftId?: string; providerPostId: string; postUrl?: string;
  persona: Persona; platform: Platform; topic?: string; capturedAt: string;
  impressions?: number; views?: number; reach?: number;
  likes?: number; comments?: number; replies?: number; shares?: number; reposts?: number; saves?: number;
  clicks?: number; profileVisits?: number; followers?: number; followerDelta?: number;
  inboundLeads?: number;                       // never from social APIs; from attribution
  source: "aggregator" | "platform_api" | "csv_import" | "manual" | "attribution";
  missing: (keyof PostMetrics)[];               // fields this platform/source cannot supply
}
export interface AttributionRecord { persona?: Persona; topic?: string; platform?: Platform; utmCampaign?: string; profileVisits?: number; siteSessions?: number; inboundLeads?: number; capturedAt: string; source: "posthog" | "form" | "manual" }
export interface AnalyticsAdapter {
  readonly name: string;
  supportedFields(platform: Platform): (keyof PostMetrics)[];
  pullPostMetrics(q: AnalyticsQuery): Promise<PostMetrics[]>;
  pullAccountMetrics?(q: AnalyticsQuery): Promise<{ persona: Persona; platform: Platform; followers: number; profileVisits?: number; capturedAt: string }[]>;
  importCsv?(platform: Platform, csv: string): Promise<PostMetrics[]>; // Substack
}
```

## Registry

Kenji's registry, adapted for this wave: every slot accepts `"fake"`, and an **unset** provider resolves to `fake` so local dev, tests and CI never need keys or network. The real provider names and Kenji's production defaults are registered now, but map to a stub that throws a clear `AdapterError` with `code: "unsupported"` ("provider X not implemented yet"). A later ticket replaces each stub with the real provider; the registry shape does not change.

```ts
// src/adapters/registry.ts (shape)
import type { SourceAdapter } from "./source"; /* ...other imports */

export interface Adapters {
  source: SourceAdapter; research: ResearchAdapter; llm: LlmAdapter; image: ImageAdapter;
  voice: VoiceAdapter; stt: TranscriptionAdapter; video: VideoAdapter; assets: AssetStoreAdapter;
  publisher: PublisherAdapter; approval: ApprovalAdapter; analytics: AnalyticsAdapter[];
}

export function getAdapters(env: Record<string, string | undefined> = process.env): Adapters { /* see table */ }
```

| Slot | Env var | Accepted values (production default in bold, Kenji) | This wave |
| --- | --- | --- | --- |
| source | `SOURCE_PROVIDER` | fake, granola, **notion_notes** | fake; others unsupported stub |
| research | `RESEARCH_PROVIDER` | fake, perplexity_search, **rss**, exa, apify | fake; others unsupported stub |
| llm | `LLM_PROVIDER` | fake, anthropic, **groq**, openrouter | fake; others unsupported stub |
| image | `IMAGE_PROVIDER` | fake, **html_chromium**, unsplash, fal | fake; `html_chromium` may point at the T09 renderer once it lands |
| voice | `VOICE_PROVIDER` | fake, **elevenlabs**, fish, cartesia | fake; others unsupported stub |
| stt | `STT_PROVIDER` | fake, **elevenlabs**, fish | fake; others unsupported stub |
| video | `VIDEO_PROVIDER` | fake, **heygen**, remotion, fal | fake; others unsupported stub |
| assets | `ASSET_PROVIDER` | fake, **drive** | fake; drive unsupported stub |
| publisher | `PUBLISHER_PROVIDER` | fake, **buffer**, zernio, postiz, manual | fake; others unsupported stub |
| approval | `APPROVAL_PROVIDER` | fake, **telegram**, notion | fake; others unsupported stub |
| analytics | `ANALYTICS_PROVIDERS` (comma-separated list) | fake, **buffer**, meta, linkedin, youtube, substack_csv, attribution | fake; others unsupported stub |

Registry behaviour:
- Unknown provider name: throw `Unknown provider "<name>" for <ENV_VAR>`.
- `analytics` is a list: split `ANALYTICS_PROVIDERS` on commas, trim, and look each name up in a small map. Default `["fake"]` in this wave (Kenji's production default is `buffer`).
- Vendor keys keep per-vendor names (`BUFFER_API_KEY`, `ELEVENLABS_API_KEY`, ...). Add the new provider env names above to `.env.example` as names only.

## Fake implementations (local dev and tests)

One fake per adapter in `src/adapters/providers/fake/`. Each fake:
- is in-memory and deterministic (no clock drift: accept an injected clock or fixed timestamps; no randomness);
- records its calls so tests can assert on them (`calls` array or similar);
- can be seeded with fixture data and can be told to fail with a given `AdapterError`;
- makes no network calls and reads no secrets.

Fake-specific behaviour to cover:
- **fake publisher:** same `idempotencyKey` twice returns the same `providerPostId`; `platform: "substack"` returns `manual_required` with the drafted text and media in `handoff`; `capabilities()` marks `substack` as `autoPublish: false`.
- **fake video:** `submit` returns `queued`; `poll` moves `queued` to `running` to `done` across calls.
- **fake approval:** `parseInbound` returns an event only for a valid payload; `isAuthorized` is true only for a configured test actor id.
- **fake analytics:** returns metrics with `source` set and `missing` listing fields the simulated platform cannot supply; never reports an unavailable field as `0`.
- **fake asset store:** `put` stores bytes in memory; `getPublicUrl` returns a stable `memory://` style URL.

## Contract test suite

`tests/adapters/<adapter>.contract.ts` exports a function `runXContract(makeAdapter)` that asserts the behaviour every implementation of that interface must share. In this wave it runs against the fakes. Later, a real provider reuses the same contract function with recorded fixtures or a sandbox, without rewriting tests.

Minimum contract checks:
- `name` is a non-empty string.
- Happy path returns the documented shape.
- Invalid input yields `AdapterError` with `code: "invalid_input"` (or rejects with the typed wrapper), never a raw vendor error.
- Failures are reported as `AdapterError` with a correct `retryable` flag.
- Idempotency where the interface implies it (publisher `idempotencyKey`, asset `put` to the same path).
- Registry: unset env gives fakes; unknown name throws; `ANALYTICS_PROVIDERS` list parsing; selecting a not-yet-implemented real provider gives `unsupported`.
- No test performs a network call (fail the test run if `fetch` is called, e.g. by stubbing global `fetch` to throw).

## Acceptance

- [ ] All files under `src/adapters/` exist with the interfaces above.
- [ ] Fakes exist for all 11 adapters.
- [ ] Registry behaves as in the table.
- [ ] Contract tests pass against every fake.
- [ ] `npm run typecheck`, `npm test`, `npm run build` green.
- [ ] No vendor SDK dependency added; no secret or key value in the repo.

## Out of scope

Live Granola, Notion, RSS, Perplexity, Groq, Anthropic, Chromium-as-adapter wiring beyond T09, ElevenLabs, Fish, Cartesia, HeyGen, Remotion, fal, Drive, Buffer, Telegram. Those belong to later tickets after Leon confirms the stack.
