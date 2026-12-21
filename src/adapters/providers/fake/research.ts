import type { ResearchAdapter, ResearchItem, ResearchQuery } from "../../research";
import { FAKE_PROVIDER, FakeBase, invalidInput } from "./common";

export class FakeResearchAdapter extends FakeBase implements ResearchAdapter {
  readonly name = FAKE_PROVIDER;
  private readonly items: ResearchItem[];
  private readonly texts: Record<string, string>;

  constructor(items: ResearchItem[] = [], texts: Record<string, string> = {}) {
    super();
    this.items = [...items];
    this.texts = { ...texts };
  }

  async search(q: ResearchQuery): Promise<ResearchItem[]> {
    this.enter("search", q);
    if (q.query.trim() === "") throw invalidInput("query is empty");
    const needle = q.query.toLowerCase();
    const since = q.sinceIso === undefined ? undefined : Date.parse(q.sinceIso);
    const matches = this.items.filter((item) => {
      if (!item.title.toLowerCase().includes(needle)) return false;
      if (since === undefined) return true;
      return Date.parse(item.publishedAt ?? "") >= since;
    });
    return matches.slice(0, q.maxResults ?? matches.length);
  }

  async fetchText(url: string): Promise<string> {
    this.enter("fetchText", url);
    if (!Object.hasOwn(this.texts, url)) throw invalidInput(`no fixture text for ${url}`);
    return this.texts[url];
  }
}
