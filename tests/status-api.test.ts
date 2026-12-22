import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as overviewRoute from "../app/api/status/route";
import * as draftsRoute from "../app/api/status/drafts/route";
import * as historyRoute from "../app/api/status/history/route";
import * as queueRoute from "../app/api/status/queue/route";
import * as statsRoute from "../app/api/status/stats/route";
import * as takesRoute from "../app/api/status/takes/route";
import type { Draft, HistoryPost, StatsRecord, TakeBankEntry } from "../lib/schemas/types.ts";
import { createRateLimiter, resetStatusRateLimits } from "../lib/status/rate-limit";
import { createStore, setStore } from "../lib/store";

// Placeholder values only; real keys live in Vercel environment settings.
const GROK_KEY = "status-key-one-placeholder";
const CURSOR_KEY = "status-key-two-placeholder";
const STATUS_API_KEYS = `grok:${GROK_KEY},cursor:${CURSOR_KEY}`;

const DAY_MS = 86_400_000;
const SGT_OFFSET_MS = 8 * 60 * 60 * 1000;

function utcDay(offsetDays: number): string {
  return new Date(Date.now() + offsetDays * DAY_MS).toISOString().slice(0, 10);
}

// Singapore days, placed at 10:00 Singapore time, so the queue and the buffer
// read the same calendar day whatever the UTC clock says.
function sgtDay(offsetDays: number): string {
  return new Date(Date.now() + SGT_OFFSET_MS + offsetDays * DAY_MS).toISOString().slice(0, 10);
}

function at(offsetDays: number): string {
  return `${sgtDay(offsetDays)}T02:00:00.000Z`;
}

type RouteModule = { GET(request: Request): Promise<Response> };

const ROUTES: [string, RouteModule][] = [
  ["/api/status", overviewRoute],
  ["/api/status/takes", takesRoute],
  ["/api/status/drafts", draftsRoute],
  ["/api/status/queue", queueRoute],
  ["/api/status/stats", statsRoute],
  ["/api/status/history", historyRoute],
];

function call(route: RouteModule, path: string, authorization?: string): Promise<Response> {
  const headers: Record<string, string> = {};
  if (authorization !== undefined) headers.authorization = authorization;
  return route.GET(new Request(`http://localhost${path}`, { headers }));
}

const TAKES: TakeBankEntry[] = [
  { id: "take-fresh", words: "Words never returned by the status API.", speaker: "Leon", date: utcDay(0), source_ref: "meeting-secret-01", source_type: "call", topic: "agency pricing", stance: "Hourly hides the value.", heat: 8, status: "fresh", identities: ["leon"], categories: [] },
  { id: "take-kept", words: "Kept words.", speaker: "Leon", date: utcDay(-2), source_ref: "meeting-secret-02", source_type: "call", topic: "hiring", stance: "Portfolio beats CV.", heat: 6, status: "kept", identities: ["leon", "connective_labs"], categories: [] },
  { id: "take-killed-recent", words: "Killed words.", speaker: "Leon", date: utcDay(-3), source_ref: "meeting-secret-03", source_type: "call", topic: "branding", stance: "Guidelines are wallpaper.", heat: 4, status: "killed", kill_reason: "A kill reason the status API must never return.", identities: ["leon"], categories: [] },
  { id: "take-killed-old", words: "Older killed words.", speaker: "Leon", date: utcDay(-30), source_ref: "meeting-secret-04", source_type: "profile", topic: "outbound", stance: "The first line works.", heat: 5, status: "killed", kill_reason: "Old kill reason.", identities: ["leon"], categories: [] },
];

