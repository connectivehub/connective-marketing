import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import feeds from "../../config/feeds.json";
import { RssResearchAdapter, type RssOptions } from "../../src/adapters/providers/rss/research";
import type { Fetch } from "../../src/adapters/providers/shared/http";
import { getAdapters } from "../../src/adapters/registry";
import { runResearchContract } from "./research.contract";
import { adapterErrorFrom, stallingFetch, useNoNetwork } from "./support";

// Only the registry's adapter looks names up here: every other one is handed a resolver.
vi.mock("node:dns/promises", () => ({ lookup: async () => [{ address: "93.184.215.14", family: 4 }] }));

const PUBLIC_ADDRESS = "93.184.215.14";
const NEWS = "https://news.example.test/rss";
const OTHER = "https://other.example.test/atom";
// Made up, and shaped like the two ways paid newsletters carry a reader's key.
const PATH_KEY = "8Kd02mXq71LpZr4TvN9a";
const QUERY_KEY = "Qx7Lm2Vb9Tn4Rw6Yp1";
const PAID_BY_PATH = `https://letters.example.test/feed/rss/${PATH_KEY}`;
const PAID_BY_QUERY = `https://letters.example.test/rss?token=${QUERY_KEY}`;

type Pages = Record<string, () => Response | Promise<Response>>;

function web(pages: Pages) {
  const asked: string[] = [];
  const fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    asked.push(url);
    return pages[url]?.() ?? new Response("not found", { status: 404 });
  }) as Fetch;
  return { fetch, asked };
}

function served(body: string): () => Response {
  return () => new Response(body, { headers: { "content-type": "application/xml" } });
}

function movedTo(location: string): () => Response {
  return () => new Response(null, { status: 302, headers: { location } });
}

function reader(pages: Pages, options: RssOptions = {}) {
  const { fetch, asked } = web(pages);
  const adapter = new RssResearchAdapter({
    feeds: [{ label: "News", url: NEWS }],
    resolve: async () => [PUBLIC_ADDRESS],
    fetch,
    ...options,
  });
  return { adapter, asked };
}

const rss = (...items: string[]) => `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom">
<channel><title>Example Business</title><link>https://news.example.test/</link>
<atom:link href="${NEWS}" rel="self" type="application/rss+xml"/>
${items.join("\n")}
</channel></rss>`;

const item = (fields: { title: string; link: string; date?: string; description?: string; article?: string }) => `<item>
<title><![CDATA[${fields.title}]]></title>
<link>${fields.link}</link>
<pubDate>${fields.date ?? "Tue, 22 Dec 2026 07:00:00 +0800"}</pubDate>
${fields.description === undefined ? "" : `<description><![CDATA[${fields.description}]]></description>`}
${fields.article === undefined ? "" : `<content:encoded><![CDATA[${fields.article}]]></content:encoded>`}
</item>`;

const atom = (...entries: string[]) => `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom"><title>Example Notes</title>
<link href="${OTHER}" rel="self"/><link href="https://other.example.test/"/>
<id>urn:example:notes</id><updated>2026-12-22T00:00:00Z</updated>
${entries.join("\n")}
</feed>`;

let logged: string[] = [];

beforeEach(() => {
  logged = [];
  for (const method of ["log", "info", "warn", "error"] as const) {
    vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
      logged.push(args.map(String).join(" "));
    });
  }
});

afterEach(() => {
  vi.restoreAllMocks();
});

runResearchContract(
  (items = []) => {
    const page = rss(
      ...items.map((from) =>
        item({
          title: from.title,
          link: from.url,
          date: new Date(from.publishedAt!).toUTCString(),
          description: from.snippet,
        }),
      ),
    );
    return reader({ [NEWS]: served(page) }, { feeds: [{ label: "example-feed", url: NEWS }] }).adapter;
  },
  { newestFirst: true, blankQueryReturnsAll: true },
);

