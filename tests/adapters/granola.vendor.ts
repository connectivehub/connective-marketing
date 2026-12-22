// A stand-in for Granola's public API. Reply shapes follow its reference for GET /v1/notes and
// GET /v1/notes/{note_id}. All names are invented.

import { vi } from "vitest";
import type { Fetch } from "../../src/adapters/providers/shared/http";

export interface Segment {
  speaker: { source: string; attribution?: string; diarization_label?: string; name?: string };
  text: string;
  start_time: string;
}

export interface Note {
  id: string;
  title: string | null;
  owner?: { name: string; email: string };
  created_at: string;
  deleted_at: string | null;
  calendar_event?: { scheduled_start_time: string } | null;
  transcript: Segment[] | null;
}

export function note(id: string, startedAt: string, over: Partial<Note> = {}): Note {
  return {
    id,
    title: "[use] Pricing review",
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

// Serves the notes one list page per array, as the vendor's cursor does. A list entry has no
// calendar event, and a note carries its transcript only when the request includes it.
export function vendor(...pages: Note[][]) {
  return vi.fn<Fetch>(async (input) => {
    const url = new URL(String(input));
    if (url.pathname === "/v1/notes") {
      const index = Number(url.searchParams.get("cursor") ?? 0);
      const hasMore = index + 1 < pages.length;
      return Response.json({
        notes: (pages[index] ?? []).map(({ transcript: _words, calendar_event: _event, ...summary }) => summary),
        hasMore,
        cursor: hasMore ? String(index + 1) : null,
      });
    }
    const found = pages.flat().find((n) => url.pathname === `/v1/notes/${n.id}`);
    if (!found) return Response.json({ code: "NOTE_NOT_FOUND" }, { status: 404 });
    const { transcript, ...rest } = found;
    return Response.json(url.searchParams.get("include") === "transcript" ? { ...rest, transcript } : rest);
  });
}

export const urls = (fetch: ReturnType<typeof vendor>) => fetch.mock.calls.map(([url]) => String(url));
