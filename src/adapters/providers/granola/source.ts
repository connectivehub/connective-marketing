import type { SourceAdapter, SourceDoc } from "../../source";
import { callVendor, readJson, vendorError, type Fetch } from "../shared/http";
import { field, list, readTitle, sinceTime, str } from "../shared/notes";

const PROVIDER = "granola";
const API = "https://public-api.granola.ai/v1";

export interface GranolaOptions {
  apiKey?: string;
  fetch?: Fetch;
  timeoutMs?: number;
}

export class GranolaSourceAdapter implements SourceAdapter {
  readonly name = PROVIDER;

  constructor(private readonly options: GranolaOptions = {}) {}

  // Oldest first. Asks for notes updated since the date, not created since: a note can be
  // opened before its call, and writing the transcript always updates it.
  async listSince(sinceIso: string): Promise<SourceDoc[]> {
    const since = sinceTime(PROVIDER, sinceIso);
    const notes: { id: string; summary: unknown }[] = [];
    let cursor: string | undefined;
    do {
      const query = new URLSearchParams({
        updated_after: new Date(since).toISOString(),
        page_size: "30",
        ...(cursor ? { cursor } : {}),
      });
      const page = await this.read(`/notes?${query}`);
      for (const note of list(PROVIDER, field(page, "notes"), "notes")) {
        const id = str(field(note, "id"));
        if (id && !field(note, "deleted_at")) notes.push({ id, summary: note });
      }
      cursor = field(page, "hasMore") === true ? str(field(page, "cursor")) : undefined;
    } while (cursor);

    // One at a time: the API allows about five requests a second.
    const docs: SourceDoc[] = [];
    for (const { id, summary } of notes) {
      // A listed title settles whether to ask anything more about the call. An entry with no
      // title field settles nothing, so get reads the note to find out.
      const title = field(summary, "title");
      const doc =
        title === undefined
          ? await this.get(id)
          : readTitle(str(title)).usable
            ? await this.withTranscript(id)
            : toDoc(id, summary, []);
      if (Date.parse(doc.startedAt) >= since) docs.push(doc);
    }
    return docs.sort((a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt));
  }

  // Reads the note without its transcript first, because only the title says whether the
  // transcript may be asked for.
  async get(id: string): Promise<SourceDoc> {
    if (id.trim() === "") throw vendorError(PROVIDER, "invalid_input", "note id is empty");
    const note = await this.read(notePath(id));
    return readTitle(str(field(note, "title"))).usable ? this.withTranscript(id) : toDoc(id, note, []);
  }

  private async withTranscript(id: string): Promise<SourceDoc> {
    const path = notePath(id);
    // 413 means the transcript is too large to come with the note and has to be paged.
    let reply = await this.call(`${path}?include=transcript`, 413);
    const paged = reply.status === 413;
    if (paged) reply = await this.call(path);
    const note = readJson(PROVIDER, reply);
    const segments = paged
      ? await this.transcriptPages(path)
      : field(note, "transcript");
    return toDoc(id, note, segments);
  }

  private async transcriptPages(path: string): Promise<unknown[]> {
    const segments: unknown[] = [];
    let cursor: string | undefined;
    do {
      const query = new URLSearchParams({ page_size: "100", ...(cursor ? { cursor } : {}) });
      const page = await this.read(`${path}/transcript?${query}`);
      segments.push(...list(PROVIDER, field(page, "transcript"), "a transcript"));
      cursor = field(page, "hasMore") === true ? str(field(page, "cursor")) : undefined;
    } while (cursor);
    return segments;
  }

  private call(path: string, allowStatus?: number) {
    const key = this.options.apiKey?.trim();
    if (!key) throw vendorError(PROVIDER, "auth", "GRANOLA_API_KEY is not set");
    return callVendor({
      provider: PROVIDER,
      url: `${API}${path}`,
      fetch: this.options.fetch,
      timeoutMs: this.options.timeoutMs,
      allowStatus,
      init: { headers: { authorization: `Bearer ${key}` } },
    });
  }

  private async read(path: string): Promise<unknown> {
    return readJson(PROVIDER, await this.call(path));
  }
}

function notePath(id: string): string {
  return `/notes/${encodeURIComponent(id)}`;
}

function toDoc(id: string, note: unknown, segments: unknown): SourceDoc {
  // Granola sends null when a workspace admin has turned transcript access off. Passing
  // that on as an empty call would lose the words for good, so it is an error.
  if (segments === null) {
    throw vendorError(PROVIDER, "auth", "granola sent no transcript: API access to it may be off");
  }
  const spoken = list(PROVIDER, segments, "a transcript");
  const owner = str(field(field(note, "owner"), "name"));
  const speakers = new Set<string>();
  const lines: string[] = [];
  for (const segment of spoken) {
    const speaker = field(segment, "speaker");
    const label =
      str(field(speaker, "name")) ??
      (field(speaker, "attribution") === "me" ? owner : undefined) ??
      str(field(speaker, "diarization_label")) ??
      str(field(speaker, "attribution")) ??
      str(field(speaker, "source")) ??
      "unknown";
    speakers.add(label);
    const words = str(field(segment, "text"));
    if (words) lines.push(`${label}: ${words}`);
  }

  const startedAt =
    str(field(spoken[0], "start_time")) ??
    str(field(field(note, "calendar_event"), "scheduled_start_time")) ??
    str(field(note, "created_at"));
  if (!startedAt || Number.isNaN(Date.parse(startedAt))) {
    throw vendorError(PROVIDER, "unknown", "granola returned a note with no start time");
  }
  const read = readTitle(str(field(note, "title")));
  return {
    id: str(field(note, "id")) ?? id,
    startedAt: new Date(startedAt).toISOString(),
    ...read,
    // The mark can be taken off between the listing and this read: the newer title decides.
    transcript: read.usable ? lines.join("\n") : "",
    ...(read.usable && speakers.size ? { speakers: [...speakers] } : {}),
  };
}