describe("rss: reading feeds (T33)", () => {
  useNoNetwork();

  it("reads RSS 2.0, keeping a plain summary and never the article (T33: title, link, date, plain text)", async () => {
    const page = rss(
      item({
        title: "Grant cap raised for small firms",
        link: "https://news.example.test/grant-cap?id=7&#038;section=sme",
        date: "Tue, 22 Dec 2026 07:00:00 +0800",
        description: "<p>The cap rises in <a href='/x'>April</a>.</p><p>Owners&#8217; forms &amp; fees&nbsp;change.</p>",
        article: "<p>The full article, which belongs to its writer.</p>",
      }),
    );
    const { adapter } = reader({ [NEWS]: served(page) });

    expect(await adapter.search({ query: "" })).toEqual([
      {
        url: "https://news.example.test/grant-cap?id=7&section=sme",
        title: "Grant cap raised for small firms",
        publishedAt: "2026-12-21T23:00:00.000Z",
        snippet: "The cap rises in April. Owners’ forms & fees change.",
        source: "News",
      },
    ]);
  });

  it("reads Atom, taking the article's link and not the feed's own (T33: RSS 2.0 and Atom)", async () => {
    const page = atom(`<entry><title type="html">Payroll rules &amp;amp; dates</title>
<link rel="replies" href="https://other.example.test/payroll/comments"/>
<link rel="self" href="https://other.example.test/payroll.atom"/>
<link rel="alternate" type="text/html" href="https://other.example.test/payroll"/>
<id>urn:example:payroll</id><published>2026-12-20T09:30:00+08:00</published><updated>2026-12-21T00:00:00Z</updated>
<summary type="html">&lt;p&gt;New dates for &lt;em&gt;small&lt;/em&gt; employers.&lt;/p&gt;</summary></entry>`);
    const { adapter } = reader({ [OTHER]: served(page) }, { feeds: [{ label: "Notes", url: OTHER }] });

    expect(await adapter.search({ query: "" })).toEqual([
      {
        url: "https://other.example.test/payroll",
        title: "Payroll rules & dates",
        publishedAt: "2026-12-20T01:30:00.000Z",
        snippet: "New dates for small employers.",
        source: "Notes",
      },
    ]);
  });

  it("cuts a public summary to 300 characters (T33: at most 300 characters of plain text)", async () => {
    const summary = "Rents for shop units rose again this quarter. ".repeat(12);
    const page = rss(
      item({ title: "Shop rents", link: "https://news.example.test/rents", description: `<div><p>${summary}</p></div>` }),
    );
    const { adapter } = reader({ [NEWS]: served(page) });

    const [found] = await adapter.search({ query: "" });

    expect(found.snippet).toBe(summary.slice(0, 300).trimEnd());
  });

  it("returns what is newer than sinceIso, newest first, across feeds (T33: newest first)", async () => {
    const news = rss(
      item({ title: "Monday", link: "https://news.example.test/mon", date: "Mon, 21 Dec 2026 08:00:00 +0800" }),
      item({ title: "Wednesday", link: "https://news.example.test/wed", date: "Wed, 23 Dec 2026 08:00:00 +0800" }),
      item({ title: "Last week", link: "https://news.example.test/old", date: "Mon, 14 Dec 2026 08:00:00 +0800" }),
    );
    const notes = atom(
      `<entry><title>Tuesday</title><link href="https://other.example.test/tue"/><updated>2026-12-22T00:00:00Z</updated></entry>`,
    );
    const { adapter } = reader(
      { [NEWS]: served(news), [OTHER]: served(notes) },
      { feeds: [{ label: "News", url: NEWS }, { label: "Notes", url: OTHER }] },
    );

    const found = await adapter.search({ query: "", sinceIso: "2026-12-20T00:00:00.000Z" });

    expect(found.map((one) => one.title)).toEqual(["Wednesday", "Tuesday", "Monday"]);
  });

  it("matches any word of the query, as a whole word, in the title or summary (T33: any word of query)", async () => {
    const page = rss(
      item({ title: "AI rulebook for SMEs", link: "https://news.example.test/1" }),
      item({ title: "Retail chains said to slow hiring", link: "https://news.example.test/2" }),
      item({ title: "Budget notes", link: "https://news.example.test/3", description: "A new grant for bakers." }),
      item({ title: "Weather", link: "https://news.example.test/4" }),
    );
    const { adapter } = reader({ [NEWS]: served(page) });

    const found = await adapter.search({ query: "ai GRANT" });

    expect(found.map((one) => one.title).sort()).toEqual(["AI rulebook for SMEs", "Budget notes"]);
  });

  it("keeps one item for each address (T33: remove repeats by address)", async () => {
    const news = rss(item({ title: "Levy change", link: "https://news.example.test/levy" }));
    const { adapter } = reader(
      { [NEWS]: served(news), [OTHER]: served(news) },
      { feeds: [{ label: "News", url: NEWS }, { label: "Again", url: OTHER }] },
    );

    const found = await adapter.search({ query: "" });

    expect(found.map((one) => [one.url, one.source])).toEqual([["https://news.example.test/levy", "News"]]);
  });
});

