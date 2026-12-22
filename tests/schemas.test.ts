import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  POSITION_PILLARS as LIBRARY_PILLARS,
  POSITION_STATUSES as LIBRARY_STATUSES,
  type OpinionPosition,
} from "../lib/opinions/types.ts";
import {
  PILLARS,
  POSITION_STATUSES,
  type Anchor,
  type Asset,
  type Draft,
  type HistoryPost,
  type NewsPrompt,
  type Position,
  type ReportRecord,
  type SourceRecord,
  type StatsRecord,
  type TakeBankEntry,
} from "../lib/schemas/types.ts";
import { createStore, seedRecords } from "../lib/store";

// T02's expected values are typed from docs/handoff/STARTER-BRIEF.md, and T24's from
// tickets/T24-pillars-and-positions.md. `npm run typecheck` checks the annotated shapes.

describe("T02 schemas: Kenji's field changes", () => {
  it("Asset.source is vendor-neutral: provider and kind, with a provider such as elevenlabs", () => {
    const asset: Asset = {
      id: "asset-placeholder-1",
      draft_id: "draft-placeholder-1",
      kind: "voice_mp3",
      drive_file_id: "drive-placeholder-1",
      source: { provider: "elevenlabs", kind: "voice" },
      ai_generated: true,
    };
    expect(asset.source.provider).toBe("elevenlabs");
  });

  it("StatsRecord carries each new field, and unavailable fields are listed as missing, not zero", () => {
    const stats: StatsRecord = {
      id: "stats-placeholder-1",
      draft_id: "draft-placeholder-1",
      platform: "substack_notes",
      captured_at: "2026-12-21T00:00:00.000Z",
      impressions: 120,
      reach: 90,
      likes: 4,
      comments: 1,
      shares: 0,
      saves: 0,
      followers: 310,
      persona: "connective_labs",
      topic: "placeholder topic",
      source: "csv_import",
      missing: ["replies", "profile_visits", "clicks", "inbound_leads"],
    };
    expect(stats.profile_visits).toBeUndefined();
    expect(stats.missing).toContain("profile_visits");
  });

  it("Draft accepts the substack platforms at the type level", () => {
    const draft: Draft = {
      id: "draft-placeholder-2",
      take_id: "take-placeholder-1",
      identity: "leon",
      platform: "substack",
      format: "text",
      body: "placeholder body",
      ai_label_required: false,
      status: "draft",
    };
    expect(draft.platform).toBe("substack");
  });
});

