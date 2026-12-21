import type { Persona, Platform } from "./types";

export interface AnalyticsQuery {
  persona?: Persona;
  platform?: Platform;
  channelIds?: string[];
  since: string;
  until: string;
}

export interface PostMetrics {
  draftId?: string;
  providerPostId: string;
  postUrl?: string;
  persona: Persona;
  platform: Platform;
  topic?: string;
  capturedAt: string;
  impressions?: number;
  views?: number;
  reach?: number;
  likes?: number;
  comments?: number;
  replies?: number;
  shares?: number;
  reposts?: number;
  saves?: number;
  clicks?: number;
  profileVisits?: number;
  followers?: number;
  followerDelta?: number;
  inboundLeads?: number; // never from social APIs; from attribution
  source: "aggregator" | "platform_api" | "csv_import" | "manual" | "attribution";
  missing: (keyof PostMetrics)[]; // fields this platform/source cannot supply
}

export interface AttributionRecord {
  persona?: Persona;
  topic?: string;
  platform?: Platform;
  utmCampaign?: string;
  profileVisits?: number;
  siteSessions?: number;
  inboundLeads?: number;
  capturedAt: string;
  source: "posthog" | "form" | "manual";
}

export interface AnalyticsAdapter {
  readonly name: string;
  supportedFields(platform: Platform): (keyof PostMetrics)[];
  pullPostMetrics(q: AnalyticsQuery): Promise<PostMetrics[]>;
  pullAccountMetrics?(q: AnalyticsQuery): Promise<{
    persona: Persona;
    platform: Platform;
    followers: number;
    profileVisits?: number;
    capturedAt: string;
  }[]>;
  importCsv?(platform: Platform, csv: string): Promise<PostMetrics[]>; // Substack
}
