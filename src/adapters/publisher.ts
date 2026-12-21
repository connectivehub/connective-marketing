import type { AdapterError, MediaRef, Persona, Platform } from "./types";

export interface PublishRequest {
  draftId: string;
  persona: Persona;
  platform: Platform;
  channelId: string;
  text: string;
  title?: string;
  media: MediaRef[];
  scheduledFor?: string;
  aiLabel: boolean;
  firstComment?: string;
  idempotencyKey: string;
}

export type PublishResult =
  | { status: "scheduled" | "published"; providerPostId: string; scheduledFor?: string }
  | { status: "manual_required"; reason: string; handoff: { text: string; media: MediaRef[] } } // Substack articles
  | { status: "failed"; error: AdapterError };

// The publish job (T15, later) checks approval before calling schedule(). This interface does not relax that.
export interface PublisherAdapter {
  readonly name: string;
  capabilities(): Record<Platform, { autoPublish: boolean; notes?: string }>;
  schedule(req: PublishRequest): Promise<PublishResult>;
  status(providerPostId: string): Promise<"scheduled" | "published" | "failed" | "unknown">;
  cancel(providerPostId: string): Promise<void>;
  queueDepth(): Promise<{ channelId: string; scheduled: number; limit?: number }[]>;
}
