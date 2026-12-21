import { describe, expect, it } from "vitest";
import { titledOffRecord } from "../src/adapters/providers/shared/notes";
import type { SourceDoc } from "../src/adapters/source";
import { captureSources } from "../lib/sources/capture";
import { excludeOffRecord } from "../lib/sources/exclude-off-record";

// Intent: docs/handoff/WAVE-2-BRIEF.md, W2-C, and tickets/T04-capture-sources-job.md.
// All calls are invented.

const call: SourceDoc = {
  id: "note-1",
  startedAt: "2026-01-10T09:00:00.000Z",
  title: "Weekly planning call",
  transcript: "speaker-a: we agreed to publish two posts a week.",
  offRecord: false,
};
const untitled: SourceDoc = { id: "note-2", startedAt: "2026-01-11T09:00:00.000Z", transcript: "speaker-a: yes." };
const private_: SourceDoc = {
  id: "note-3",
  startedAt: "2026-01-12T09:00:00.000Z",
  title: "Off the record",
  transcript: "speaker-a: not for publishing.",
  offRecord: true,
};

describe("off record calls (Wave 2 brief, W2-C)", () => {
  it.each(["Off the record: hiring", "OFF-RECORD chat", "Pricing (off record)"])("reads %j as off the record", (title) => {
    expect(titledOffRecord(title)).toBe(true);
  });

  it.each(["Weekly planning call", "Record sales offsite", "Kickoff records review", undefined])(
    "reads %j as an ordinary call",
    (title) => {
      expect(titledOffRecord(title)).toBe(false);
    },
  );

  it("drops the off record docs and keeps the rest", () => {
    expect(excludeOffRecord([call, private_, untitled])).toEqual([call, untitled]);
  });
});

describe("source capture (T04: two runs on the same notes create each source once)", () => {
  it("makes one record per call, keyed by meeting id, and none for an off record call", () => {
    const records = captureSources(new Map(), [call, private_, untitled]);
    expect([...records.values()]).toEqual([
      {
        id: "source-note-1",
        title: "Weekly planning call",
        meeting_id: "note-1",
        started_at: "2026-01-10T09:00:00.000Z",
        off_record: false,
      },
      {
        id: "source-note-2",
        title: "Untitled call",
        meeting_id: "note-2",
        started_at: "2026-01-11T09:00:00.000Z",
        off_record: false,
      },
    ]);
  });

  it("adds nothing on a second run and leaves the saved record as it was", () => {
    const first = captureSources(new Map(), [call]);
    const second = captureSources(first, [{ ...call, title: "Renamed since" }]);
    expect(second.size).toBe(1);
    expect(second.get("note-1")?.title).toBe("Weekly planning call");
  });

  it("creates one record when the same call arrives twice in one run", () => {
    expect(captureSources(new Map(), [call, call]).size).toBe(1);
  });
});
