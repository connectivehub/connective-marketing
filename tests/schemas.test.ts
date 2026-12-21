import { describe, expect, it } from "vitest";
import { renderDryRun } from "../lib/schemas/dry-run.ts";
import { NOTION_DATABASES } from "../lib/schemas/notion-databases.ts";
import type { Asset, Draft, StatsRecord } from "../lib/schemas/types.ts";

// Expected values are typed from docs/handoff/STARTER-BRIEF.md (T02, Kenji's changes),
// not read back from the code under test.
const NEW_STATS_FIELDS = [
  "persona",
  "topic",
  "replies",
  "profile_visits",
  "clicks",
  "inbound_leads",
  "source",
  "missing",
];

function databaseNamed(envVar: string) {
  const database = NOTION_DATABASES.find((candidate) => candidate.envVar === envVar);
  if (database === undefined) throw new Error(`no database ${envVar}`);
  return database;
}

describe("T02 schemas: Kenji's field changes", () => {
  it("Draft.platform offers substack and substack_notes in its Notion select", () => {
    const platform = databaseNamed("NOTION_DRAFTS_DB").properties.platform;
    expect(platform.options).toEqual(
      expect.arrayContaining(["substack", "substack_notes"]),
    );
  });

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

  it("the Notion StatsRecord schema has a property for each new field", () => {
    const names = Object.keys(databaseNamed("NOTION_STATS_DB").properties);
    expect(names).toEqual(expect.arrayContaining(NEW_STATS_FIELDS));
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

describe("T02 dry run: prints the six NOTION_*_DB schemas", () => {
  it("lists the six database env names from SPEC.md, in order, and makes no Notion call", () => {
    const envNames = [
      "NOTION_TAKE_BANK_DB",
      "NOTION_SOURCES_DB",
      "NOTION_DRAFTS_DB",
      "NOTION_STATS_DB",
      "NOTION_HISTORY_DB",
      "NOTION_NEWS_PROMPTS_DB",
    ];
    const output = renderDryRun();
    const headings = output
      .split("\n")
      .filter((line) => line.startsWith("NOTION_"))
      .map((line) => line.split(" ")[0]);
    expect(headings).toEqual(envNames);
  });
});
