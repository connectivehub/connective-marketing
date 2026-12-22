import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";
import { XMLParser, XMLValidator } from "fast-xml-parser";
import publicFeeds from "../../../../config/feeds.json";
import type { ResearchAdapter, ResearchItem, ResearchQuery } from "../../research";
import { vendorError, type Fetch } from "../shared/http";
import { field, sinceTime, str } from "../shared/notes";

const PROVIDER = "rss";
const TIMEOUT_MS = 10_000;
const MAX_BYTES = 2 * 1024 * 1024;
const MAX_REDIRECTS = 3;
const SNIPPET_CHARS = 300;
// Names no project or person: every feed's owner reads this.
const HEADERS = {
  accept: "application/rss+xml, application/atom+xml, application/xml;q=0.9, */*;q=0.8",
  "user-agent": "feed-reader",
};

export interface RssOptions {
  /** Defaults to config/feeds.json. */
  feeds?: readonly { label: string; url: string }[];
  /** The PRIVATE_FEEDS setting: comma separated `label|url` pairs. */
  privateFeeds?: string;
  fetch?: Fetch;
  /** The IP addresses a host name stands for. */
  resolve?: (hostname: string) => Promise<string[]>;
  timeoutMs?: number;
}

interface Feed {
  label: string;
  url: string;
  isPrivate: boolean;
}

interface Entry {
  title: string;
  link: string;
  date: string;
  summary: string;
}

// Its message is always one of the fixed reasons below. Anything a request or a reply says
// can hold a private feed's address, so none of it is ever logged or thrown on.
class FeedProblem extends Error {}

export class RssResearchAdapter implements ResearchAdapter {
  readonly name = PROVIDER;

  constructor(private readonly options: RssOptions = {}) {}

  async search(q: ResearchQuery): Promise<ResearchItem[]> {
    const since = q.sinceIso === undefined ? undefined : sinceTime(PROVIDER, q.sinceIso);
    const words = q.query.split(/[\s,]+/).filter(Boolean).map(wholeWord);
    const feeds = [
      ...(this.options.feeds ?? publicFeeds).map(({ label, url }) => ({ label, url, isPrivate: false })),
      ...privateFeedsFrom(this.options.privateFeeds ?? ""),
    ];
    const read = await Promise.all(feeds.map((feed) => this.read(feed)));
    if (feeds.length > 0 && read.every((items) => items === undefined)) {
      const labels = feeds.map((feed) => feed.label).join(", ");
      throw vendorError(PROVIDER, "transient", `every feed failed: ${labels}`);
    }

    const seen = new Set<string>();
    return read
      .flatMap((items) => items ?? [])
      .filter((item) => since === undefined || Date.parse(item.publishedAt ?? "") > since)
      .filter((item) => words.length === 0 || words.some((word) => word.test(`${item.title} ${item.snippet ?? ""}`)))
      .sort((a, b) => timeOf(b) - timeOf(a))
      .filter((item) => !seen.has(item.url) && seen.add(item.url))
      .slice(0, q.maxResults);
  }

  // Undefined for a broken feed, so the others are still read.
  private async read(feed: Feed): Promise<ResearchItem[] | undefined> {
    const signal = AbortSignal.timeout(this.options.timeoutMs ?? TIMEOUT_MS);
    try {
      if (!feed.url) throw new FeedProblem("is not a label|https address pair");
      const { xml, address } = await Promise.race([aborted(signal), this.download(feed.url, signal)]);
      return itemsFrom(feed, address, entriesIn(xml));
    } catch (error) {
      let reason = error instanceof FeedProblem ? error.message : "could not be read";
      if (signal.aborted) reason = "did not answer in time";
      console.warn(`${PROVIDER}: feed "${feed.label}" ${reason}`);
      return undefined;
    }
  }

  // Redirects are followed by hand, so each address is checked before anything is sent to it.
  private async download(start: string, signal: AbortSignal): Promise<{ xml: string; address: URL }> {
    const send = this.options.fetch ?? fetch;
    let address = new URL(start);
    for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects += 1) {
      await this.requirePublic(address);
      const response = await send(address.href, { headers: HEADERS, redirect: "manual", signal });
      const location = response.headers.get("location");
      if (response.status >= 300 && response.status < 400 && location) {
        await response.body?.cancel();
        address = new URL(location, address);
        continue;
      }
      if (!response.ok) throw new FeedProblem(`answered HTTP ${response.status}`);
      return { xml: await readCapped(response), address };
    }
    throw new FeedProblem("redirected more than three times");
  }

  // fetch looks the name up again. A name that changes its answer in between still has to show
  // a certificate for itself, which nothing inside a private network can, so https is what
  // keeps the request from being sent there.
  private async requirePublic(address: URL): Promise<void> {
    if (address.protocol !== "https:") throw new FeedProblem("is not an https address");
    const host = address.hostname.replace(/^\[(.*)\]$/, "$1");
    const resolve = this.options.resolve ?? resolveAll;
    const addresses = isIP(host) ? [host] : await resolve(host);
    if (addresses.length === 0 || !addresses.every(isPublic)) {
      throw new FeedProblem("points at a private network address");
    }
  }
}

