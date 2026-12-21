// News, heat and peer study.
export interface ResearchQuery {
  query: string;
  country?: string;
  sinceIso?: string;
  domains?: string[];
  maxResults?: number;
}

export interface ResearchItem {
  url: string;
  title: string;
  publishedAt?: string;
  snippet?: string;
  source: string;
  engagement?: number;
}

export interface ResearchAdapter {
  readonly name: string;
  search(q: ResearchQuery): Promise<ResearchItem[]>;
  fetchText?(url: string): Promise<string>;
}
