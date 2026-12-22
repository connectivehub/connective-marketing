import { describe, expect, it } from "vitest";
import type { FakeNote } from "../../src/adapters/providers/fake/source";
import type { SourceAdapter } from "../../src/adapters/source";
import { expectInvalidInput, expectNonEmptyName, useNoNetwork } from "./support";

// Invented call notes, as the note taker holds them: no client names, no real people.
const NOTES: FakeNote[] = [
  {
    id: "note-1",
    startedAt: "2026-01-10T09:00:00.000Z",
    title: "[USE] Weekly planning call",
    transcript: "speaker-a: we agreed to publish two posts a week.\nspeaker-b: Tuesday and Friday, then.",
    speakers: ["speaker-a", "speaker-b"],
  },
  {
    id: "note-2",
    startedAt: "2026-01-12T09:00:00.000Z",
    title: "[use] Hiring, off the record",
    transcript: "speaker-a: this part is off the record.",
  },
  {
    id: "note-3",
    startedAt: "2026-01-13T09:00:00.000Z",
    title: "Supplier catch-up",
    transcript: "speaker-a: nobody marked this one.",
  },
];

export type SourceFactory = (notes?: FakeNote[]) => SourceAdapter;

// Every SourceAdapter implementation must behave this way (T01b contract suite). A real
// provider reuses this function with its own fixtures or sandbox. namesSpeakers is false for a
// provider that gets no speaker list from its vendor.
export function runSourceContract(makeAdapter: SourceFactory, { namesSpeakers = true } = {}): void {
  describe("SourceAdapter contract", () => {
    useNoNetwork();

    it("exposes a non-empty name (T01b: every adapter exposes readonly name)", () => {
      expectNonEmptyName(makeAdapter());
    });

    it("get returns the seeded doc in its documented shape (T01b: happy path; T26: the tag leaves the title)", async () => {
      const doc = await makeAdapter(NOTES).get("note-1");
      const { speakers, ...unnamed } = NOTES[0]!;
      expect(doc).toEqual({
        ...unnamed,
        title: "Weekly planning call",
        ...(namesSpeakers ? { speakers } : {}),
        usable: true,
        offRecord: false,
      });
      expect(Number.isNaN(Date.parse(doc.startedAt))).toBe(false);
    });

    it("hands over no words of a call nobody marked (T26)", async () => {
      expect(await makeAdapter(NOTES).get("note-3")).toEqual({
        id: "note-3",
        startedAt: NOTES[2]!.startedAt,
        title: "Supplier catch-up",
        transcript: "",
        usable: false,
        offRecord: false,
      });
    });

    it("listSince returns only docs started at or after the date, newest-complete set (T01b: happy path)", async () => {
      const docs = await makeAdapter(NOTES).listSince("2026-01-11T00:00:00.000Z");
      expect(docs.map((doc) => doc.id)).toEqual(["note-2", "note-3"]);
    });

    it("listSince from before every doc returns them all (T01b: happy path; T26: saying which may be used)", async () => {
      const docs = await makeAdapter(NOTES).listSince("2026-01-01T00:00:00.000Z");
      expect(docs.map((doc) => [doc.id, doc.usable, doc.transcript])).toEqual([
        ["note-1", true, NOTES[0]!.transcript],
        ["note-2", false, ""],
        ["note-3", false, ""],
      ]);
    });

    it("keeps offRecord on the doc rather than dropping it (T01b: SourceDoc.offRecord; T26: it wins over the tag)", async () => {
      const doc = await makeAdapter(NOTES).get("note-2");
      expect(doc).toMatchObject({ title: "Hiring, off the record", offRecord: true, usable: false, transcript: "" });
    });

    it("rejects an unparseable sinceIso with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter(NOTES);
      await expectInvalidInput(adapter, () => adapter.listSince("not-a-date"));
    });

    it("rejects an empty sinceIso with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter(NOTES);
      await expectInvalidInput(adapter, () => adapter.listSince(""));
    });

    it("rejects an unknown id with invalid_input, never a raw error (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter(NOTES);
      await expectInvalidInput(adapter, () => adapter.get("note-does-not-exist"));
    });
  });
}
