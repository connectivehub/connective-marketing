import { describe, expect, it } from "vitest";
import {
  POSITION_PILLARS as LIBRARY_PILLARS,
  POSITION_STATUSES as LIBRARY_STATUSES,
  type OpinionPosition,
} from "../lib/opinions/types.ts";
import {
  PILLARS,
  POSITION_STATUSES,
  type Asset,
  type Draft,
  type HistoryPost,
  type Position,
  type TakeBankEntry,
} from "../lib/schemas/types.ts";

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

    expect(oldTake.pillar).toBeUndefined();
    expect([judged.pillar, posted.pillar, past.pillar]).toEqual(["upkeep", "upkeep", "upkeep"]);
  });

  it("keeps the opinion library's pillars, statuses and field names, so its positions can join", () => {
    // Stops `npm run typecheck` when the library's position has a field a Position lacks.
    const sameNames: [Exclude<keyof OpinionPosition, keyof Position>] extends [never] ? true : never = true;

    expect(sameNames).toBe(true);
    expect([...PILLARS]).toEqual([...LIBRARY_PILLARS]);
    expect([...POSITION_STATUSES]).toEqual([...LIBRARY_STATUSES]);
  });
});
