import { describe, expect, it, vi } from "vitest";
import { NotionSourceAdapter } from "../../src/adapters/providers/notion/source";
import type { Fetch } from "../../src/adapters/providers/shared/http";
import { getAdapters } from "../../src/adapters/registry";
import { adapterErrorFrom, expectFailure, stallingFetch, useNoNetwork } from "./support";
import { runSourceContract } from "./source.contract";

// Intent: docs/handoff/WAVE-2-BRIEF.md, W2-C, and tickets/T26-only-calls-leon-marks.md. Reply
// shapes follow Notion's API reference for POST /v1/blocks/meeting_notes/query and the block
// endpoints. All words are invented.

const TOKEN = "test-token-91bd";
const API = "https://api.notion.com/v1";
const SINCE = "2026-03-02T00:00:00.000Z";

interface Paragraph {
  id: string;
  text: string;
  children?: Paragraph[];
}

interface Note {
  id: string;
  title: string;
  status: string;
  edited: string;
  inTrash?: boolean;
  recording?: string;
  calendar?: string;
  lines: Paragraph[];
}

function note(id: string, startedAt: string, over: Partial<Note> = {}): Note {
  return {
    id,
    title: "[use] Pricing review",
    status: "notes_ready",
    edited: startedAt,
    recording: startedAt,
    lines: [{ id: `${id}-line`, text: "We charge by outcome now." }],
    ...over,
  };
}

const rich = (text: string) => (text ? [{ type: "text", plain_text: text }] : []);

function block(n: Note) {
  return {
    object: "block",
    id: n.id,
    type: "meeting_notes",
    created_time: "2026-03-01T00:00:00.000Z",
    last_edited_time: n.edited,
    has_children: false,
    in_trash: n.inTrash ?? false,
    meeting_notes: {
      title: rich(n.title),
      status: n.status,
      children: { transcript_block_id: `${n.id}-transcript` },
      ...(n.recording ? { recording: { start_time: n.recording } } : {}),
      ...(n.calendar ? { calendar_event: { start_time: n.calendar } } : {}),
    },
  };
}

function paragraph(line: Paragraph) {
  return {
    object: "block",
    id: line.id,
    type: "paragraph",
    has_children: line.children !== undefined,
    paragraph: { rich_text: rich(line.text) },
  };
}

function vendor(notes: Note[]) {
  const find = (lines: Paragraph[], id: string): Paragraph | undefined =>
    lines.find((l) => l.id === id) ?? lines.flatMap((l) => find(l.children ?? [], id) ?? [])[0];

  return vi.fn<Fetch>(async (input) => {
    const path = new URL(String(input)).pathname.replace("/v1/blocks/", "");
    if (path === "meeting_notes/query") {
      return Response.json({ results: notes.map(block), has_more: false });
    }
    const [id, children] = path.split("/");
    if (!children) {
      const found = notes.find((n) => n.id === id);
      return found ? Response.json(block(found)) : Response.json({ code: "object_not_found" }, { status: 404 });
    }
    const lines =
      notes.find((n) => `${n.id}-transcript` === id)?.lines ??
      notes.map((n) => find(n.lines, id)).find(Boolean)?.children ??
      [];
    return Response.json({ results: lines.map(paragraph), has_more: false, next_cursor: null });
  });
}

function adapterOver(fetch: Fetch) {
  return new NotionSourceAdapter({ token: TOKEN, fetch });
}

const body = (init?: RequestInit) => JSON.parse(String(init?.body));
const after = (date: string, time: string) => ({
  property: "last_edited_time",
  filter: {
    operator: "date_is_on_or_after",
    value: { type: "exact", value: { type: "datetime", start_date: date, start_time: time, time_zone: "UTC" } },
  },
});

runSourceContract(
  (notes = []) =>
    adapterOver(
      vendor(
        notes.map((seed) =>
          note(seed.id, seed.startedAt, {
            title: seed.title ?? "",
            lines: seed.transcript.split("\n").map((text, index) => ({ id: `${seed.id}-${index}`, text })),
          }),
        ),
      ),
    ),
  { namesSpeakers: false },
);

