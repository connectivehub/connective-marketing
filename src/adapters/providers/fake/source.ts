import type { SourceAdapter, SourceDoc } from "../../source";
import { readTitle } from "../shared/notes";
import { FAKE_PROVIDER, FakeBase, invalidInput } from "./common";

/** A note as the note taker holds it: any mark is still in its title. */
export type FakeNote = Pick<SourceDoc, "id" | "startedAt" | "title" | "transcript" | "speakers">;

export class FakeSourceAdapter extends FakeBase implements SourceAdapter {
  readonly name = FAKE_PROVIDER;
  private readonly notes: FakeNote[];

  constructor(notes: FakeNote[] = []) {
    super();
    this.notes = [...notes];
  }

  async listSince(sinceIso: string): Promise<SourceDoc[]> {
    this.enter("listSince", sinceIso);
    const since = Date.parse(sinceIso);
    if (Number.isNaN(since)) throw invalidInput(`sinceIso "${sinceIso}" is not a date`);
    return this.notes.filter((note) => Date.parse(note.startedAt) >= since).map(toDoc);
  }

  async get(id: string): Promise<SourceDoc> {
    this.enter("get", id);
    const note = this.notes.find((candidate) => candidate.id === id);
    if (!note) throw invalidInput(`no source doc with id "${id}"`);
    return toDoc(note);
  }
}

// Holds back what a real adapter never asks for, so a test on the fake meets the same rule.
function toDoc({ id, startedAt, title, transcript, speakers }: FakeNote): SourceDoc {
  const read = readTitle(title);
  return {
    id,
    startedAt,
    ...read,
    transcript: read.usable ? transcript : "",
    ...(read.usable && speakers ? { speakers } : {}),
  };
}
