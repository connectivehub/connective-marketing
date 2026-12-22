import { describe, expect, it } from "vitest";
import { getAdapters, type Adapters } from "../../src/adapters/registry";
import { adapterErrorFrom, expectFailure, useNoNetwork } from "./support";

// One call per slot that must answer from the fake (T01b: registry table).
const SLOT_CALLS: { envVar: string; call: (adapters: Adapters) => Promise<unknown> }[] = [
  { envVar: "SOURCE_PROVIDER", call: (a) => a.source.listSince("2026-01-01T00:00:00.000Z") },
  { envVar: "RESEARCH_PROVIDER", call: (a) => a.research.search({ query: "anything" }) },
  { envVar: "LLM_PROVIDER", call: (a) => a.llm.complete({ tier: "cheap", prompt: "hi" }) },
  {
    envVar: "IMAGE_PROVIDER",
    call: (a) =>
      a.image.render({ kind: "generated", prompt: "a shape", width: 10, height: 10 }),
  },
  {
    envVar: "VOICE_PROVIDER",
    call: (a) => a.voice.synthesize({ text: "hello", voiceId: "voice-a", persona: "leon" }),
  },
  {
    envVar: "STT_PROVIDER",
    call: (a) => a.stt.transcribe({ url: "memory://audio/clip.mp3", mime: "audio/mpeg", kind: "audio" }),
  },
  {
    envVar: "VIDEO_PROVIDER",
    call: (a) => a.video.submit({ kind: "avatar", persona: "leon", avatarId: "avatar-a", aspect: "9:16" }),
  },
  { envVar: "ASSET_PROVIDER", call: (a) => a.assets.put("drafts/p/s.png", new Uint8Array([1]), "image/png") },
  {
    envVar: "PUBLISHER_PROVIDER",
    call: (a) =>
      a.publisher.schedule({
        draftId: "draft-1",
        persona: "leon",
        platform: "x",
        channelId: "channel-a",
        text: "Hello.",
        media: [],
        aiLabel: false,
        idempotencyKey: "idem-registry",
      }),
  },
  {
    envVar: "APPROVAL_PROVIDER",
    call: (a) => a.approval.send({ kind: "batch", refId: "batch-1", text: "Approve all?" }),
  },
  {
    envVar: "ANALYTICS_PROVIDERS",
    call: (a) => a.analytics[0].pullPostMetrics({ since: "2026-01-01T00:00:00.000Z", until: "2026-01-31T00:00:00.000Z" }),
  },
];

const UNBUILT: { envVar: string; provider: string; call: (adapters: Adapters) => Promise<unknown> }[] = [
  { envVar: "RESEARCH_PROVIDER", provider: "exa", call: (a) => a.research.search({ query: "anything" }) },
  { envVar: "LLM_PROVIDER", provider: "openrouter", call: (a) => a.llm.complete({ tier: "cheap", prompt: "hi" }) },
  {
    envVar: "IMAGE_PROVIDER",
    provider: "fal",
    call: (a) => a.image.render({ kind: "generated", prompt: "a shape", width: 10, height: 10 }),
  },
  {
    envVar: "VOICE_PROVIDER",
    provider: "fish",
    call: (a) => a.voice.synthesize({ text: "hello", voiceId: "voice-a", persona: "leon" }),
  },
  {
    envVar: "STT_PROVIDER",
    provider: "fish",
    call: (a) => a.stt.transcribe({ url: "memory://audio/clip.mp3", mime: "audio/mpeg", kind: "audio" }),
  },
  {
    envVar: "VIDEO_PROVIDER",
    provider: "heygen",
    call: (a) => a.video.submit({ kind: "avatar", persona: "leon", avatarId: "avatar-a", aspect: "9:16" }),
  },
  { envVar: "ASSET_PROVIDER", provider: "drive", call: (a) => a.assets.put("drafts/p/s.png", new Uint8Array([1]), "image/png") },
  {
    envVar: "PUBLISHER_PROVIDER",
    provider: "buffer",
    call: (a) =>
      a.publisher.schedule({
        draftId: "draft-1",
        persona: "leon",
        platform: "x",
        channelId: "channel-a",
        text: "Hello.",
        media: [],
        aiLabel: false,
        idempotencyKey: "idem-registry",
      }),
  },
  {
    envVar: "APPROVAL_PROVIDER",
    provider: "notion",
    call: (a) => a.approval.send({ kind: "batch", refId: "batch-1", text: "Approve all?" }),
  },
  {
    envVar: "ANALYTICS_PROVIDERS",
    provider: "buffer",
    call: (a) => a.analytics[0].pullPostMetrics({ since: "2026-01-01T00:00:00.000Z", until: "2026-01-31T00:00:00.000Z" }),
  },
];

