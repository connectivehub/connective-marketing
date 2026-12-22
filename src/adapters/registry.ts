import type { AnalyticsAdapter } from "./analytics";
import type { ApprovalAdapter } from "./approval";
import type { AssetStoreAdapter } from "./asset-store";
import type { ImageAdapter } from "./image";
import type { LlmAdapter } from "./llm";
import type { PublisherAdapter } from "./publisher";
import type { ResearchAdapter } from "./research";
import type { SourceAdapter } from "./source";
import type { TranscriptionAdapter } from "./transcription";
import type { VideoAdapter } from "./video";
import type { VoiceAdapter } from "./voice";
import { FakeAnalyticsAdapter } from "./providers/fake/analytics";
import { FakeApprovalAdapter } from "./providers/fake/approval";
import { TelegramApprovalAdapter } from "./providers/telegram/approval";
import { FakeAssetStoreAdapter } from "./providers/fake/asset-store";
import { FakeImageAdapter } from "./providers/fake/image";
import { UnsplashImageAdapter } from "./providers/unsplash/image";
import { PexelsImageAdapter } from "./providers/pexels/image";
import { FakeLlmAdapter } from "./providers/fake/llm";
import { AnthropicLlmAdapter } from "./providers/anthropic/llm";
import { GroqLlmAdapter } from "./providers/groq/llm";
import { RoutedLlmAdapter } from "./providers/routed/llm";
import { FakePublisherAdapter } from "./providers/fake/publisher";
import { FakeResearchAdapter } from "./providers/fake/research";
import { RssResearchAdapter } from "./providers/rss/research";
import { FakeSourceAdapter } from "./providers/fake/source";
import { GranolaSourceAdapter } from "./providers/granola/source";
import { NotionSourceAdapter } from "./providers/notion/source";
import { FakeTranscriptionAdapter } from "./providers/fake/transcription";
import { FakeVideoAdapter } from "./providers/fake/video";
import { FakeVoiceAdapter } from "./providers/fake/voice";
import { ElevenLabsVoiceAdapter } from "./providers/elevenlabs/voice";
import {
  unsupportedAnalytics,
  unsupportedApproval,
  unsupportedAssetStore,
  unsupportedImage,
  unsupportedLlm,
  unsupportedPublisher,
  unsupportedResearch,
  unsupportedSource,
  unsupportedTranscription,
  unsupportedVideo,
  unsupportedVoice,
} from "./unsupported";

export interface Adapters {
  source: SourceAdapter;
  research: ResearchAdapter;
  llm: LlmAdapter;
  /** For drafting-quality work. Same as `llm` unless SONNET_MODEL_NAME puts Sonnet on the cheap tier. */
  draftingLlm: LlmAdapter;
  image: ImageAdapter;
  voice: VoiceAdapter;
  stt: TranscriptionAdapter;
  video: VideoAdapter;
  assets: AssetStoreAdapter;
  publisher: PublisherAdapter;
  approval: ApprovalAdapter;
  analytics: AnalyticsAdapter[];
}

type Env = Record<string, string | undefined>;

const FAKE = "fake";
const ANALYTICS_ENV = "ANALYTICS_PROVIDERS";

// Accepted names per slot, other than "fake". A name listed here but not yet built resolves to
// an unsupported stub, so the registry shape stays the same when a real provider lands.
const ACCEPTED = {
  SOURCE_PROVIDER: ["granola", "notion_notes"],
  RESEARCH_PROVIDER: ["perplexity_search", "rss", "exa", "apify"],
  LLM_PROVIDER: ["routed", "anthropic", "groq", "openrouter"],
  IMAGE_PROVIDER: ["html_chromium", "unsplash", "pexels", "fal"],
  VOICE_PROVIDER: ["elevenlabs", "fish", "cartesia"],
  STT_PROVIDER: ["elevenlabs", "fish"],
  VIDEO_PROVIDER: ["heygen", "remotion", "fal"],
  ASSET_PROVIDER: ["drive"],
  PUBLISHER_PROVIDER: ["buffer", "zernio", "postiz", "manual"],
  APPROVAL_PROVIDER: ["telegram", "notion"],
  [ANALYTICS_ENV]: ["buffer", "meta", "linkedin", "youtube", "substack_csv", "attribution"],
} as const;

// Unset or blank means the fake, so local dev, tests and CI need no keys or network.
function checkName(name: string, envVar: string, accepted: readonly string[]): string {
  if (name !== FAKE && !accepted.includes(name)) {
    throw new Error(`Unknown provider "${name}" for ${envVar}`);
  }
  return name;
}

function providerFor(env: Env, envVar: keyof typeof ACCEPTED): string {
  const raw = env[envVar]?.trim();
  if (!raw) return FAKE;
  return checkName(raw, envVar, ACCEPTED[envVar]);
}

function analyticsProviders(env: Env): string[] {
  const names = (env[ANALYTICS_ENV] ?? "")
    .split(",")
    .map((name) => name.trim())
    .filter((name) => name.length > 0);
  if (names.length === 0) return [FAKE];
  return names.map((name) => checkName(name, ANALYTICS_ENV, ACCEPTED[ANALYTICS_ENV]));
}

