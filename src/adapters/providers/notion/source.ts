import type { SourceAdapter, SourceDoc } from "../../source";
import { callVendor, readJson, vendorError, type Fetch } from "../shared/http";
import { field, list, readTitle, sinceTime, str } from "../shared/notes";

const PROVIDER = "notion_notes";
const API = "https://api.notion.com/v1";
const API_VERSION = "2026-03-11";
// The transcript only exists in these states.
const TRANSCRIBED = new Set(["notes_ready", "summary_in_progress"]);
// Transcript blocks may nest; this bounds a reply that nests without end.
const MAX_DEPTH = 5;

export interface NotionNotesOptions {
  token?: string;
  fetch?: Fetch;
  timeoutMs?: number;
}

export class NotionSourceAdapter implements SourceAdapter {
  readonly name = PROVIDER;

  constructor(private readonly options: NotionNotesOptions = {}) {}

  // Oldest first. Filters on the last edit, not creation: a page can be made before its
  // call, and writing the transcript always edits it. Notes still being transcribed are
  // left out. The query has no cursor, so a full page moves the filter forward instead.
  async listSince(sinceIso: string): Promise<SourceDoc[]> {
    const since = sinceTime(PROVIDER, sinceIso);
    const found = new Map<string, unknown>();
    let from = minuteOf(since);
    for (;;) {
      const page = await this.send("/blocks/meeting_notes/query", {
        filter: {
          property: "last_edited_time",
          filter: {
            operator: "date_is_on_or_after",
            value: {
              type: "exact",
              value: {
                type: "datetime",
                start_date: from.slice(0, 10),
                start_time: from.slice(11, 16),
                time_zone: "UTC",
              },
            },
          },
        },
        sort: [{ property: "last_edited_time", direction: "ascending" }],
        limit: 50,
      });
      const blocks = list(PROVIDER, field(page, "results"), "results");
      for (const block of blocks) {
        const id = str(field(block, "id"));
        if (id) found.set(id, block);
      }
      if (field(page, "has_more") !== true) break;
      const edited = Date.parse(str(field(blocks.at(-1), "last_edited_time")) ?? "");
      if (Number.isNaN(edited)) {
        throw vendorError(PROVIDER, "unknown", "notion returned a page with no readable edit time");
      }
      const next = minuteOf(edited);
      if (next <= from) {
        throw vendorError(PROVIDER, "unknown", "notion has too many notes edited in one minute to page");
      }
      from = next;
    }

    const docs: SourceDoc[] = [];
    for (const [id, block] of found) {
      if (field(block, "in_trash") === true || !transcribed(block)) continue;
      const doc = await this.toDoc(id, block);
      if (Date.parse(doc.startedAt) >= since) docs.push(doc);
    }
    return docs.sort((a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt));
  }

  async get(id: string): Promise<SourceDoc> {
    if (id.trim() === "") throw vendorError(PROVIDER, "invalid_input", "note id is empty");
    const block = await this.send(`/blocks/${encodeURIComponent(id)}`);
    if (field(block, "type") !== "meeting_notes") {
      throw vendorError(PROVIDER, "invalid_input", "that block is not a meeting note");
    }
    if (!transcribed(block)) {
      throw vendorError(PROVIDER, "transient", "that note has no finished transcript yet");
    }
    return this.toDoc(str(field(block, "id")) ?? id, block);
  }

  private async toDoc(id: string, block: unknown): Promise<SourceDoc> {
    const note = field(block, "meeting_notes");
    const startedAt =
      str(field(field(note, "recording"), "start_time")) ??
      str(field(field(note, "calendar_event"), "start_time")) ??
      str(field(block, "created_time"));
    if (!startedAt || Number.isNaN(Date.parse(startedAt))) {
      throw vendorError(PROVIDER, "unknown", "notion returned a note with no start time");
    }
    // The block carries the title and only points to the transcript, so an unmarked call's
    // words are never asked for.
    const read = readTitle(plain(field(note, "title")));
    return {
      id,
      startedAt: new Date(startedAt).toISOString(),
      ...read,
      transcript: read.usable ? await this.transcript(note) : "",
    };
  }

  private async transcript(note: unknown): Promise<string> {
    const transcriptId = str(field(field(note, "children"), "transcript_block_id"));
    if (!transcriptId) {
      throw vendorError(PROVIDER, "unknown", "notion returned a note with no transcript block");
    }
    return (await this.lines(transcriptId, 0)).join("\n");
  }

  private async lines(blockId: string, depth: number): Promise<string[]> {
    const lines: string[] = [];
    let cursor: string | undefined;
    do {
      const query = new URLSearchParams({
        page_size: "100",
        ...(cursor ? { start_cursor: cursor } : {}),
      });
      const page = await this.send(`/blocks/${encodeURIComponent(blockId)}/children?${query}`);
      for (const child of list(PROVIDER, field(page, "results"), "results")) {
        const type = str(field(child, "type"));
        const own = type ? plain(field(field(child, type), "rich_text")) : "";
        if (own) lines.push(own);
        const childId = str(field(child, "id"));
        if (childId && field(child, "has_children") === true && depth < MAX_DEPTH) {
          lines.push(...(await this.lines(childId, depth + 1)));
        }
      }
      cursor = field(page, "has_more") === true ? str(field(page, "next_cursor")) : undefined;
    } while (cursor);
    return lines;
  }

  private async send(path: string, body?: object): Promise<unknown> {
    const token = this.options.token?.trim();
    if (!token) throw vendorError(PROVIDER, "auth", "NOTION_TOKEN is not set");
    const reply = await callVendor({
      provider: PROVIDER,
      url: `${API}${path}`,
      fetch: this.options.fetch,
      timeoutMs: this.options.timeoutMs,
      init: {
        method: body ? "POST" : "GET",
        headers: {
          authorization: `Bearer ${token}`,
          "notion-version": API_VERSION,
          ...(body ? { "content-type": "application/json" } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      },
    });
    return readJson(PROVIDER, reply);
  }
}

function transcribed(block: unknown): boolean {
  return TRANSCRIBED.has(String(field(field(block, "meeting_notes"), "status")));
}

function plain(richText: unknown): string {
  if (!Array.isArray(richText)) return "";
  return richText.map((part) => str(field(part, "plain_text")) ?? "").join("");
}

// The date filter works to the minute, so the time is cut down to it and callers filter again.
function minuteOf(time: number): string {
  return new Date(time - (time % 60_000)).toISOString();
}