describe("rss: what it will fetch (T33)", () => {
  useNoNetwork();

  const good = served(rss(item({ title: "Still read", link: "https://news.example.test/ok" })));
  const two = [{ label: "News", url: NEWS }, { label: "Notes", url: OTHER }];

  it("follows three redirects (T33: at most three redirects)", async () => {
    const { adapter } = reader({
      [NEWS]: movedTo("/a"),
      "https://news.example.test/a": movedTo("https://cdn.example.test/b"),
      "https://cdn.example.test/b": movedTo("c"),
      "https://cdn.example.test/c": good,
    });

    expect((await adapter.search({ query: "" })).map((one) => one.title)).toEqual(["Still read"]);
  });

  it("gives up at a fourth redirect (T33: at most three redirects)", async () => {
    const { adapter, asked } = reader(
      {
        [NEWS]: good,
        [OTHER]: movedTo("/1"),
        "https://other.example.test/1": movedTo("/2"),
        "https://other.example.test/2": movedTo("/3"),
        "https://other.example.test/3": movedTo("/4"),
        "https://other.example.test/4": good,
      },
      { feeds: two },
    );

    await adapter.search({ query: "" });

    expect(asked).not.toContain("https://other.example.test/4");
    expect(logged).toEqual(['rss: feed "Notes" redirected more than three times']);
  });

  it.each([
    "https://127.0.0.1/rss",
    "https://2130706433/rss",
    "https://10.1.2.3/rss",
    "https://172.31.0.9/rss",
    "https://192.168.1.10/rss",
    "https://100.64.0.1/rss",
    "https://169.254.169.254/latest/meta-data/",
    "https://0.0.0.0/rss",
    "https://[::1]/rss",
    "https://[fd00::1]/rss",
    "https://[fe80::1]/rss",
    "https://[::ffff:192.168.0.1]/rss",
    "https://[2002:c0a8:1::]/rss",
    "https://intranet.example.test/rss",
    "https://split.example.test/rss",
  ])("never follows a redirect to %s (T33: never to a private network address)", async (target) => {
    const { adapter, asked } = reader(
      { [NEWS]: good, [OTHER]: movedTo(target), [new URL(target).href]: good },
      {
        feeds: two,
        resolve: async (host) => {
          if (host === "intranet.example.test") return ["192.168.0.5"];
          if (host === "split.example.test") return [PUBLIC_ADDRESS, "10.0.0.5"];
          return [PUBLIC_ADDRESS];
        },
      },
    );

    await adapter.search({ query: "" });

    expect(asked.sort()).toEqual([NEWS, OTHER]);
    expect(logged).toEqual(['rss: feed "Notes" points at a private network address']);
  });

  it.each(["8.8.8.8", "172.32.0.1", "2606:4700::6810:84e5"])(
    "reads a feed whose name stands for %s (T33: only private network addresses are refused)",
    async (address) => {
      const { adapter } = reader({ [NEWS]: good }, { resolve: async () => [address] });

      expect(await adapter.search({ query: "" })).toHaveLength(1);
    },
  );

  it.each<[string, string, Pages]>([
    ["listed", "http://other.example.test/atom", {}],
    ["redirected to", OTHER, { [OTHER]: movedTo("http://other.example.test/atom") }],
  ])("sends nothing to a plain http address it is %s (T33: https only)", async (_how, url, pages) => {
    const { adapter, asked } = reader(
      { [NEWS]: good, "http://other.example.test/atom": good, ...pages },
      { feeds: [{ label: "News", url: NEWS }, { label: "Notes", url }] },
    );

    await adapter.search({ query: "" });

    expect(asked).not.toContain("http://other.example.test/atom");
    expect(logged).toEqual(['rss: feed "Notes" is not an https address']);
  });

  const filled = (bytes: number) =>
    rss(item({ title: "Long one", link: "https://other.example.test/long", description: "x".repeat(bytes) }));

  it("reads a feed just under 2 MB (T33: 2 MB limit)", async () => {
    const { adapter } = reader({ [NEWS]: served(filled(2 * 1024 * 1024 - 2000)) });

    expect((await adapter.search({ query: "" })).map((one) => one.title)).toEqual(["Long one"]);
  });

  it("stops reading a reply that runs past 2 MB without saying its size (T33: 2 MB limit)", async () => {
    let cancelled = false;
    const endless = () =>
      new Response(
        new ReadableStream({
          pull: (controller) => controller.enqueue(new Uint8Array(64 * 1024)),
          cancel: () => {
            cancelled = true;
          },
        }),
      );
    const { adapter } = reader({ [NEWS]: good, [OTHER]: endless }, { feeds: two });

    await adapter.search({ query: "" });

    expect(cancelled).toBe(true);
    expect(logged).toEqual(['rss: feed "Notes" is larger than 2 MB']);
  });

  it("refuses a reply that says it is over 2 MB (T33: 2 MB limit)", async () => {
    const declared = () => new Response(filled(10), { headers: { "content-length": String(3 * 1024 * 1024) } });
    const { adapter } = reader({ [NEWS]: good, [OTHER]: declared }, { feeds: two });

    await adapter.search({ query: "" });

    expect(logged).toEqual(['rss: feed "Notes" is larger than 2 MB']);
  });

  // Stands in for the clock: records the limit asked for and ends it at once.
  function hurry(): number[] {
    const limits: number[] = [];
    vi.spyOn(AbortSignal, "timeout").mockImplementation((milliseconds) => {
      limits.push(milliseconds);
      const controller = new AbortController();
      setTimeout(() => controller.abort(), 5);
      return controller.signal;
    });
    return limits;
  }

  it.each<[string, Fetch]>([
    ["never answers", stallingFetch()],
    ["never finishes its reply", (async () => new Response(new ReadableStream())) as Fetch],
  ])("gives up after 10 seconds on a feed that %s (T33: 10 second limit)", async (_how, fetch) => {
    const limits = hurry();
    const { adapter } = reader({}, { fetch });

    const error = await adapterErrorFrom(() => adapter.search({ query: "" }));

    expect(limits).toEqual([10_000]);
    expect(error.retryable).toBe(true);
    expect(logged).toEqual(['rss: feed "News" did not answer in time']);
  });

  it.each<[string, () => Response | Promise<Response>, string]>([
    ["XML with a tag left open", served("<rss><channel><item><title>Cut off</title></channel></rss>"), "is not well-formed XML"],
    ["a web page", served("<!DOCTYPE html><html><body>Sorry</body></html>"), "is not an RSS 2.0 or Atom feed"],
    ["an error status", () => new Response("down", { status: 503 }), "answered HTTP 503"],
    ["no connection", () => Promise.reject(new TypeError("fetch failed")), "could not be read"],
  ])("reads the other feeds when one sends %s (T33: one broken feed)", async (_what, broken, reason) => {
    const { adapter } = reader({ [NEWS]: good, [OTHER]: broken }, { feeds: two });

    const found = await adapter.search({ query: "" });

    expect(found.map((one) => one.title)).toEqual(["Still read"]);
    expect(logged).toEqual([`rss: feed "Notes" ${reason}`]);
  });

  it("throws a retryable error when every feed fails (T33: all fail)", async () => {
    const { adapter } = reader({}, { feeds: two });

    const error = await adapterErrorFrom(() => adapter.search({ query: "" }));

    expect(error).toEqual({
      provider: "rss",
      code: "transient",
      message: "every feed failed: News, Notes",
      retryable: true,
    });
  });
});

