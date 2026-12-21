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
import { AdapterException, type AdapterError } from "./types";

// A real provider name the registry accepts but no ticket has implemented yet. Every method
// rejects (or throws, when synchronous) with an AdapterError of code "unsupported", so a
// caller sees the same typed error whichever stub it hits.
function fail(provider: string): never {
  const error: AdapterError = {
    provider,
    code: "unsupported",
    message: `provider ${provider} not implemented yet`,
    retryable: false,
  };
  throw new AdapterException(error);
}

export function unsupportedSource(provider: string): SourceAdapter {
  return {
    name: provider,
    listSince: async () => fail(provider),
    get: async () => fail(provider),
  };
}

export function unsupportedResearch(provider: string): ResearchAdapter {
  return {
    name: provider,
    search: async () => fail(provider),
    fetchText: async () => fail(provider),
  };
}

export function unsupportedLlm(provider: string): LlmAdapter {
  return {
    name: provider,
    complete: async () => fail(provider),
  };
}

export function unsupportedImage(provider: string): ImageAdapter {
  return {
    name: provider,
    render: async () => fail(provider),
  };
}

export function unsupportedVoice(provider: string): VoiceAdapter {
  return {
    name: provider,
    synthesize: async () => fail(provider),
    listVoices: async () => fail(provider),
  };
}

export function unsupportedTranscription(provider: string): TranscriptionAdapter {
  return {
    name: provider,
    transcribe: async () => fail(provider),
  };
}

export function unsupportedVideo(provider: string): VideoAdapter {
  return {
    name: provider,
    submit: async () => fail(provider),
    poll: async () => fail(provider),
  };
}

export function unsupportedAssetStore(provider: string): AssetStoreAdapter {
  return {
    name: provider,
    put: async () => fail(provider),
    getPublicUrl: async () => fail(provider),
  };
}

export function unsupportedPublisher(provider: string): PublisherAdapter {
  return {
    name: provider,
    capabilities: () => fail(provider),
    schedule: async () => fail(provider),
    status: async () => fail(provider),
    cancel: async () => fail(provider),
    queueDepth: async () => fail(provider),
  };
}

export function unsupportedApproval(provider: string): ApprovalAdapter {
  return {
    name: provider,
    send: async () => fail(provider),
    parseInbound: async () => fail(provider),
    isAuthorized: () => fail(provider),
  };
}

export function unsupportedAnalytics(provider: string): AnalyticsAdapter {
  return {
    name: provider,
    supportedFields: () => fail(provider),
    pullPostMetrics: async () => fail(provider),
  };
}