const DRAFTS: Draft[] = [
  { id: "draft-draft-leon", take_id: "take-fresh", identity: "leon", platform: "x", format: "text", body: "Body one.", ai_label_required: false, status: "draft" },
  { id: "draft-draft-labs", take_id: "take-kept", identity: "connective_labs", platform: "threads", format: "text", body: "Body two.", ai_label_required: false, status: "draft" },
  { id: "draft-approved", take_id: "take-kept", identity: "leon", platform: "linkedin", format: "text", body: "Body three.", ai_label_required: false, status: "approved", approved_by: "Leon", approved_at: at(-1) },
  { id: "draft-scheduled-today", take_id: "take-fresh", identity: "leon", platform: "linkedin", format: "text", body: "Body four.", ai_label_required: false, status: "scheduled", approved_by: "Leon", approved_at: at(-1), scheduled_for: at(0), scheduler_post_id: "scheduler-1" },
  { id: "draft-scheduled-tomorrow", take_id: "take-fresh", identity: "tk_ong", platform: "instagram", format: "carousel", body: "Body five.", ai_label_required: true, status: "scheduled", approved_by: "Leon", approved_at: at(-1), scheduled_for: at(1), scheduler_post_id: "scheduler-2" },
  { id: "draft-scheduled-next", take_id: "take-kept", identity: "leon", platform: "substack", format: "text", body: "Body six.", ai_label_required: false, status: "scheduled", approved_by: "Leon", approved_at: at(-1), scheduled_for: at(2), scheduler_post_id: "scheduler-3" },
  { id: "draft-posted", take_id: "take-killed-old", identity: "leon", platform: "x", format: "text", body: "Body seven.", ai_label_required: false, status: "posted", approved_by: "Leon", approved_at: at(-20) },
];

const STATS: StatsRecord[] = [
  { id: "stats-a", draft_id: "draft-scheduled-today", platform: "x", captured_at: at(0), impressions: 100, reach: 50, likes: 4, comments: 1, shares: 0, saves: 2, followers: 300, persona: "leon", topic: "pitching", replies: 2, profile_visits: 40, clicks: 9, source: "platform_api", missing: ["shares", "dm_shares", "inbound_leads"] },
  { id: "stats-b", draft_id: "draft-scheduled-today", platform: "x", captured_at: at(-1), impressions: 200, reach: 80, likes: 6, comments: 2, shares: 5, saves: 1, followers: 320, persona: "leon", topic: "pitching", clicks: 3, source: "platform_api", missing: ["dm_shares", "replies", "profile_visits", "inbound_leads"] },
  { id: "stats-c", draft_id: "draft-scheduled-tomorrow", platform: "instagram", captured_at: at(0), impressions: 500, reach: 400, likes: 30, comments: 2, shares: 1, saves: 7, followers: 1200, persona: "connective_labs", topic: "founder time", replies: 3, profile_visits: 120, clicks: 15, inbound_leads: 2, source: "attribution", missing: ["dm_shares"] },
];

const HISTORY: HistoryPost[] = [
  { id: "history-a", identity: "leon", platform: "linkedin", posted_at: at(-30), url: "https://example.com/posts/placeholder-001", text: "Full past post text that must not be returned.", summary: "Retainers versus hourly.", topic: "agency pricing", source: "import" },
  { id: "history-b", identity: "tk_ong", platform: "threads", posted_at: at(-10), url: "https://example.com/posts/placeholder-002", text: "Another full past post.", summary: "Read the portfolio.", topic: "hiring", source: "published" },
];

function seedStatus(): void {
  setStore(
    createStore({
      takes: structuredClone(TAKES),
      drafts: structuredClone(DRAFTS),
      stats: structuredClone(STATS),
      history: structuredClone(HISTORY),
      jobRuns: [
        { job: "news-sweep", started_at: at(-1), finished_at: at(-1), result: "ok" },
        { job: "news-sweep", started_at: at(-2), finished_at: at(-2), result: "failed", error: "older failure" },
        { job: "mine-takes", started_at: at(-1), finished_at: at(-1), result: "failed", error: "timed out waiting for the source feed" },
      ],
    }),
  );
}