describe("T24: pillars, positions and the new record fields", () => {
  it("builds one of each new record, and the store holds them", () => {
    const source: SourceRecord = {
      id: "source-placeholder-1",
      title: "Weekly planning call",
      meeting_id: "meeting-placeholder-1",
      started_at: "2026-12-18T02:00:00.000Z",
      off_record: false,
      mined_at: "2026-12-18T15:30:00.000Z",
    };
    const position: Position = {
      id: "position-placeholder-1",
      pillar: "upkeep",
      topic: "upkeep",
      tool: "booking system",
      view: "Budget for upkeep before you build.",
      owner_version: "Ask who picks up the phone.",
      sources: [{ url: "https://example.com/sources/upkeep", title: "A public source", checked_on: "2026-12-19" }],
      prediction: "More owners will ask about upkeep before price.",
      status: "current",
      first_held: "2026-12-18",
      last_said: "2026-12-18",
      recheck_on: "2027-03-18",
      result: "open",
      replaces: "position-placeholder-0",
    };
    const anchor: Anchor = {
      id: "anchor-placeholder-1",
      kind: "house_note",
      title: "The Connective Take",
      pillar: "market",
      edition: "v0.1",
      published_on: "2026-12-22",
      next_check_on: "2027-03-22",
      url: "https://example.com/house-note",
    };
    const prompt: NewsPrompt = {
      id: "prompt-placeholder-1",
      news_url: "https://example.com/news/grant",
      headline: "A new grant for small firms",
      options: ["Grants sell tools nobody maintains.", "Take it, but price the upkeep.", "Skip it."],
      status: "open",
    };
    const report: ReportRecord = {
      id: "report-placeholder-1",
      week_of: "2026-12-21",
      body: "No first calls this week.",
      made_at: "2026-12-28T00:00:00.000Z",
    };
    const records = {
      sources: [source],
      positions: [position],
      anchors: [anchor],
      prompts: [prompt],
      reports: [report],
    };

    expect(createStore(records)).toMatchObject(records);
  });

  it("an old take without the new fields is still a take, beside records that carry them", () => {
    const oldTake: TakeBankEntry = {
      id: "take-placeholder-1",
      words: "Ask who picks up the phone in month six.",
      speaker: "Leon",
      date: "2026-12-18",
      source_ref: "meeting-placeholder-1",
      source_type: "call",
      topic: "upkeep",
      stance: "Upkeep is the real cost.",
      heat: 7,
      status: "fresh",
      identities: ["leon"],
      categories: [],
    };
    const judged: TakeBankEntry = {
      ...oldTake,
      id: "take-placeholder-2",
      pillar: "upkeep",
      position_id: "position-placeholder-1",
      edited_words: "Ask who answers when it breaks.",
      rerun_of: "history-placeholder-1",
      judged_on: "2026-12-20",
      judge_pass: true,
      judge_reason: "Says something owners can act on.",
      shortlisted_on: "2026-12-20",
    };
    const posted: Draft = {
      id: "draft-placeholder-3",
      take_id: judged.id,
      identity: "leon",
      platform: "linkedin",
      format: "text",
      body: "Ask who answers when it breaks.",
      ai_label_required: false,
      status: "posted",
      pillar: "upkeep",
      position_id: "position-placeholder-1",
      posted_at: "2026-12-21T01:00:00.000Z",
      posted_url: "https://example.com/posts/upkeep",
    };
    const counted: StatsRecord = {
      id: "stats-placeholder-2",
      draft_id: posted.id,
      platform: "linkedin",
      captured_at: "2026-12-22T01:00:00.000Z",
      impressions: 240,
      reach: 180,
      likes: 9,
      comments: 2,
      shares: 1,
      saves: 3,
      followers: 900,
      persona: "leon",
      pillar: "upkeep",
      source: "manual",
      missing: ["dm_shares"],
    };
    const past: HistoryPost = {
      id: "history-placeholder-2",
      identity: "leon",
      platform: "linkedin",
      posted_at: "2026-12-21T01:00:00.000Z",
      url: "https://example.com/posts/upkeep",
      text: "Ask who answers when it breaks.",
      summary: "Upkeep after the build.",
      topic: "upkeep",
      pillar: "upkeep",
      source: "published",
    };

    const store = createStore({ takes: [oldTake, judged], drafts: [posted], stats: [counted], history: [past] });

    expect(store.takes).toEqual([oldTake, judged]);
  });

  it("the made-up records hold a take in each pillar and a current position", () => {
    const seed = seedRecords(new Date("2026-12-22T00:00:00.000Z"));

    for (const pillar of PILLARS) {
      expect(seed.takes.some((take) => take.pillar === pillar), pillar).toBe(true);
    }
    expect(seed.positions.some((position) => position.status === "current")).toBe(true);
  });

  it("keeps the opinion library's pillars, statuses and field names, so its positions can join", () => {
    // Stops `npm run typecheck` when the library's position has a field a Position lacks.
    const sameNames: [Exclude<keyof OpinionPosition, keyof Position>] extends [never] ? true : never = true;

    expect(sameNames).toBe(true);
    expect([...PILLARS]).toEqual([...LIBRARY_PILLARS]);
    expect([...POSITION_STATUSES]).toEqual([...LIBRARY_STATUSES]);
  });

  it("the Notion database file is gone, so nothing can import it", () => {
    expect(existsSync(new URL("../lib/schemas/notion-databases.ts", import.meta.url))).toBe(false);
  });
});
