import { describe, expect, it } from "vitest";
import { readTitle, titledOffRecord } from "../src/adapters/providers/shared/notes";
import type { SourceDoc } from "../src/adapters/source";
import { captureSources } from "../lib/sources/capture";
import { onlyUsable } from "../lib/sources/only-usable";

// Intent: docs/handoff/WAVE-2-BRIEF.md, W2-C, tickets/T04-capture-sources-job.md and
// tickets/T26-only-calls-leon-marks.md. All calls are invented.

const call: SourceDoc = {
  id: "note-1",
  startedAt: "2026-01-10T09:00:00.000Z",
  title: "Weekly planning call",
  transcript: "speaker-a: we agreed to publish two posts a week.",
  usable: true,
  offRecord: false,
};
// A title that was only the tag leaves none to keep.
const untitled: SourceDoc = {
  id: "note-2",
  startedAt: "2026-01-11T09:00:00.000Z",
  transcript: "speaker-a: yes.",
  usable: true,
  offRecord: false,
};
const private_: SourceDoc = {
  id: "note-3",
  startedAt: "2026-01-12T09:00:00.000Z",
  title: "Off the record",
  transcript: "",
  usable: false,
  offRecord: true,
};
const unmarked: SourceDoc = {
  id: "note-4",
  startedAt: "2026-01-13T09:00:00.000Z",
  title: "Supplier catch-up",
  transcript: "",
  usable: false,
  offRecord: false,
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

  it("drops the off record and unmarked docs and keeps the rest (T26: onlyUsable)", () => {
    expect(onlyUsable([call, private_, untitled, unmarked])).toEqual([call, untitled]);
  });
});

describe("the [use] mark in a call's title (T26)", () => {
  it.each([
    ["[use] Pricing review", "Pricing review"],
    ["Pricing review [USE]", "Pricing review"],
    ["Pricing [Use] review", "Pricing review"],
    ["[use]Pricing review", "Pricing review"],
  ])("lets %j in and keeps the title %j", (title, kept) => {
    expect(readTitle(title)).toEqual({ title: kept, usable: true, offRecord: false });
  });

  it("keeps no title where the tag was all of it", () => {
    expect(readTitle("[use]")).toEqual({ usable: true, offRecord: false });
  });

  it.each(["Pricing review", "How we use AI", "(use) Pricing review", "[used] Pricing review"])(
    "leaves %j out",
    (title) => {
      expect(readTitle(title)).toEqual({ title, usable: false, offRecord: false });
    },
  );

  it("leaves out a call with no title", () => {
    expect(readTitle(undefined)).toEqual({ usable: false, offRecord: false });
  });

  it.each([
    ["[use] Off the record: hiring", "Off the record: hiring"],
    ["Pricing (off record) [use]", "Pricing (off record)"],
  ])("lets off the record win in %j", (title, kept) => {
    expect(readTitle(title)).toEqual({ title: kept, usable: false, offRecord: true });
  });
});

describe("source capture (T04: two runs on the same notes create each source once)", () => {
  it("makes one record per call, keyed by meeting id, and none for an off record call", () => {
    const records = captureSources(new Map(), [call, private_, untitled, unmarked]);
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