describe("rss: private feeds (T33: a private address is a password)", () => {
  useNoNetwork();

  const paid = (url: string, pages: Pages) => reader(pages, { feeds: [], privateFeeds: `Paid letters|${url}` });

  it("keeps only the title, link and date (T33: from a private feed keep only title, link and date)", async () => {
    const page = rss(
      item({
        title: "The platform bargain",
        link: "https://letters.example.test/platform-bargain",
        description: "A paid summary about aggregators.",
        article: "<p>The paid article.</p>",
      }),
    );
    const { adapter } = paid(PAID_BY_PATH, { [PAID_BY_PATH]: served(page) });

    expect(await adapter.search({ query: "platform" })).toEqual([
      {
        url: "https://letters.example.test/platform-bargain",
        title: "The platform bargain",
        publishedAt: "2026-12-21T23:00:00.000Z",
        source: "Paid letters",
      },
    ]);
    expect(await adapter.search({ query: "aggregators" })).toEqual([]);
  });

  it.each([PAID_BY_PATH, `https://letters.example.test/private/${PATH_KEY}.rss`])(
    "takes a reader's key out of links and leaves out what carries the key of %s (T33: never return it)",
    async (url) => {
      const page = rss(
        item({ title: "Relative", link: "weekly-9" }),
        item({ title: "Reader key", link: "https://letters.example.test/?p=123&amp;access_token=abc.def#top" }),
        item({ title: "Echoes the feed", link: url }),
        item({ title: "Key in its link", link: `https://letters.example.test/read/${PATH_KEY}` }),
        item({ title: `Your key is ${PATH_KEY}`, link: "https://letters.example.test/key" }),
        item({ title: "No link of its own", link: "" }),
      );
      const { adapter } = paid(url, { [url]: served(page) });

      const found = await adapter.search({ query: "" });

      expect(found.map((one) => [one.title, one.url]).sort()).toEqual([
        ["Reader key", "https://letters.example.test/?p=123"],
        ["Relative", "https://letters.example.test/weekly-9"],
      ]);
      expect(logged).toEqual(['rss: feed "Paid letters" had 3 items left out for carrying its key']);
    },
  );

  const leaky = (url: string) =>
    atom(
      `<entry><title>Fine</title><link rel="self" href="${url}"/><link href="https://letters.example.test/fine"/></entry>`,
      `<entry><title>Relative</title><link href="?page=2"/><summary>${url}</summary></entry>`,
      `<entry><title>Only itself</title><link rel="self" href="${url}"/><id>${url}</id></entry>`,
    );
  const failsSayingWhere = () => Promise.reject(new TypeError(`Failed to fetch ${PAID_BY_PATH} and ${PAID_BY_QUERY}`));

  describe.each([PAID_BY_PATH, PAID_BY_QUERY])("at %s", (url) => {
    const next = "https://elsewhere.example.test/next";

    it.each<[string, Pages]>([
      ["a feed that repeats its address", { [url]: served(leaky(url)) }],
      ["a refusal", { [url]: () => new Response(`no such feed ${url}`, { status: 403 }) }],
      ["a redirect inside a private network", { [url]: movedTo(`https://10.0.0.1/${PATH_KEY}?t=${QUERY_KEY}`) }],
      ["a redirect to a page that is gone", { [url]: movedTo(`${next}?to=${encodeURIComponent(url)}`) }],
      ["broken XML", { [url]: served(`<rss><channel><link>${url}</channel></rss>`) }],
      ["a page that is not a feed", { [url]: served(`<html><body>${url}</body></html>`) }],
      ["a reply that is too large", { [url]: served(url.repeat(60_000)) }],
      ["an error that quotes it", { [url]: failsSayingWhere }],
    ])("shows its address nowhere after %s (T33: never log it or return it in an error)", async (_what, pages) => {
      const { adapter } = paid(url, pages);

      const outcome = await adapter.search({ query: "" }).then(
        (items) => JSON.stringify(items),
        (error: Error) => `${error.message} ${error.stack} ${JSON.stringify(error)}`,
      );

      const everything = `${outcome}\n${logged.join("\n")}`;
      expect(everything).not.toContain(PATH_KEY);
      expect(everything).not.toContain(QUERY_KEY);
    });
  });

  it.each([
    ["no label", PAID_BY_PATH],
    ["its halves swapped", `${PAID_BY_PATH}|Paid letters`],
    ["a plain http address", `Paid letters|http://letters.example.test/feed/rss/${PATH_KEY}`],
  ])("names a pair with %s by its position and never asks for it (T33: never log it)", async (_what, pair) => {
    const good = "https://letters.example.test/good";
    const { adapter, asked } = reader(
      { [NEWS]: served(rss()), [good]: served(rss()) },
      { privateFeeds: `Good|${good}, ${pair}` },
    );

    await adapter.search({ query: "" });

    expect(asked.sort()).toEqual([good, NEWS]);
    expect(logged).toEqual(['rss: feed "PRIVATE_FEEDS entry 2" is not a label|https address pair']);
  });
});

describe("rss: the list that ships and the registry (T33)", () => {
  useNoNetwork();

  it("lists https feeds, each labelled once and marked news or writer (T33: config/feeds.json)", () => {
    expect(feeds.length).toBeGreaterThan(0);
    for (const feed of feeds) {
      expect(new URL(feed.url).protocol).toBe("https:");
      expect(["news", "writer"]).toContain(feed.kind);
    }
    expect(new Set(feeds.map((feed) => feed.label)).size).toBe(feeds.length);
  });

  it("gives RESEARCH_PROVIDER=rss the shipped list and PRIVATE_FEEDS (T33: the registry's rss line)", async () => {
    const asked: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => {
      asked.push(url);
      return new Response(rss());
    });
    const { research } = getAdapters({ RESEARCH_PROVIDER: "rss", PRIVATE_FEEDS: `Paid letters|${PAID_BY_QUERY}` });

    await research.search({ query: "" });

    expect(research.name).toBe("rss");
    expect(asked.sort()).toEqual([...feeds.map((feed) => feed.url), PAID_BY_QUERY].sort());
  });
});