describe("adapter registry (T01b: registry table)", () => {
  useNoNetwork();

  it("gives fakes for every slot when the env is unset (T01b: unset env gives fakes)", async () => {
    const adapters = getAdapters({});
    expect(adapters.source.name).toBe("fake");
    expect(adapters.research.name).toBe("fake");
    expect(adapters.llm.name).toBe("fake");
    expect(adapters.image.name).toBe("fake");
    expect(adapters.voice.name).toBe("fake");
    expect(adapters.stt.name).toBe("fake");
    expect(adapters.video.name).toBe("fake");
    expect(adapters.assets.name).toBe("fake");
    expect(adapters.publisher.name).toBe("fake");
    expect(adapters.approval.name).toBe("fake");
    expect(adapters.analytics.map((adapter) => adapter.name)).toEqual(["fake"]);
  });

  it.each(SLOT_CALLS)("answers $envVar from the fake (T01b: unset env gives fakes)", async ({ envVar, call }) => {
    const adapters = getAdapters({ [envVar]: "" });
    await expect(call(adapters)).resolves.toBeDefined();
  });

  it.each(SLOT_CALLS)("answers a whitespace-only $envVar from the fake (T01b: unset env gives fakes)", async ({ envVar, call }) => {
    const adapters = getAdapters({ [envVar]: "   " });
    await expect(call(adapters)).resolves.toBeDefined();
  });

  it('throws Unknown provider "<name>" for <ENV_VAR> on an unknown name (T01b: unknown provider name)', () => {
    expect(() => getAdapters({ LLM_PROVIDER: "not_real" })).toThrow('Unknown provider "not_real" for LLM_PROVIDER');
    expect(() => getAdapters({ VIDEO_PROVIDER: "veo" })).toThrow('Unknown provider "veo" for VIDEO_PROVIDER');
    expect(() => getAdapters({ ANALYTICS_PROVIDERS: "fake,not_real" })).toThrow(
      'Unknown provider "not_real" for ANALYTICS_PROVIDERS',
    );
  });

  it("splits ANALYTICS_PROVIDERS on commas and trims each name (T01b: analytics is a list)", () => {
    const adapters = getAdapters({ ANALYTICS_PROVIDERS: " fake , fake " });
    expect(adapters.analytics.map((adapter) => adapter.name)).toEqual(["fake", "fake"]);
  });

  it("keeps a fake alongside an unbuilt provider in ANALYTICS_PROVIDERS (T01b: analytics is a list)", async () => {
    const adapters = getAdapters({ ANALYTICS_PROVIDERS: "fake,buffer" });
    expect(adapters.analytics.map((adapter) => adapter.name)).toEqual(["fake", "buffer"]);
    await expect(adapters.analytics[0].pullPostMetrics({ since: "2026-01-01T00:00:00.000Z", until: "2026-01-31T00:00:00.000Z" })).resolves.toEqual([]);
    await expectFailure(
      () => adapters.analytics[1].pullPostMetrics({ since: "2026-01-01T00:00:00.000Z", until: "2026-01-31T00:00:00.000Z" }),
      "unsupported",
      "buffer",
    );
  });

  it.each(["granola", "notion_notes"])(
    "builds SOURCE_PROVIDER=%s even with no key, failing with auth instead of using the fake (W2-C: both providers resolve from the registry)",
    async (provider) => {
      const adapters = getAdapters({ SOURCE_PROVIDER: provider });
      await expectFailure(() => adapters.source.listSince("2026-01-01T00:00:00.000Z"), "auth", provider);
    },
  );

  it.each(UNBUILT)(
    "a real $provider for $envVar is not built yet and fails with unsupported (T01b: unsupported stub)",
    async ({ envVar, provider, call }) => {
      const adapters = getAdapters({ [envVar]: provider });
      const error = await expectFailure(() => call(adapters), "unsupported", provider);
      expect(error.retryable).toBe(false);
      expect(error.message).toBe(`provider ${provider} not implemented yet`);
    },
  );

  it("a not-yet-built publisher also throws unsupported from its synchronous capabilities() (T01b: unsupported stub)", () => {
    const adapters = getAdapters({ PUBLISHER_PROVIDER: "postiz" });
    let thrown: unknown;
    try {
      adapters.publisher.capabilities();
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(Error);
    expect((thrown as { error?: { code?: string } }).error?.code).toBe("unsupported");
  });

  it("a not-yet-built approval adapter fails isAuthorized with unsupported (T01b: unsupported stub)", async () => {
    const adapters = getAdapters({ APPROVAL_PROVIDER: "notion" });
    await expect(adapterErrorFrom(async () => adapters.approval.isAuthorized("actor-a"))).resolves.toMatchObject({
      code: "unsupported",
    });
  });

  it("builds a fresh adapter set per call, so a test cannot leak state across slots (T01b: unset env gives fakes)", async () => {
    const first = getAdapters({});
    const second = getAdapters({});
    await first.assets.put("drafts/p/a.png", new Uint8Array([1]), "image/png");
    await expect(
      second.assets.getPublicUrl({ url: "memory://drafts/p/a.png", mime: "image/png", kind: "image" }),
    ).rejects.toThrow();
  });
});
