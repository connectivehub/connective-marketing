import type { AnalyticsAdapter, AnalyticsQuery, PostMetrics } from "../../analytics";
import type { Platform } from "../../types";
import { FAKE_PROVIDER, FakeBase, invalidInput } from "./common";

type MetricField =
  | "impressions"
  | "views"
  | "reach"
  | "likes"
  | "comments"
  | "replies"
  | "shares"
  | "reposts"
  | "saves"
  | "clicks"
  | "profileVisits"
  | "followers"
  | "followerDelta"
  | "inboundLeads";

const ALL_FIELDS: MetricField[] = [
  "impressions",
  "views",
  "reach",
  "likes",
  "comments",
  "replies",
  "shares",
  "reposts",
  "saves",
  "clicks",
  "profileVisits",
  "followers",
  "followerDelta",
  "inboundLeads",
];

// Social platforms never supply inboundLeads; that comes from attribution.
const SOCIAL_FIELDS: MetricField[] = ["impressions", "views", "likes", "comments", "shares"];
const SUBSTACK_FIELDS: MetricField[] = ["views", "likes", "comments"];

type SeedPost = Omit<PostMetrics, "source" | "missing">;

export class FakeAnalyticsAdapter extends FakeBase implements AnalyticsAdapter {
  readonly name = FAKE_PROVIDER;
  private readonly posts: SeedPost[];

  constructor(posts: SeedPost[] = []) {
    super();
    this.posts = posts.map((post) => ({ ...post }));
  }

  supportedFields(platform: Platform): (keyof PostMetrics)[] {
    this.enter("supportedFields", platform);
    return [...(platform.startsWith("substack") ? SUBSTACK_FIELDS : SOCIAL_FIELDS)];
  }

  // Fields the platform cannot supply are removed, never returned as 0, and listed in `missing`.
  async pullPostMetrics(q: AnalyticsQuery): Promise<PostMetrics[]> {
    this.enter("pullPostMetrics", q);
    const since = Date.parse(q.since);
    const until = Date.parse(q.until);
    if (Number.isNaN(since) || Number.isNaN(until) || since > until) {
      throw invalidInput(`window ${q.since} to ${q.until} is not a valid date range`);
    }
    return this.posts
      .filter((post) => q.persona === undefined || post.persona === q.persona)
      .filter((post) => q.platform === undefined || post.platform === q.platform)
      .filter((post) => {
        const at = Date.parse(post.capturedAt);
        return at >= since && at <= until;
      })
      .map((post) => this.toMetrics(post));
  }

  private toMetrics(post: SeedPost): PostMetrics {
    const supported = this.supportedFields(post.platform);
    const metrics: PostMetrics = { ...post, source: "platform_api", missing: [] };
    for (const field of ALL_FIELDS) {
      if (!supported.includes(field)) delete metrics[field];
    }
    metrics.missing = ALL_FIELDS.filter((field) => metrics[field] === undefined);
    return metrics;
  }
}