function privateFeedsFrom(setting: string): Feed[] {
  const entries = setting.split(",").map((entry) => entry.trim());
  return entries.filter(Boolean).map((entry, index) => {
    const bar = entry.indexOf("|");
    const label = entry.slice(0, bar).trim();
    const url = entry.slice(bar + 1).trim();
    // Labels are logged. A pair with no bar, or written the wrong way round, would put the
    // address where the label goes, so it is known by its position and never fetched.
    if (bar < 1 || label.includes("://") || !url.startsWith("https://")) {
      return { label: `PRIVATE_FEEDS entry ${index + 1}`, url: "", isPrivate: true };
    }
    return { label, url, isPrivate: true };
  });
}

async function resolveAll(hostname: string): Promise<string[]> {
  return (await lookup(hostname, { all: true })).map((found) => found.address);
}

function subnets(family: "ipv4" | "ipv6", ranges: [string, number][]): BlockList {
  const list = new BlockList();
  for (const [network, prefix] of ranges) list.addSubnet(network, prefix, family);
  return list;
}

const RESERVED_V4 = subnets("ipv4", [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
]);
// For IPv6 only global unicast is let in, less the parts of it that are reserved or that
// carry an IPv4 address inside (Teredo and 6to4).
const GLOBAL_V6 = subnets("ipv6", [["2000::", 3]]);
const RESERVED_V6 = subnets("ipv6", [
  ["2001::", 23],
  ["2001:db8::", 32],
  ["2002::", 16],
]);

function isPublic(address: string): boolean {
  if (isIP(address) === 4) return !RESERVED_V4.check(address, "ipv4");
  return GLOBAL_V6.check(address, "ipv6") && !RESERVED_V6.check(address, "ipv6");
}

function aborted(signal: AbortSignal): Promise<never> {
  return new Promise((_, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  });
}

// Counts what arrives, because a reply need not say its size or say it truthfully.
async function readCapped(response: Response): Promise<string> {
  const tooLarge = new FeedProblem("is larger than 2 MB");
  if (Number(response.headers.get("content-length")) > MAX_BYTES) {
    await response.body?.cancel();
    throw tooLarge;
  }
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = response.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BYTES) {
      await reader.cancel();
      throw tooLarge;
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  parseTagValue: false,
  // Also decodes numbered references, which WordPress writes into links.
  htmlEntities: true,
  isArray: (name) => name === "item" || name === "entry" || name === "link",
});

function entriesIn(xml: string): Entry[] {
  // The parser guesses its way through broken XML, so it is checked first.
  if (XMLValidator.validate(xml) !== true) throw new FeedProblem("is not well-formed XML");
  const document: unknown = parser.parse(xml);
  const channel = field(field(document, "rss"), "channel");
  if (channel !== undefined) return nodes(field(channel, "item")).map(rssEntry);
  const atom = field(document, "feed");
  if (atom !== undefined) return nodes(field(atom, "entry")).map(atomEntry);
  throw new FeedProblem("is not an RSS 2.0 or Atom feed");
}