describe("Notion meeting notes source adapter (Wave 2 brief, W2-C)", () => {
  useNoNetwork();

  it("queries the meeting notes edited since the date, then reads the transcript blocks", async () => {
    const fetch = vendor([note("a1", "2026-03-03T02:00:00.000Z")]);
    await adapterOver(fetch).listSince("2026-03-02T08:30:45.000Z");

    expect(fetch.mock.calls.map(([url, init]) => `${init?.method} ${url}`)).toEqual([
      `POST ${API}/blocks/meeting_notes/query`,
      `GET ${API}/blocks/a1-transcript/children?page_size=100`,
    ]);
    expect(body(fetch.mock.calls[0][1])).toEqual({
      filter: after("2026-03-02", "08:30"),
      sort: [{ property: "last_edited_time", direction: "ascending" }],
      limit: 50,
    });
    for (const [, init] of fetch.mock.calls) {
      const headers = new Headers(init?.headers);
      expect(headers.get("authorization")).toBe(`Bearer ${TOKEN}`);
      expect(headers.get("notion-version")).toBe("2026-03-11");
    }
  });

  it("never asks for the transcript of a call that is not marked, or is off the record (T26)", async () => {
    const fetch = vendor([
      note("unmarked", "2026-03-03T02:00:00.000Z", { title: "Pricing review" }),
      note("untitled", "2026-03-04T02:00:00.000Z", { title: "" }),
      note("both", "2026-03-05T02:00:00.000Z", { title: "[use] Hiring, off the record" }),
      note("marked", "2026-03-06T02:00:00.000Z", { title: "Supplier catch-up [USE]" }),
    ]);
    const docs = await adapterOver(fetch).listSince(SINCE);

    expect(fetch.mock.calls.slice(1).map(([url]) => String(url))).toEqual([
      `${API}/blocks/marked-transcript/children?page_size=100`,
    ]);
    expect(docs.map((doc) => [doc.id, doc.usable, doc.transcript])).toEqual([
      ["unmarked", false, ""],
      ["untitled", false, ""],
      ["both", false, ""],
      ["marked", true, "We charge by outcome now."],
    ]);
  });

  it("gets an unmarked call by its id without asking for the transcript (T26)", async () => {
    const fetch = vendor([note("a1", "2026-03-03T02:00:00.000Z", { title: "Pricing review" })]);
    await adapterOver(fetch).get("a1");
    expect(fetch.mock.calls.map(([url]) => String(url))).toEqual([`${API}/blocks/a1`]);
  });

  it("maps a note to its title and the transcript's paragraphs, nested ones included", async () => {
    const fetch = vendor([
      note("a1", "2026-03-03T02:00:00.000Z", {
        lines: [
          { id: "l1", text: "We charge by outcome now.", children: [{ id: "l1a", text: "Since January." }] },
          { id: "l2", text: "" },
          { id: "l3", text: "Next item." },
        ],
      }),
    ]);

    await expect(adapterOver(fetch).get("a1")).resolves.toEqual({
      id: "a1",
      startedAt: "2026-03-03T02:00:00.000Z",
      title: "Pricing review",
      transcript: "We charge by outcome now.\nSince January.\nNext item.",
      usable: true,
      offRecord: false,
    });
  });

  it("follows next_cursor through a long transcript", async () => {
    const fetch = vi.fn<Fetch>(async (input) => {
      const url = String(input);
      if (url.endsWith("/blocks/a1")) return Response.json(block(note("a1", "2026-03-03T02:00:00.000Z")));
      const second = url.endsWith("&start_cursor=next");
      return Response.json({
        results: [paragraph({ id: second ? "l2" : "l1", text: second ? "Second half." : "First half." })],
        has_more: !second,
        next_cursor: second ? null : "next",
      });
    });
    const doc = await adapterOver(fetch).get("a1");
    expect(doc.transcript).toBe("First half.\nSecond half.");
  });

  it("moves the date filter forward when a query is full, keeping each note once", async () => {
    const first = note("a1", "2026-03-03T02:00:00.000Z");
    const second = note("a2", "2026-03-04T05:06:00.000Z");
    const third = note("a3", "2026-03-05T02:00:00.000Z");
    let queries = 0;
    const rest = vendor([first, second, third]);
    const fetch = vi.fn<Fetch>(async (input, init) => {
      if (!String(input).endsWith("/query")) return rest(input, init);
      queries += 1;
      const page = queries === 1 ? [first, second] : [second, third];
      return Response.json({ results: page.map(block), has_more: queries === 1 });
    });

    const docs = await adapterOver(fetch).listSince(SINCE);
    expect(docs.map((doc) => doc.id)).toEqual(["a1", "a2", "a3"]);
    expect(body(fetch.mock.calls[1][1]).filter).toEqual(after("2026-03-04", "05:06"));
  });

  it("stops rather than loop when a full query cannot move the filter forward", async () => {
    const fetch = vi.fn<Fetch>(async () =>
      Response.json({ results: [block(note("a1", SINCE))], has_more: true }),
    );
    await expectFailure(() => adapterOver(fetch).listSince(SINCE), "unknown", "notion_notes");
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("leaves out trashed notes, unfinished ones and calls from before the date", async () => {
    const fetch = vendor([
      note("trashed", "2026-03-03T02:00:00.000Z", { inTrash: true }),
      note("live", "2026-03-03T02:00:00.000Z", { status: "transcription_in_progress" }),
      note("old", "2026-02-20T02:00:00.000Z", { edited: "2026-03-03T02:00:00.000Z" }),
      note("summarising", "2026-03-03T02:00:00.000Z", { status: "summary_in_progress" }),
    ]);
    const docs = await adapterOver(fetch).listSince(SINCE);
    expect(docs.map((doc) => doc.id)).toEqual(["summarising"]);
  });

  it.each([
    ["the recording", { recording: "2026-03-03T10:00:00.000+08:00", calendar: "2026-03-03T01:00:00.000Z" }, "2026-03-03T02:00:00.000Z"],
    ["the calendar event", { recording: undefined, calendar: "2026-03-03T01:00:00.000Z" }, "2026-03-03T01:00:00.000Z"],
    ["the page's creation", { recording: undefined }, "2026-03-01T00:00:00.000Z"],
  ])("dates a call from %s", async (_from, times, startedAt) => {
    const fetch = vendor([note("a1", "2026-03-03T02:00:00.000Z", times)]);
    await expect(adapterOver(fetch).get("a1")).resolves.toMatchObject({ startedAt });
  });

  it("asks for a later retry when a note is still being transcribed", async () => {
    const fetch = vendor([note("a1", SINCE, { status: "transcription_in_progress" })]);
    const error = await expectFailure(() => adapterOver(fetch).get("a1"), "transient", "notion_notes");
    expect(error.retryable).toBe(true);
  });

  it("refuses a block that is not a meeting note", async () => {
    const adapter = adapterOver(async () => Response.json(paragraph({ id: "l1", text: "Just a page." })));
    await expectFailure(() => adapter.get("l1"), "invalid_input", "notion_notes");
  });

  it("returns nothing when there are no notes", async () => {
    await expect(adapterOver(vendor([])).listSince(SINCE)).resolves.toEqual([]);
  });

  it("ends a query that outlives its timeout as a retryable transient error (Wave 2 brief: timeouts)", async () => {
    const adapter = new NotionSourceAdapter({ token: TOKEN, fetch: stallingFetch(), timeoutMs: 5 });
    const error = await expectFailure(() => adapter.listSince(SINCE), "transient", "notion_notes");
    expect(error.retryable).toBe(true);
  });

  it("stops paging instead of failing raw when the last note's edit time is unreadable (Wave 2 brief: malformed vendor JSON)", async () => {
    const broken = { ...block(note("a1", SINCE)), last_edited_time: "the day before" };
    const fetch = vi.fn<Fetch>(async () => Response.json({ results: [broken], has_more: true }));
    await expectFailure(() => adapterOver(fetch).listSince(SINCE), "unknown", "notion_notes");
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["an empty body", ""],
    ["a null body", "null"],
    ["a bare string", '"a block"'],
    ["an object without results", "{}"],
  ])(
    "reports a transcript page that is %s as unknown (Wave 2 brief: malformed vendor JSON)",
    async (_name, reply) => {
      const rest = vendor([note("a1", SINCE)]);
      const fetch = vi.fn<Fetch>(async (input, init) =>
        String(input).includes("/children") ? new Response(reply) : rest(input, init),
      );
      await expectFailure(() => adapterOver(fetch).get("a1"), "unknown", "notion_notes");
    },
  );

  it("keeps a note whose transcript page is empty (Wave 2 brief: empty lists)", async () => {
    const fetch = vi.fn<Fetch>(async (input) =>
      String(input).includes("/children")
        ? Response.json({ results: [], has_more: false, next_cursor: null })
        : Response.json(block(note("a1", SINCE))),
    );
    await expect(adapterOver(fetch).get("a1")).resolves.toEqual({
      id: "a1",
      startedAt: SINCE,
      title: "Pricing review",
      transcript: "",
      usable: true,
      offRecord: false,
    });
  });

  it("reports a meeting note with no transcript block as unknown (Wave 2 brief: malformed vendor JSON)", async () => {
    const fetch = vi.fn<Fetch>(async (input) =>
      String(input).includes("/children")
        ? Response.json({ results: [paragraph({ id: "l1", text: "We charge by outcome now." })], has_more: false })
        : Response.json({
            id: "a1",
            type: "meeting_notes",
            created_time: "2026-03-01T00:00:00.000Z",
            meeting_notes: { title: rich("[use] Pricing review"), status: "notes_ready" },
          }),
    );
    await expectFailure(() => adapterOver(fetch).get("a1"), "unknown", "notion_notes");
  });

  it.each([
    [401, "auth", false],
    [403, "auth", false],
    [429, "rate_limit", true],
    [503, "transient", true],
    [400, "invalid_input", false],
  ] as const)("maps HTTP %i to %s", async (status, code, retryable) => {
    const adapter = adapterOver(async () => new Response(`bad token ${TOKEN}`, { status }));
    const error = await expectFailure(() => adapter.listSince(SINCE), code, "notion_notes");
    expect(error.retryable).toBe(retryable);
    expect(error.message).not.toContain(TOKEN);
  });

  it.each([
    ["is not JSON", "<html>maintenance</html>"],
    ["has no results", "{}"],
  ])("reports a reply that %s as unknown", async (_name, reply) => {
    const adapter = adapterOver(async () => new Response(reply));
    await expectFailure(() => adapter.listSince(SINCE), "unknown", "notion_notes");
  });

  it.each([undefined, "", "   "])("fails with auth, sending nothing, when the token is %j", async (token) => {
    const fetch = vendor([]);
    const adapter = new NotionSourceAdapter({ token, fetch });
    await expectFailure(() => adapter.listSince(SINCE), "auth", "notion_notes");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("sends nothing for an empty note id", async () => {
    const fetch = vendor([]);
    const error = await adapterErrorFrom(() => adapterOver(fetch).get(" "));
    expect(error.code).toBe("invalid_input");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("is what SOURCE_PROVIDER=notion_notes resolves to, keyed by NOTION_TOKEN", async () => {
    const fetch = vendor([]);
    vi.stubGlobal("fetch", fetch);
    const { source } = getAdapters({ SOURCE_PROVIDER: "notion_notes", NOTION_TOKEN: TOKEN });

    expect(source).toBeInstanceOf(NotionSourceAdapter);
    await source.listSince(SINCE);
    expect(new Headers(fetch.mock.calls[0][1]?.headers).get("authorization")).toBe(`Bearer ${TOKEN}`);
  });
});