function pick<T>(provider: string, fake: () => T, stub: (provider: string) => T): T {
  return provider === FAKE ? fake() : stub(provider);
}

function llmFrom(provider: string, env: Env): LlmAdapter {
  const anthropic = () =>
    new AnthropicLlmAdapter({ apiKey: env.ANTHROPIC_API_KEY, model: env.OPUS_MODEL_NAME });
  const groq = () =>
    new GroqLlmAdapter({ apiKey: env.CHEAP_MODEL_API_KEY, model: env.CHEAP_MODEL_NAME });
  if (provider === "routed") return new RoutedLlmAdapter({ cheap: groq(), judge: anthropic() });
  if (provider === "anthropic") return anthropic();
  if (provider === "groq") return groq();
  return unsupportedLlm(provider);
}

// Sonnet drafts only where the configuration already calls Anthropic: LLM_PROVIDER=groq keeps
// every call on Groq. Judging stays on OPUS_MODEL_NAME.
function draftingFrom(llm: LlmAdapter, env: Env): LlmAdapter {
  const provider = providerFor(env, "LLM_PROVIDER");
  const model = env.SONNET_MODEL_NAME?.trim();
  if (!model || (provider !== "routed" && provider !== "anthropic")) return llm;
  const apiKey = env.ANTHROPIC_API_KEY;
  return new RoutedLlmAdapter({
    cheap: new AnthropicLlmAdapter({ apiKey, model }),
    judge: new AnthropicLlmAdapter({ apiKey, model: env.OPUS_MODEL_NAME }),
  });
}

function imageFrom(provider: string, env: Env): ImageAdapter {
  if (provider === "unsplash") return new UnsplashImageAdapter({ accessKey: env.UNSPLASH_ACCESS_KEY });
  if (provider === "pexels") return new PexelsImageAdapter({ apiKey: env.PEXELS_API_KEY });
  return unsupportedImage(provider);
}

function sourceFrom(provider: string, env: Env): SourceAdapter {
  if (provider === "granola") return new GranolaSourceAdapter({ apiKey: env.GRANOLA_API_KEY });
  if (provider === "notion_notes") return new NotionSourceAdapter({ token: env.NOTION_TOKEN });
  return unsupportedSource(provider);
}

export function getAdapters(env: Env = process.env): Adapters {
  const llm = pick<LlmAdapter>(
    providerFor(env, "LLM_PROVIDER"),
    () => new FakeLlmAdapter(),
    (provider) => llmFrom(provider, env),
  );
  return {
    source: pick<SourceAdapter>(
      providerFor(env, "SOURCE_PROVIDER"),
      () => new FakeSourceAdapter(),
      (provider) => sourceFrom(provider, env),
    ),
    research: pick<ResearchAdapter>(
      providerFor(env, "RESEARCH_PROVIDER"),
      () => new FakeResearchAdapter(),
      (provider) =>
        provider === "rss"
          ? new RssResearchAdapter({ privateFeeds: env.PRIVATE_FEEDS })
          : unsupportedResearch(provider),
    ),
    llm,
    draftingLlm: draftingFrom(llm, env),
    image: pick<ImageAdapter>(
      providerFor(env, "IMAGE_PROVIDER"),
      () => new FakeImageAdapter(),
      (provider) => imageFrom(provider, env),
    ),
    voice: pick<VoiceAdapter>(
      providerFor(env, "VOICE_PROVIDER"),
      () => new FakeVoiceAdapter(),
      (provider) =>
        provider === "elevenlabs"
          ? new ElevenLabsVoiceAdapter({ apiKey: env.ELEVENLABS_API_KEY })
          : unsupportedVoice(provider),
    ),
    stt: pick<TranscriptionAdapter>(
      providerFor(env, "STT_PROVIDER"),
      () => new FakeTranscriptionAdapter(),
      unsupportedTranscription,
    ),
    video: pick<VideoAdapter>(
      providerFor(env, "VIDEO_PROVIDER"),
      () => new FakeVideoAdapter(),
      unsupportedVideo,
    ),
    assets: pick<AssetStoreAdapter>(
      providerFor(env, "ASSET_PROVIDER"),
      () => new FakeAssetStoreAdapter(),
      unsupportedAssetStore,
    ),
    publisher: pick<PublisherAdapter>(
      providerFor(env, "PUBLISHER_PROVIDER"),
      () => new FakePublisherAdapter(),
      unsupportedPublisher,
    ),
    approval: pick<ApprovalAdapter>(
      providerFor(env, "APPROVAL_PROVIDER"),
      () => new FakeApprovalAdapter(),
      (provider) =>
        provider === "telegram"
          ? new TelegramApprovalAdapter({
              botToken: env.TELEGRAM_BOT_TOKEN,
              webhookSecret: env.TELEGRAM_WEBHOOK_SECRET,
              leonChatId: env.TELEGRAM_LEON_CHAT_ID,
              allowedUserIds: env.TELEGRAM_ALLOWED_USER_IDS,
            })
          : unsupportedApproval(provider),
    ),
    analytics: analyticsProviders(env).map((name) =>
      pick<AnalyticsAdapter>(name, () => new FakeAnalyticsAdapter(), unsupportedAnalytics),
    ),
  };
}
