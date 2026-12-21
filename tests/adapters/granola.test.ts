import { describe, expect, it, vi } from "vitest";
import { GranolaSourceAdapter } from "../../src/adapters/providers/granola/source";
import type { Fetch } from "../../src/adapters/providers/shared/http";
import { getAdapters } from "../../src/adapters/registry";
import type { SourceDoc } from "../../src/adapters/source";
import { adapterErrorFrom, expectFailure, stallingFetch, useNoNetwork } from "./support";
import { runSourceContract } from "./source.contract";

// Intent: docs/handoff/WAVE-2-BRIEF.md, W2-C. Reply shapes follow Granola's public API
// reference for GET /v1/notes and GET /v1/notes/{note_id}. All names are invented.

const KEY = "test-key-7c1e";
const API = "https://public-api.granola.ai/v1";
const SINCE = "2026-03-02T00:00:00.000Z";

interface Segment {
  speaker: { source: string; attribution?: string; diarization_label?: string; name?: string };
  text: string;
  start_time: string;
}

interface Note {
  id: string;
  title: string | null;
  owner?: { name: string; email: string };
  created_at: string;
  deleted_at: string | null;
  calendar_event?: { scheduled_start_time: string } | null;
  transcript: Segment[] | null;
}

function note(id: string, startedAt: string, over: Partial<Note> = {}): Note {
  return {
    id,
    title: "Pricing review",
    owner: { name: "Sam Tan", email: "sam@example.com" },
    created_at: startedAt,
    deleted_at: null,
    calendar_event: null,
    transcript: [
      { speaker: { source: "microphone", attribution: "me" }, text: "We charge by outcome now.", start_time: startedAt },
    ],
    ...over,
  };
}

// Serves the notes one list page per array, as the vendor's cursor does.
function vendor(...pages: Note[][]) {
  return vi.fn<Fetch>(async (input) => {
    const url = new URL(String(input));
    if (url.pathname === "/v1/notes") {
      const index = Number(url.searchParams.get("cursor") ?? 0);
      const hasMore = index + 1 < pages.length;
      return Response.json({
        notes: (pages[index] ?? []).map(({ transcript: _words, ...summary }) => summary),
        hasMore,
        cursor: hasMore ? String(index + 1) : null,
      });
    }
    const found = pages.flat().find((n) => url.pathname === `/v1/notes/${n.id}`);
    return found ? Response.json(found) : Response.json({ code: "NOTE_NOT_FOUND" }, { status: 404 });
  });
}

function adapterOver(fetch: Fetch) {
  return new GranolaSourceAdapter({ apiKey: KEY, fetch });
}

const urls = (fetch: ReturnType<typeof vendor>) => fetch.mock.calls.map(([url]) => String(url));

runSourceContract((docs: SourceDoc[] = []) =>
  adapterOver(
    vendor(
      docs.map((doc) =>
        note(doc.id, doc.startedAt, {
          // The title is how a call is marked off the record.
          title: doc.offRecord ? "Off the record" : (doc.title ?? null),
          transcript: doc.transcript.split("\n").map((line) => {
            const [name, ...words] = line.split(": ");
            return { speaker: { source: "speaker", name }, text: words.join(": "), start_time: doc.startedAt };
          }),
        }),
      ),
    ),
  ),
);

