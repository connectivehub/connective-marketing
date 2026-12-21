import type { SourceAdapter, SourceDoc } from "../../source";
import { FAKE_PROVIDER, FakeBase, invalidInput } from "./common";

export class FakeSourceAdapter extends FakeBase implements SourceAdapter {
  readonly name = FAKE_PROVIDER;
  private readonly docs: SourceDoc[];

  constructor(docs: SourceDoc[] = []) {
    super();
    this.docs = [...docs];
  }

  async listSince(sinceIso: string): Promise<SourceDoc[]> {
    this.enter("listSince", sinceIso);
    const since = Date.parse(sinceIso);
    if (Number.isNaN(since)) throw invalidInput(`sinceIso "${sinceIso}" is not a date`);
    return this.docs.filter((doc) => Date.parse(doc.startedAt) >= since);
  }

  async get(id: string): Promise<SourceDoc> {
    this.enter("get", id);
    const doc = this.docs.find((candidate) => candidate.id === id);
    if (!doc) throw invalidInput(`no source doc with id "${id}"`);
    return doc;
  }
}