function nodes(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

// A tag with attributes parses to an object holding its words under "#text".
function text(value: unknown): string {
  const node: unknown = Array.isArray(value) ? value[0] : value;
  return typeof node === "string" ? node : (str(field(node, "#text")) ?? "");
}

function rssEntry(item: unknown): Entry {
  const guid = field(item, "guid");
  const permalink = field(guid, "@_isPermaLink") !== "false" && /^https?:\/\//.test(text(guid));
  return {
    title: text(field(item, "title")),
    link: text(field(item, "link")) || (permalink ? text(guid) : ""),
    date: text(field(item, "pubDate")) || text(field(item, "dc:date")),
    summary: text(field(item, "description")),
  };
}

function atomEntry(entry: unknown): Entry {
  // Other relations, "self" above all, point at the feed rather than the article.
  const page = nodes(field(entry, "link")).find((link) => (field(link, "@_rel") ?? "alternate") === "alternate");
  return {
    title: text(field(entry, "title")),
    link: str(field(page, "@_href")) ?? "",
    date: text(field(entry, "published")) || text(field(entry, "updated")),
    summary: text(field(entry, "summary")) || text(field(entry, "content")),
  };
}

function itemsFrom(feed: Feed, address: URL, entries: Entry[]): ResearchItem[] {
  const keys = feed.isPrivate ? keysIn(new URL(feed.url)) : [];
  const items: ResearchItem[] = [];
  let withheld = 0;
  for (const entry of entries) {
    const title = plainText(entry.title);
    // A private feed's relative links are resolved against its host alone: resolved against
    // the whole address, they would carry its path or query with them.
    const base = feed.isPrivate ? address.origin : address;
    // An empty link would resolve to the feed's own address.
    if (!title || !entry.link || !URL.canParse(entry.link, base)) continue;
    const link = new URL(entry.link, base);
    if (link.protocol !== "https:" && link.protocol !== "http:") continue;
    if (feed.isPrivate) removeSignIn(link);
    if (keys.some((key) => link.href.includes(key) || title.includes(key))) {
      withheld += 1;
      continue;
    }
    const published = Date.parse(entry.date);
    // Paid newsletters forbid passing their words on, so a private summary is never kept.
    const snippet = feed.isPrivate ? "" : excerpt(entry.summary);
    items.push({
      url: link.href,
      title,
      ...(Number.isNaN(published) ? {} : { publishedAt: new Date(published).toISOString() }),
      ...(snippet ? { snippet } : {}),
      source: feed.label,
    });
  }
  if (withheld > 0) {
    console.warn(`${PROVIDER}: feed "${feed.label}" had ${withheld} items left out for carrying its key`);
  }
  return items;
}

const SIGN_IN_PARAMETER = /token|auth|key|secret|sig|pass|session|jwt/i;

// Paid newsletters put a reader's own key in their links, which signs in as surely as the
// feed's address does.
function removeSignIn(link: URL): void {
  link.username = "";
  link.password = "";
  link.hash = "";
  for (const name of [...link.searchParams.keys()]) {
    if (SIGN_IN_PARAMETER.test(name)) link.searchParams.delete(name);
  }
}

// The parts of a private address that work as its password: a query value named like a
// sign-in, and any path part or query value long and mixed enough to be a key.
function keysIn(address: URL): string[] {
  const looksLikeKey = (part: string) => part.length >= 12 && /\d/.test(part);
  const values = [...address.searchParams]
    .filter(([name, value]) => SIGN_IN_PARAMETER.test(name) || looksLikeKey(value))
    .map(([, value]) => encodeURIComponent(value));
  // Dots part a path too, so a key written as a file name, KEY.rss, is still found on its own.
  return [...values, ...address.pathname.split(/[/.]/).filter(looksLikeKey)].filter(Boolean);
}

const NAMED_ENTITIES = new Map([
  ["amp", "&"],
  ["lt", "<"],
  ["gt", ">"],
  ["quot", '"'],
  ["apos", "'"],
  ["nbsp", " "],
  ["ndash", "–"],
  ["mdash", "—"],
  ["lsquo", "‘"],
  ["rsquo", "’"],
  ["ldquo", "“"],
  ["rdquo", "”"],
  ["hellip", "…"],
]);

function decodeEntity(whole: string, name: string): string {
  if (!name.startsWith("#")) return NAMED_ENTITIES.get(name) ?? whole;
  const code = Number(name.slice(1).replace(/^x/i, "0x"));
  return code <= 0x10ffff ? String.fromCodePoint(code) : whole;
}

function plainText(markup: string): string {
  return markup
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/?(a|b|i|em|strong|span|sup|sub)\b[^>]*>/gi, "")
    .replace(/<[a-z!/][^>]*>/gi, " ")
    .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, decodeEntity)
    .replace(/\s+/g, " ")
    .trim();
}

// Counted in code points, so a cut never splits a character in two.
function excerpt(summary: string): string {
  return Array.from(plainText(summary)).slice(0, SNIPPET_CHARS).join("").trimEnd();
}

function wholeWord(word: string): RegExp {
  const literal = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\p{L}\\p{N}])${literal}(?![\\p{L}\\p{N}])`, "iu");
}

// An item with no date sorts last.
function timeOf(item: ResearchItem): number {
  return item.publishedAt ? Date.parse(item.publishedAt) : 0;
}