beforeEach(() => {
  vi.stubEnv("STATUS_API_KEYS", STATUS_API_KEYS);
  vi.stubEnv("GUARDRAIL_CLIENT_BLOCKLIST", "");
  seedStatus();
  resetStatusRateLimits();
  vi.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("T21 status API: no key or a wrong key gets 401", () => {
  it("refuses every route with no key", async () => {
    for (const [path, route] of ROUTES) {
      const response = await call(route, path);
      expect(response.status, path).toBe(401);
      expect(await response.json(), path).toEqual({ error: "unauthorized" });
    }
  });

  it("refuses every route with a wrong key", async () => {
    for (const [path, route] of ROUTES) {
      const response = await call(route, `${path}?q=pricing`, "Bearer not-a-status-key");
      expect(response.status, path).toBe(401);
    }
  });

  it("refuses an unlabelled entry and a key with no colon when STATUS_API_KEYS is malformed", async () => {
    vi.stubEnv("STATUS_API_KEYS", "justakeywithoutalabel");

    const response = await call(overviewRoute, "/api/status", "Bearer justakeywithoutalabel");

    expect(response.status).toBe(401);
  });

  it("fails closed when STATUS_API_KEYS is unset", async () => {
    vi.stubEnv("STATUS_API_KEYS", "");

    expect((await call(overviewRoute, "/api/status", `Bearer ${GROK_KEY}`)).status).toBe(401);
    expect((await call(overviewRoute, "/api/status")).status).toBe(401);
  });

  it("accepts either listed key", async () => {
    expect((await call(overviewRoute, "/api/status", `Bearer ${GROK_KEY}`)).status).toBe(200);
    expect((await call(overviewRoute, "/api/status", `Bearer ${CURSOR_KEY}`)).status).toBe(200);
  });
});

describe("T21 status API: a valid key gets data", () => {
  it("answers every route with JSON", async () => {
    for (const [path, route] of ROUTES) {
      const response = await call(route, path === "/api/status/history" ? `${path}?q=pricing` : path, `Bearer ${GROK_KEY}`);
      expect(response.status, path).toBe(200);
      expect(response.headers.get("content-type"), path).toContain("application/json");
    }
  });

  it("counts takes by status for this week and drafts by status", async () => {
    const body = await (await call(overviewRoute, "/api/status", `Bearer ${GROK_KEY}`)).json();

    expect(body.takes).toEqual({ fresh: 1, kept_this_week: 1, killed_this_week: 1 });
    expect(body.drafts_by_status).toEqual({
      draft: 2,
      approved: 1,
      rejected: 0,
      scheduled: 3,
      posted: 1,
      failed: 0,
    });
    expect(body.scheduled_buffer_days).toBe(3);
    expect(body.jobs).toEqual([
      { job: "mine-takes", last_run_at: at(-1), result: "failed" },
      { job: "news-sweep", last_run_at: at(-1), result: "ok" },
    ]);
  });

  it("returns only each job's last run time and result, never its error text", async () => {
    const body = await (await call(overviewRoute, "/api/status", `Bearer ${GROK_KEY}`)).json();

    expect(body.jobs).toHaveLength(2);
    for (const job of body.jobs) {
      expect(Object.keys(job).sort()).toEqual(["job", "last_run_at", "result"]);
    }
  });

  it("returns only the take fields SPEC.md lists, never words, source references or kill reasons", async () => {
    const body = await (await call(takesRoute, "/api/status/takes", `Bearer ${GROK_KEY}`)).json();

    expect(body.takes).toHaveLength(4);
    for (const take of body.takes) {
      expect(Object.keys(take).sort()).toEqual(["date", "heat", "id", "stance", "status", "topic"]);
    }
    const killed = body.takes.find((take: TakeBankEntry) => take.id === "take-killed-recent");
    expect(killed).toEqual({
      id: "take-killed-recent",
      topic: "branding",
      stance: "Guidelines are wallpaper.",
      heat: 4,
      status: "killed",
      date: utcDay(-3),
    });
  });

  it("filters takes by status", async () => {
    const body = await (await call(takesRoute, "/api/status/takes?status=fresh", `Bearer ${GROK_KEY}`)).json();

    expect(body.takes.map((take: TakeBankEntry) => take.id)).toEqual(["take-fresh"]);
  });

  it("refuses an unknown status filter", async () => {
    const response = await call(takesRoute, "/api/status/takes?status=deleted", `Bearer ${GROK_KEY}`);

    expect(response.status).toBe(400);
  });

  it("returns only the draft fields SPEC.md lists, filtered by status and identity", async () => {
    const body = await (await call(draftsRoute, "/api/status/drafts?status=scheduled&identity=leon", `Bearer ${GROK_KEY}`)).json();

    expect(body.drafts.map((draft: Draft) => draft.id)).toEqual([
      "draft-scheduled-next",
      "draft-scheduled-today",
    ]);
    expect(Object.keys(body.drafts[0]).sort()).toEqual([
      "format",
      "id",
      "identity",
      "platform",
      "scheduled_for",
      "status",
    ]);
    expect(body.drafts[0].scheduled_for).toBe(at(2));
  });

  it("lists the next 14 days of scheduled posts and flags the gaps", async () => {
    const body = await (await call(queueRoute, "/api/status/queue", `Bearer ${GROK_KEY}`)).json();

    expect(body.from).toBe(sgtDay(0));
    expect(body.to).toBe(sgtDay(13));
    expect(body.posts.map((post: Draft) => post.id)).toEqual([
      "draft-scheduled-today",
      "draft-scheduled-tomorrow",
      "draft-scheduled-next",
    ]);
    const expectedGaps: string[] = [];
    for (let offset = 3; offset < 14; offset += 1) expectedGaps.push(sgtDay(offset));
    expect(body.gaps).toEqual(expectedGaps);
  });

  it("counts a day that has already posted as filled instead of leaving a gap", async () => {
    setStore(
      createStore({
        drafts: [
          { id: "draft-posted-today", take_id: "take-fresh", identity: "leon", platform: "x", format: "text", body: "Went out this morning.", ai_label_required: false, status: "posted", approved_by: "Leon", approved_at: at(-1), scheduled_for: at(0), scheduler_post_id: "scheduler-9" },
          { id: "draft-scheduled-tomorrow", take_id: "take-fresh", identity: "leon", platform: "x", format: "text", body: "Goes out tomorrow.", ai_label_required: false, status: "scheduled", approved_by: "Leon", approved_at: at(-1), scheduled_for: at(1), scheduler_post_id: "scheduler-10" },
        ],
      }),
    );

    const overview = await (await call(overviewRoute, "/api/status", `Bearer ${GROK_KEY}`)).json();
    expect(overview.scheduled_buffer_days).toBe(2);

    const queue = await (await call(queueRoute, "/api/status/queue", `Bearer ${GROK_KEY}`)).json();
    expect(queue.posts.map((post: Draft) => post.id)).toEqual(["draft-scheduled-tomorrow"]);
    expect(queue.gaps).not.toContain(sgtDay(0));
    expect(queue.gaps).not.toContain(sgtDay(1));
    expect(queue.gaps).toContain(sgtDay(2));
  });

  it("reads a scheduled time as the Singapore day it lands on", async () => {
    // 16:30 UTC on this day is 00:30 the next day in Singapore.
    const scheduledFor = `${sgtDay(3)}T16:30:00.000Z`;
    setStore(
      createStore({
        drafts: [
          { id: "draft-after-midnight", take_id: "take-fresh", identity: "leon", platform: "x", format: "text", body: "Goes out just after midnight.", ai_label_required: false, status: "scheduled", approved_by: "Leon", approved_at: at(-1), scheduled_for: scheduledFor, scheduler_post_id: "scheduler-11" },
        ],
      }),
    );

    const queue = await (await call(queueRoute, "/api/status/queue", `Bearer ${GROK_KEY}`)).json();

    expect(queue.posts.map((post: Draft) => post.id)).toEqual(["draft-after-midnight"]);
    expect(queue.gaps).toContain(sgtDay(3));
    expect(queue.gaps).not.toContain(sgtDay(4));
  });

  it("summarises stats per account and exposes the new StatsRecord fields", async () => {
    const body = await (await call(statsRoute, "/api/status/stats", `Bearer ${GROK_KEY}`)).json();

    const leon = body.accounts.find((account: { persona: string }) => account.persona === "leon");
    expect(leon.platform).toBe("x");
    expect(leon.source).toBe("platform_api");
    // Two captures of one post: only the newest snapshot is counted.
    expect(leon.records).toBe(1);
    expect(leon.topics).toEqual(["pitching"]);
    expect(leon.metrics.impressions).toBe(100);
    expect(leon.metrics.reach).toBe(50);
    expect(leon.metrics.likes).toBe(4);
    expect(leon.metrics.saves).toBe(2);
    expect(leon.metrics.replies).toBe(2);
    expect(leon.metrics.profile_visits).toBe(40);
    expect(leon.metrics.clicks).toBe(9);
    expect(leon.metrics.inbound_leads).toBeNull();
    expect(leon.metrics.followers).toBe(300);

    const labs = body.accounts.find((account: { persona: string }) => account.persona === "connective_labs");
    expect(labs.topics).toEqual(["founder time"]);
    expect(labs.metrics.replies).toBe(3);
    expect(labs.metrics.profile_visits).toBe(120);
    expect(labs.metrics.clicks).toBe(15);
    expect(labs.metrics.inbound_leads).toBe(2);
  });

  it("shows an unavailable metric as missing, never as 0, including in a total", async () => {
    const body = await (await call(statsRoute, "/api/status/stats", `Bearer ${GROK_KEY}`)).json();
    const leon = body.accounts.find((account: { persona: string }) => account.persona === "leon");

    // One record cannot supply shares, so the account total is unknown, not 5 and not 0.
    expect(leon.metrics.shares).toBeNull();
    expect(leon.metrics.dm_shares).toBeNull();
    expect(leon.missing).toEqual(
      expect.arrayContaining(["shares", "dm_shares", "inbound_leads"]),
    );
    expect(leon.metrics.likes).not.toBeNull();
  });

  it("counts a post once when stats-pull captured it on several days", async () => {
    setStore(
      createStore({
        stats: [
          { id: "stats-post-1-old", draft_id: "draft-post-1", platform: "x", captured_at: at(-2), impressions: 100, reach: 40, likes: 10, comments: 0, shares: 1, saves: 0, followers: 500, persona: "leon", topic: "pitching", source: "platform_api", missing: [] },
          { id: "stats-post-1-new", draft_id: "draft-post-1", platform: "x", captured_at: at(-1), impressions: 250, reach: 90, likes: 20, comments: 1, shares: 2, saves: 1, followers: 520, persona: "leon", topic: "pitching", source: "platform_api", missing: [] },
          { id: "stats-post-2", draft_id: "draft-post-2", platform: "x", captured_at: at(-1), impressions: 50, reach: 20, likes: 5, comments: 0, shares: 0, saves: 1, followers: 520, persona: "leon", topic: "hiring", source: "platform_api", missing: [] },
        ],
      }),
    );

    const body = await (await call(statsRoute, "/api/status/stats", `Bearer ${GROK_KEY}`)).json();
    const account = body.accounts[0];

    expect(account.records).toBe(2);
    expect(account.metrics.impressions).toBe(300);
    expect(account.metrics.likes).toBe(25);
    expect(account.metrics.followers).toBe(520);
    expect(account.topics).toEqual(["pitching", "hiring"]);
  });

  it("filters stats since a date and refuses an unparseable one", async () => {
    const body = await (await call(statsRoute, `/api/status/stats?since=${sgtDay(0)}`, `Bearer ${GROK_KEY}`)).json();
    const leon = body.accounts.find((account: { persona: string }) => account.persona === "leon");
    expect(leon.records).toBe(1);
    expect(leon.metrics.impressions).toBe(100);

    const response = await call(statsRoute, "/api/status/stats?since=last-week", `Bearer ${GROK_KEY}`);
    expect(response.status).toBe(400);
  });

  it("matches past posts by topic without returning the full post text", async () => {
    const body = await (await call(historyRoute, "/api/status/history?q=pricing", `Bearer ${GROK_KEY}`)).json();

    expect(body.posts).toEqual([
      {
        id: "history-a",
        identity: "leon",
        platform: "linkedin",
        posted_at: at(-30),
        url: "https://example.com/posts/placeholder-001",
        topic: "agency pricing",
        summary: "Retainers versus hourly.",
      },
    ]);
  });

  it("refuses a history call with no topic", async () => {
    expect((await call(historyRoute, "/api/status/history", `Bearer ${GROK_KEY}`)).status).toBe(400);
  });
});

describe("T21 status API: no route accepts POST, PUT, PATCH or DELETE", () => {
  it("exports GET only", () => {
    for (const [path, route] of ROUTES) {
      for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
        expect(Object.hasOwn(route, method), `${path} must not export ${method}`).toBe(false);
      }
    }
  });
});

describe("T21 status API: no blocklisted client name is returned", () => {
  const CLIENT = "Zephyr Holdings";

  beforeEach(() => {
    vi.stubEnv("GUARDRAIL_CLIENT_BLOCKLIST", CLIENT);
    setStore(
      createStore({
        takes: [
          { ...structuredClone(TAKES[0]), id: "take-named", topic: "why Zephyr Holdings stalled", stance: "A pitch to zephyr-holdings." },
        ],
        drafts: structuredClone(DRAFTS),
        stats: [{ ...structuredClone(STATS[0]), topic: "ZEPHYR HOLDINGS launch" }],
        history: [
          { ...structuredClone(HISTORY[0]), id: "history-named-topic", topic: "Zephyr Holdings", summary: "Work for Zephyr Holdings." },
          { ...structuredClone(HISTORY[1]), id: "history-named-summary", topic: "agency pricing", summary: "Built for Zephyr Holdings." },
        ],
        jobRuns: [
          { job: "news-sweep", started_at: at(-1), finished_at: at(-1), result: "failed", error: "Zephyr Holdings API refused" },
        ],
      }),
    );
  });

  it("replaces each free-text field that names a blocklisted client", async () => {
    const takes = await (await call(takesRoute, "/api/status/takes", `Bearer ${GROK_KEY}`)).json();
    expect(takes.takes[0].topic).toBe("[withheld]");
    expect(takes.takes[0].stance).toBe("[withheld]");

    const stats = await (await call(statsRoute, "/api/status/stats", `Bearer ${GROK_KEY}`)).json();
    expect(stats.accounts[0].topics).toEqual(["[withheld]"]);

    const history = await (await call(historyRoute, "/api/status/history?q=pricing", `Bearer ${GROK_KEY}`)).json();
    expect(history.posts).toHaveLength(1);
    expect(history.posts[0].topic).toBe("agency pricing");
    expect(history.posts[0].summary).toBe("[withheld]");
  });

  it("never matches a query against a withheld topic, so the name cannot be confirmed", async () => {
    const body = await (await call(historyRoute, "/api/status/history?q=zephyr", `Bearer ${GROK_KEY}`)).json();
    expect(body.posts).toEqual([]);

    const holdings = await (await call(historyRoute, "/api/status/history?q=holdings", `Bearer ${GROK_KEY}`)).json();
    expect(holdings.posts).toEqual([]);
  });

  it("leaves an invented name that is not on the blocklist alone", async () => {
    vi.stubEnv("GUARDRAIL_CLIENT_BLOCKLIST", "Some Other Name");
    setStore(
      createStore({
        takes: [{ ...structuredClone(TAKES[0]), id: "take-plain", topic: "a plain topic", stance: "No client named." }],
      }),
    );

    const takes = await (await call(takesRoute, "/api/status/takes", `Bearer ${GROK_KEY}`)).json();
    expect(takes.takes[0].topic).toBe("a plain topic");
  });
});

describe("T21 status API: rate limit per key and logged calls", () => {
  it("allows the limit and then refuses the same key until the window passes", () => {
    let clock = 1_000;
    const limiter = createRateLimiter({ limit: 3, windowMs: 60_000, now: () => clock });

    expect(limiter.check("grok").allowed).toBe(true);
    expect(limiter.check("grok").allowed).toBe(true);
    expect(limiter.check("grok").allowed).toBe(true);
    const refused = limiter.check("grok");
    expect(refused.allowed).toBe(false);
    expect(refused.retryAfterSeconds).toBe(60);

    expect(limiter.check("cursor").allowed).toBe(true);

    clock += 60_000;
    expect(limiter.check("grok").allowed).toBe(true);
  });

  it("answers 429 for one key over the limit while another key still gets data", async () => {
    let response: Response | undefined;
    for (let attempt = 0; attempt < 61; attempt += 1) {
      response = await call(overviewRoute, "/api/status", `Bearer ${GROK_KEY}`);
    }

    expect(response?.status).toBe(429);
    expect(response?.headers.get("retry-after")).toBe("60");
    expect(await response?.json()).toEqual({
      error: "rate limited",
      retry_after_seconds: 60,
    });

    expect((await call(overviewRoute, "/api/status", `Bearer ${CURSOR_KEY}`)).status).toBe(200);
  });

  it("logs every call with the key's label and never the key", async () => {
    await call(takesRoute, "/api/status/takes", `Bearer ${CURSOR_KEY}`);
    await call(takesRoute, "/api/status/takes", "Bearer wrong-key");
    await call(takesRoute, "/api/status/takes");

    const lines = vi.mocked(console.log).mock.calls.map((args) => args.join(" "));
    expect(lines.some((line) => line.includes("/api/status/takes") && line.includes("cursor"))).toBe(true);
    expect(lines.some((line) => line.includes("unauthenticated"))).toBe(true);
    for (const line of lines) {
      expect(line).not.toContain(CURSOR_KEY);
      expect(line).not.toContain(GROK_KEY);
      expect(line).not.toContain("wrong-key");
    }
  });
});
