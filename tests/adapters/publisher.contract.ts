import { describe, expect, it } from "vitest";
import type { PublisherAdapter, PublishRequest, PublishResult } from "../../src/adapters/publisher";
import type { MediaRef, Platform } from "../../src/adapters/types";
import { expectInvalidInput, expectNonEmptyName, useNoNetwork } from "./support";

// Every platform a PublishRequest can name (T01b: Platform type).
export const PLATFORMS: Platform[] = [
  "linkedin",
  "x",
  "instagram",
  "threads",
  "facebook",
  "youtube_shorts",
  "substack",
  "substack_notes",
];

const MEDIA: MediaRef[] = [{ url: "memory://drafts/post-1/slide-1.png", mime: "image/png", kind: "image" }];

export function publishRequest(overrides: Partial<PublishRequest> = {}): PublishRequest {
  return {
    draftId: "draft-1",
    persona: "connective_labs",
    platform: "x",
    channelId: "channel-a",
    text: "A short, approved post.",
    media: [],
    scheduledFor: "2026-01-20T09:00:00.000Z",
    aiLabel: true,
    idempotencyKey: "idem-1",
    ...overrides,
  };
}

export type PublisherFactory = () => PublisherAdapter;

function scheduledId(result: PublishResult): string {
  if (result.status !== "scheduled" && result.status !== "published") {
    throw new Error(`expected a scheduled or published result, got ${JSON.stringify(result)}`);
  }
  return result.providerPostId;
}

export function runPublisherContract(makeAdapter: PublisherFactory): void {
  describe("PublisherAdapter contract", () => {
    useNoNetwork();

    it("exposes a non-empty name (T01b: every adapter exposes readonly name)", () => {
      expectNonEmptyName(makeAdapter());
    });

    it("capabilities answers for every platform with a boolean autoPublish (T01b: PublisherAdapter.capabilities)", () => {
      const capabilities = makeAdapter().capabilities();
      for (const platform of PLATFORMS) {
        expect(capabilities[platform]).toBeDefined();
        expect(typeof capabilities[platform].autoPublish).toBe("boolean");
      }
    });

    it("capabilities marks substack as not auto-publishable (T01b: Substack has no publish API)", () => {
      expect(makeAdapter().capabilities().substack.autoPublish).toBe(false);
    });

    it("schedule returns a providerPostId that status can resolve (T01b: happy path returns the documented shape)", async () => {
      const adapter = makeAdapter();
      const result = await adapter.schedule(publishRequest());
      const providerPostId = scheduledId(result);
      expect(providerPostId.trim().length).toBeGreaterThan(0);
      if (result.status === "scheduled") {
        expect(result.scheduledFor).toBe("2026-01-20T09:00:00.000Z");
      }
      expect(["scheduled", "published"]).toContain(await adapter.status(providerPostId));
    });

    it("the same idempotencyKey twice returns the same providerPostId (T01b: idempotency where the interface implies it)", async () => {
      const adapter = makeAdapter();
      const first = await adapter.schedule(publishRequest({ idempotencyKey: "idem-repeat" }));
      const second = await adapter.schedule(publishRequest({ idempotencyKey: "idem-repeat" }));
      expect(scheduledId(second)).toBe(scheduledId(first));
    });

    it("the same idempotencyKey twice queues the post once (T01b: idempotency where the interface implies it)", async () => {
      const adapter = makeAdapter();
      const first = await adapter.schedule(publishRequest({ idempotencyKey: "idem-once" }));
      await adapter.schedule(publishRequest({ idempotencyKey: "idem-once" }));
      if (first.status !== "scheduled") return;
      const depth = await adapter.queueDepth();
      expect(depth.find((entry) => entry.channelId === "channel-a")?.scheduled).toBe(1);
    });

    it("a request with neither text nor media fails as invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter();
      await expectInvalidInput(adapter, () => adapter.schedule(publishRequest({ text: "  ", media: [] })));
    });

    it("a request with no idempotencyKey fails as invalid_input (T01b: PublishRequest.idempotencyKey)", async () => {
      const adapter = makeAdapter();
      await expectInvalidInput(adapter, () => adapter.schedule(publishRequest({ idempotencyKey: "" })));
    });

    it("substack returns manual_required with the text and media handed over (T01b: Substack articles)", async () => {
      const adapter = makeAdapter();
      const result = await adapter.schedule(
        publishRequest({ platform: "substack", text: "A longer article body.", media: MEDIA, idempotencyKey: "idem-substack" }),
      );
      expect(result.status).toBe("manual_required");
      if (result.status !== "manual_required") return;
      expect(result.reason.trim().length).toBeGreaterThan(0);
      expect(result.handoff.text).toBe("A longer article body.");
      expect(result.handoff.media).toEqual(MEDIA);
    });

    it("a platform that cannot auto-publish never reports a provider post id (T01b: PublishResult manual_required)", async () => {
      const adapter = makeAdapter();
      for (const platform of PLATFORMS) {
        if (adapter.capabilities()[platform].autoPublish) continue;
        const result = await adapter.schedule(
          publishRequest({ platform, idempotencyKey: `idem-manual-${platform}`, text: "Handed over by hand." }),
        );
        expect(result.status).toBe("manual_required");
      }
    });

    it("status of an unknown post id is unknown, not a throw (T01b: PublisherAdapter.status)", async () => {
      await expect(makeAdapter().status("post-never-scheduled")).resolves.toBe("unknown");
    });

    it("cancel makes a scheduled post unknown (T01b: PublisherAdapter.cancel)", async () => {
      const adapter = makeAdapter();
      const result = await adapter.schedule(publishRequest({ idempotencyKey: "idem-cancel" }));
      const providerPostId = scheduledId(result);
      await adapter.cancel(providerPostId);
      expect(await adapter.status(providerPostId)).toBe("unknown");
    });

    it("cancel of an unknown post id fails as invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter();
      await expectInvalidInput(adapter, () => adapter.cancel("post-never-scheduled"));
    });

    it("queueDepth reports whole, non-negative counts per channel (T01b: PublisherAdapter.queueDepth)", async () => {
      const adapter = makeAdapter();
      await adapter.schedule(publishRequest({ idempotencyKey: "idem-queue" }));
      for (const entry of await adapter.queueDepth()) {
        expect(entry.channelId.trim().length).toBeGreaterThan(0);
        expect(Number.isInteger(entry.scheduled)).toBe(true);
        expect(entry.scheduled).toBeGreaterThanOrEqual(0);
      }
    });
  });
}
