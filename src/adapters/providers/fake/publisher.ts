import type { PublisherAdapter, PublishRequest, PublishResult } from "../../publisher";
import type { Platform } from "../../types";
import { FAKE_PROVIDER, FakeBase, invalidInput } from "./common";

const PLATFORMS: Platform[] = [
  "linkedin",
  "x",
  "instagram",
  "threads",
  "facebook",
  "youtube_shorts",
  "substack",
  "substack_notes",
];

interface ScheduledPost {
  channelId: string;
  idempotencyKey: string;
  scheduledFor?: string;
}

export class FakePublisherAdapter extends FakeBase implements PublisherAdapter {
  readonly name = FAKE_PROVIDER;
  private readonly results = new Map<string, PublishResult>();
  private readonly posts = new Map<string, ScheduledPost>();
  private nextPostNumber = 0;

  capabilities(): Record<Platform, { autoPublish: boolean; notes?: string }> {
    this.enter("capabilities");
    const capabilities = {} as Record<Platform, { autoPublish: boolean; notes?: string }>;
    for (const platform of PLATFORMS) {
      capabilities[platform] = manualOnly(platform)
        ? { autoPublish: false, notes: "Substack has no publish API; the fake hands these over by hand" }
        : { autoPublish: true };
    }
    return capabilities;
  }

  // The same idempotencyKey returns the result it got the first time, with the same providerPostId.
  async schedule(req: PublishRequest): Promise<PublishResult> {
    this.enter("schedule", req);
    if (req.idempotencyKey.trim() === "") throw invalidInput("idempotencyKey is empty");
    const seen = this.results.get(req.idempotencyKey);
    if (seen) return seen;
    if (req.text.trim() === "" && req.media.length === 0) {
      throw invalidInput("post has neither text nor media");
    }

    let result: PublishResult;
    if (manualOnly(req.platform)) {
      result = {
        status: "manual_required",
        reason: `${req.platform} has no publish API in the fake`,
        handoff: { text: req.text, media: req.media },
      };
    } else {
      this.nextPostNumber += 1;
      const providerPostId = `fake-post-${this.nextPostNumber}`;
      this.posts.set(providerPostId, {
        channelId: req.channelId,
        idempotencyKey: req.idempotencyKey,
        scheduledFor: req.scheduledFor,
      });
      result = { status: "scheduled", providerPostId, scheduledFor: req.scheduledFor };
    }
    this.results.set(req.idempotencyKey, result);
    return result;
  }

  async status(providerPostId: string): Promise<"scheduled" | "published" | "failed" | "unknown"> {
    this.enter("status", providerPostId);
    return this.posts.has(providerPostId) ? "scheduled" : "unknown";
  }

  async cancel(providerPostId: string): Promise<void> {
    this.enter("cancel", providerPostId);
    const post = this.posts.get(providerPostId);
    if (!post) throw invalidInput(`no scheduled post with id "${providerPostId}"`);
    this.posts.delete(providerPostId);
    this.results.delete(post.idempotencyKey);
  }

  async queueDepth(): Promise<{ channelId: string; scheduled: number; limit?: number }[]> {
    this.enter("queueDepth");
    const counts = new Map<string, number>();
    for (const post of this.posts.values()) {
      counts.set(post.channelId, (counts.get(post.channelId) ?? 0) + 1);
    }
    return [...counts].map(([channelId, scheduled]) => ({ channelId, scheduled }));
  }
}

function manualOnly(platform: Platform): boolean {
  return platform === "substack" || platform === "substack_notes";
}