describe("Granola source adapter (Wave 2 brief, W2-C)", () => {
  useNoNetwork();

  it("asks for notes updated since the date, then for each note's transcript", async () => {
    const fetch = vendor([note("not_1d3tmYTlCICgjy", "2026-03-03T02:00:00Z")]);
    await adapterOver(fetch).listSince(SINCE);

    expect(urls(fetch)).toEqual([
      `${API}/notes?updated_after=2026-03-02T00%3A00%3A00.000Z&page_size=30`,
      `${API}/notes/not_1d3tmYTlCICgjy?include=transcript`,
    ]);
    for (const [, init] of fetch.mock.calls) {
      expect(new Headers(init?.headers).get("authorization")).toBe(`Bearer ${KEY}`);
    }
  });

  it("follows the cursor through every page and returns the calls oldest first", async () => {
    const fetch = vendor(
      [note("not_bbbbbbbbbbbbbb", "2026-03-05T02:00:00Z")],
      [note("not_aaaaaaaaaaaaaa", "2026-03-03T02:00:00Z")],
    );
    const docs = await adapterOver(fetch).listSince(SINCE);

    expect(docs.map((doc) => doc.id)).toEqual(["not_aaaaaaaaaaaaaa", "not_bbbbbbbbbbbbbb"]);
    expect(urls(fetch)[1]).toBe(`${API}/notes?updated_after=2026-03-02T00%3A00%3A00.000Z&page_size=30&cursor=1`);
  });

  it("leaves out a call that started before the date even though its note changed since", async () => {
    const fetch = vendor([note("not_oldoldoldoldol", "2026-02-20T02:00:00Z"), note("not_newnewnewnewne", "2026-03-03T02:00:00Z")]);
    const docs = await adapterOver(fetch).listSince(SINCE);
    expect(docs.map((doc) => doc.id)).toEqual(["not_newnewnewnewne"]);
  });

  it("skips a deleted note without reading it", async () => {
    const fetch = vendor([note("not_gonegonegonego", "2026-03-03T02:00:00Z", { deleted_at: "2026-03-04T00:00:00Z" })]);
    await expect(adapterOver(fetch).listSince(SINCE)).resolves.toEqual([]);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("names each line by the speaker's name, the note's owner or the diarization label", async () => {
    const at = (minute: number) => `2026-03-03T02:0${minute}:00Z`;
    const fetch = vendor([
      note("not_1d3tmYTlCICgjy", at(5), {
        transcript: [
          { speaker: { source: "microphone", attribution: "me" }, text: "We charge by outcome now.", start_time: at(0) },
          { speaker: { source: "speaker", diarization_label: "Speaker B" }, text: "Since when?", start_time: at(1) },
          { speaker: { source: "speaker", name: "Priya", diarization_label: "Speaker C" }, text: "Since January.", start_time: at(2) },
          { speaker: { source: "microphone", attribution: "me" }, text: "Yes.", start_time: at(3) },
        ],
      }),
    ]);

    await expect(adapterOver(fetch).get("not_1d3tmYTlCICgjy")).resolves.toEqual({
      id: "not_1d3tmYTlCICgjy",
      startedAt: "2026-03-03T02:00:00.000Z",
      title: "Pricing review",
      transcript: "Sam Tan: We charge by outcome now.\nSpeaker B: Since when?\nPriya: Since January.\nSam Tan: Yes.",
      speakers: ["Sam Tan", "Speaker B", "Priya"],
      offRecord: false,
    });
  });

  it.each([
    ["the calendar's start", { scheduled_start_time: "2026-03-03T03:00:00+08:00" }, "2026-03-02T19:00:00.000Z"],
    ["the note's creation", null, "2026-03-03T02:00:00.000Z"],
  ])("dates a call with no words from %s", async (_from, calendar_event, startedAt) => {
    const fetch = vendor([note("not_silentsilentsi", "2026-03-03T02:00:00Z", { calendar_event, transcript: [] })]);
    const doc = await adapterOver(fetch).get("not_silentsilentsi");
    expect(doc).toMatchObject({ startedAt, transcript: "" });
  });

  it("pages the transcript endpoint when the transcript is too large to come with the note", async () => {
    const segment = (text: string) => ({ speaker: { source: "speaker", name: "Priya" }, text, start_time: "2026-03-03T02:00:00Z" });
    const { transcript: _words, ...summary } = note("not_longlonglonglo", "2026-03-03T02:00:00Z");
    const fetch = vi.fn<Fetch>(async (input) => {
      const url = String(input);
      if (url.endsWith("?include=transcript")) return Response.json({ code: "TRANSCRIPT_TOO_LARGE" }, { status: 413 });
      if (url.endsWith("/transcript?page_size=100")) {
        return Response.json({ transcript: [segment("First half.")], hasMore: true, cursor: "next" });
      }
      if (url.endsWith("/transcript?page_size=100&cursor=next")) {
        return Response.json({ transcript: [segment("Second half.")], hasMore: false, cursor: null });
      }
      return Response.json(summary);
    });

    const doc = await adapterOver(fetch).get("not_longlonglonglo");
    expect(doc.transcript).toBe("Priya: First half.\nPriya: Second half.");
  });

  it("fails rather than saving an empty call when Granola withholds the transcript", async () => {
    const fetch = vendor([note("not_lockedlockedlo", "2026-03-03T02:00:00Z", { transcript: null })]);
    await expectFailure(() => adapterOver(fetch).listSince(SINCE), "auth", "granola");
  });

  it("returns nothing when there are no notes", async () => {
    await expect(adapterOver(vendor([])).listSince(SINCE)).resolves.toEqual([]);
  });

  it("ends a list request that outlives its timeout as a retryable transient error (T01b: a vendor that stops responding is transient)", async () => {
    const adapter = new GranolaSourceAdapter({ apiKey: KEY, fetch: stallingFetch(), timeoutMs: 5 });
    const error = await expectFailure(() => adapter.listSince(SINCE), "transient", "granola");
    expect(error.retryable).toBe(true);
  });

  it.each([
    ["an empty body", ""],
    ["a null body", "null"],
    ["a bare string", '"a note"'],
    ["an array", "[]"],
    ["an object without a transcript", "{}"],
  ])(
    "reports a note reply that is %s as unknown (T01b: a malformed vendor reply yields AdapterError, never a raw error)",
    async (_name, reply) => {
      const adapter = adapterOver(async () => new Response(reply));
      await expectFailure(() => adapter.get("not_1d3tmYTlCICgjy"), "unknown", "granola");
    },
  );

  it("reports a transcript page that carries no transcript list as unknown (T01b: a malformed vendor reply yields AdapterError)", async () => {
    const fetch = vi.fn<Fetch>(async (input) => {
      const url = String(input);
      if (url.endsWith("?include=transcript")) return new Response("{}", { status: 413 });
      if (url.includes("/transcript?")) return Response.json({ transcript: null });
      return Response.json({ id: "not_longlonglonglo", created_at: "2026-03-03T02:00:00Z" });
    });
    await expectFailure(() => adapterOver(fetch).get("not_longlonglonglo"), "unknown", "granola");
  });

  it("keeps a call whose paged transcript comes back empty (T01b: an empty vendor reply)", async () => {
    const fetch = vi.fn<Fetch>(async (input) => {
      const url = String(input);
      if (url.endsWith("?include=transcript")) return new Response("{}", { status: 413 });
      if (url.includes("/transcript?")) {
        return Response.json({ transcript: [], hasMore: false, cursor: null });
      }
      return Response.json({ id: "not_silentsilentsi", created_at: "2026-03-03T02:00:00Z" });
    });

    await expect(adapterOver(fetch).get("not_silentsilentsi")).resolves.toEqual({
      id: "not_silentsilentsi",
      startedAt: "2026-03-03T02:00:00.000Z",
      transcript: "",
      offRecord: false,
    });
  });

  it.each([
    [401, "auth", false],
    [403, "auth", false],
    [429, "rate_limit", true],
    [500, "transient", true],
    [400, "invalid_input", false],
  ] as const)("maps HTTP %i to %s", async (status, code, retryable) => {
    const adapter = adapterOver(async () => new Response(`bad key ${KEY}`, { status }));
    const error = await expectFailure(() => adapter.listSince(SINCE), code, "granola");
    expect(error.retryable).toBe(retryable);
    expect(error.message).not.toContain(KEY);
  });

  it.each([
    ["is not JSON", "<html>maintenance</html>"],
    ["has no list of notes", "{}"],
  ])("reports a reply that %s as unknown", async (_name, body) => {
    const adapter = adapterOver(async () => new Response(body));
    await expectFailure(() => adapter.listSince(SINCE), "unknown", "granola");
  });

  it.each([undefined, "", "   "])("fails with auth, sending nothing, when the key is %j", async (apiKey) => {
    const fetch = vendor([]);
    const adapter = new GranolaSourceAdapter({ apiKey, fetch });
    await expectFailure(() => adapter.listSince(SINCE), "auth", "granola");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("sends nothing for an empty note id", async () => {
    const fetch = vendor([]);
    const error = await adapterErrorFrom(() => adapterOver(fetch).get(" "));
    expect(error.code).toBe("invalid_input");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("is what SOURCE_PROVIDER=granola resolves to, keyed by GRANOLA_API_KEY", async () => {
    const fetch = vendor([]);
    vi.stubGlobal("fetch", fetch);
    const { source } = getAdapters({ SOURCE_PROVIDER: "granola", GRANOLA_API_KEY: KEY });

    expect(source).toBeInstanceOf(GranolaSourceAdapter);
    await source.listSince(SINCE);
    expect(new Headers(fetch.mock.calls[0][1]?.headers).get("authorization")).toBe(`Bearer ${KEY}`);
  });
});
