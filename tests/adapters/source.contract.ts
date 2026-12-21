import { describe, expect, it } from "vitest";
import type { SourceAdapter, SourceDoc } from "../../src/adapters/source";
import { expectInvalidInput, expectNonEmptyName, useNoNetwork } from "./support";

// Invented call notes: no client names, no real people.
const DOCS: SourceDoc[] = [
  {
    id: "note-1",
    startedAt: "2026-01-10T09:00:00.000Z",
    title: "Weekly planning call",
    transcript: "speaker-a: we agreed to publish two posts a week.\nspeaker-b: Tuesday and Friday, then.",
    speakers: ["speaker-a", "speaker-b"],
    offRecord: false,
  },
  {
    id: "note-2",
    startedAt: "2026-01-12T09:00:00.000Z",
    transcript: "speaker-a: this part is off the record.",
    offRecord: true,
  },
];

export type SourceFactory = (docs?: SourceDoc[]) => SourceAdapter;

// Every SourceAdapter implementation must behave this way (T01b contract suite). A real
// provider reuses this function with its own fixtures or sandbox. namesSpeakers is false for a
// provider that gets no speaker list from its vendor.
export function runSourceContract(makeAdapter: SourceFactory, { namesSpeakers = true } = {}): void {
  describe("SourceAdapter contract", () => {
    useNoNetwork();

    it("exposes a non-empty name (T01b: every adapter exposes readonly name)", () => {
      expectNonEmptyName(makeAdapter());
    });

    it("get returns the seeded doc in its documented shape (T01b: happy path returns the documented shape)", async () => {
      const doc = await makeAdapter(DOCS).get("note-1");
      const { speakers, ...unnamed } = DOCS[0];
      expect(doc).toEqual(namesSpeakers ? { ...unnamed, speakers } : unnamed);
      expect(typeof doc.transcript).toBe("string");
      expect(Number.isNaN(Date.parse(doc.startedAt))).toBe(false);
    });

    it("listSince returns only docs started at or after the date, newest-complete set (T01b: happy path)", async () => {
      const docs = await makeAdapter(DOCS).listSince("2026-01-11T00:00:00.000Z");
      expect(docs.map((doc) => doc.id)).toEqual(["note-2"]);
    });

    it("listSince from before every doc returns them all (T01b: happy path)", async () => {
      const docs = await makeAdapter(DOCS).listSince("2026-01-01T00:00:00.000Z");
      expect(docs.map((doc) => doc.id)).toEqual(["note-1", "note-2"]);
    });

    it("keeps offRecord on the doc rather than dropping it (T01b: SourceDoc.offRecord)", async () => {
      const doc = await makeAdapter(DOCS).get("note-2");
      expect(doc.offRecord).toBe(true);
    });

    it("rejects an unparseable sinceIso with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter(DOCS);
      await expectInvalidInput(adapter, () => adapter.listSince("not-a-date"));
    });

    it("rejects an empty sinceIso with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter(DOCS);
      await expectInvalidInput(adapter, () => adapter.listSince(""));
    });

    it("rejects an unknown id with invalid_input, never a raw error (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter(DOCS);
      await expectInvalidInput(adapter, () => adapter.get("note-does-not-exist"));
    });
  });
}
