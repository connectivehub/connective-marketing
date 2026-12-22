import { describe, expect, it, vi } from "vitest";
import type { ImageRequest } from "../../src/adapters/image";
import { PexelsImageAdapter } from "../../src/adapters/providers/pexels/image";
import type { Fetch } from "../../src/adapters/providers/shared/http";
import { UnsplashImageAdapter } from "../../src/adapters/providers/unsplash/image";
import { getAdapters } from "../../src/adapters/registry";
import { runImageContract } from "./image.contract";
import { expectFailure, expectInvalidInput, useNoNetwork } from "./support";

// Intent: tickets/T10-stock-photo-picker-with-credit.md.

const KEY = "test-key-7c1d";
const REQUEST: ImageRequest = { kind: "stock", query: "kopitiam counter", width: 1080, height: 1350 };
// The first bytes of a JPEG file, enough to stand for a photo.
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
const JPEG_DATA_URL = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";

// Made-up photos in the shape each vendor's API reference documents.
const UNSPLASH_PHOTO = {
  id: "Qm3xT8vZk2a",
  width: 4000,
  height: 6000,
  urls: { raw: "https://images.unsplash.com/photo-1700000000000-abc?ixid=M3wxfDB8MXxzZWFyY2h8MXw&ixlib=rb-4.0.3" },
  links: { download_location: "https://api.unsplash.com/photos/Qm3xT8vZk2a/download?ixid=M3wxfDB8MXxzZWFyY2h8MXw" },
  user: { name: "Priya Raman", links: { html: "https://unsplash.com/@priyaraman" } },
};

const PEXELS_PHOTO = {
  id: 2014422,
  width: 4000,
  height: 6000,
  url: "https://www.pexels.com/photo/coffee-on-a-marble-table-2014422/",
  photographer: "Daniel Koh",
  photographer_url: "https://www.pexels.com/@danielkoh",
  src: {
    original: "https://images.pexels.com/photos/2014422/pexels-photo-2014422.jpeg",
    portrait: "https://images.pexels.com/photos/2014422/pexels-photo-2014422.jpeg?fit=crop&h=1200&w=800",
  },
};

const jpeg = () => new Response(JPEG, { headers: { "content-type": "image/jpeg" } });

interface Replies {
  search?: () => Response;
  image?: () => Response;
  notice?: () => Response;
}

function stubFetch(replies: Replies & { search: () => Response }) {
  return vi.fn<Fetch>(async (input) => {
    const url = new URL(String(input));
    if (url.hostname.startsWith("images.")) return (replies.image ?? jpeg)();
    if (url.pathname.endsWith("/download")) return (replies.notice ?? (() => Response.json({})))();
    return replies.search();
  });
}

const VENDORS = [
  {
    provider: "unsplash",
    envVar: "UNSPLASH_ACCESS_KEY",
    authorization: `Client-ID ${KEY}`,
    searchUrl: "https://api.unsplash.com/search/photos",
    photo: UNSPLASH_PHOTO,
    body: (photos: unknown[]) => ({ total: photos.length, total_pages: 1, results: photos }),
    adapter: (apiKey: string | undefined, fetch: Fetch) => new UnsplashImageAdapter({ accessKey: apiKey, fetch }),
    credit: "Photo by Priya Raman on Unsplash",
    creditUrl: "https://unsplash.com/@priyaraman?utm_source=connective_marketing&utm_medium=referral",
    uncredited: [
      ["no photographer name", { user: { links: UNSPLASH_PHOTO.user.links } }],
      ["a blank photographer name", { user: { ...UNSPLASH_PHOTO.user, name: "  " } }],
      ["no link to the photographer", { user: { name: "Priya Raman" } }],
      ["a link that is not a web address", { user: { name: "Priya Raman", links: { html: "javascript:void(0)" } } }],
    ] as [string, object][],
  },
  {
    provider: "pexels",
    envVar: "PEXELS_API_KEY",
    authorization: KEY,
    searchUrl: "https://api.pexels.com/v1/search",
    photo: PEXELS_PHOTO,
    body: (photos: unknown[]) => ({ total_results: photos.length, page: 1, per_page: 15, photos }),
    adapter: (apiKey: string | undefined, fetch: Fetch) => new PexelsImageAdapter({ apiKey, fetch }),
    credit: "Photo by Daniel Koh on Pexels",
    creditUrl: "https://www.pexels.com/photo/coffee-on-a-marble-table-2014422/",
    uncredited: [
      ["no photographer name", { photographer: undefined }],
      ["a blank photographer name", { photographer: "  " }],
      ["no page to link to", { url: undefined }],
      ["a link that is not a web address", { url: "javascript:void(0)" }],
    ] as [string, object][],
  },
];

type Vendor = (typeof VENDORS)[number];

function stubbed(vendor: Vendor, photos: unknown[] = [vendor.photo], replies: Replies = {}) {
  const fetch = stubFetch({ search: () => Response.json(vendor.body(photos)), ...replies });
  return { fetch, adapter: vendor.adapter(KEY, fetch) };
}

const sentTo = (fetch: ReturnType<typeof stubFetch>) => fetch.mock.calls.map(([input]) => new URL(String(input)));
const authorizationOf = (fetch: ReturnType<typeof stubFetch>, call: number) =>
  new Headers(fetch.mock.calls[call][1]?.headers).get("authorization");

describe.each(VENDORS)("$provider stock photos (T10)", (vendor) => {
  useNoNetwork();

  runImageContract(() => stubbed(vendor).adapter, ["stock"]);

  it("returns the photo as inline data with the photographer credited and linked", async () => {
    await expect(stubbed(vendor).adapter.render(REQUEST)).resolves.toEqual({
      media: { url: JPEG_DATA_URL, mime: "image/jpeg", kind: "image", bytes: 10 },
      credit: vendor.credit,
      creditUrl: vendor.creditUrl,
      aiGenerated: false,
      provider: vendor.provider,
    });
  });

  it("searches upright photos for the words and takes one at the size asked for", async () => {
    const { fetch, adapter } = stubbed(vendor);
    await adapter.render(REQUEST);

    const [search, image] = sentTo(fetch);
    expect(search.origin + search.pathname).toBe(vendor.searchUrl);
    expect(search.searchParams.get("query")).toBe("kopitiam counter");
    expect(search.searchParams.get("orientation")).toBe("portrait");
    expect([image.searchParams.get("w"), image.searchParams.get("h")]).toEqual(["1080", "1350"]);
    expect(image.searchParams.get("fit")).toBe("crop");
    expect(authorizationOf(fetch, 0)).toBe(vendor.authorization);
    expect(authorizationOf(fetch, 1)).toBeNull();
  });

  it("widens a smaller request to 1080, keeping its shape", async () => {
    const { fetch, adapter } = stubbed(vendor);
    await adapter.render({ ...REQUEST, width: 540, height: 960 });

    const image = sentTo(fetch)[1];
    expect([image.searchParams.get("w"), image.searchParams.get("h")]).toEqual(["1080", "1920"]);
  });

  it.each(vendor.uncredited)("passes over a photo with %s and takes the next credited one", async (_why, gap) => {
    const { adapter } = stubbed(vendor, [{ ...vendor.photo, ...gap }, vendor.photo]);
    await expect(adapter.render(REQUEST)).resolves.toMatchObject({
      credit: vendor.credit,
      creditUrl: vendor.creditUrl,
    });
  });

  it.each(vendor.uncredited)("gives no photo at all when the only one has %s", async (_why, gap) => {
    const { fetch, adapter } = stubbed(vendor, [{ ...vendor.photo, ...gap }]);
    await expectInvalidInput(adapter, () => adapter.render(REQUEST));
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["narrower than 1080", { width: 1000, height: 1500 }],
    ["wider than it is tall", { width: 6000, height: 4000 }],
    ["shorter than the frame", { width: 1200, height: 1300 }],
    ["of unknown size", { width: undefined, height: undefined }],
  ])("passes over a photo %s", async (_why, size) => {
    const { fetch, adapter } = stubbed(vendor, [{ ...vendor.photo, ...size }]);
    await expectInvalidInput(adapter, () => adapter.render(REQUEST));
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it.each([
    [1350, 1080],
    [1080, 1080],
  ])("refuses a %ix%i request, which is not upright, and sends nothing", async (width, height) => {
    const { fetch, adapter } = stubbed(vendor);
    await expectInvalidInput(adapter, () => adapter.render({ ...REQUEST, width, height }));
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each(["carousel_slide", "generated"] as const)("sends nothing for a %s request", async (kind) => {
    const { fetch, adapter } = stubbed(vendor);
    await expectFailure(() => adapter.render({ ...REQUEST, kind }), "unsupported", vendor.provider);
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([undefined, "", "   "])("fails with auth, sending nothing, when the key is %j", async (apiKey) => {
    const fetch = stubFetch({ search: () => Response.json(vendor.body([vendor.photo])) });
    await expectFailure(() => vendor.adapter(apiKey, fetch).render(REQUEST), "auth", vendor.provider);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("reports a rate-limited search as retryable", async () => {
    const { adapter } = stubbed(vendor, [], { search: () => new Response("slow down", { status: 429 }) });
    const error = await expectFailure(() => adapter.render(REQUEST), "rate_limit", vendor.provider);
    expect(error.retryable).toBe(true);
  });

  it("refuses a search reply that holds no list of photos", async () => {
    const { adapter } = stubbed(vendor, [], { search: () => Response.json({ errors: ["down"] }) });
    await expectFailure(() => adapter.render(REQUEST), "unknown", vendor.provider);
  });

  it.each([
    ["an empty body", () => new Response(new Uint8Array(), { headers: { "content-type": "image/jpeg" } })],
    ["an HTML page", () => new Response("<html>busy</html>", { headers: { "content-type": "text/html" } })],
  ])("refuses %s where the picture should be", async (_why, image) => {
    const { adapter } = stubbed(vendor, [vendor.photo], { image });
    await expectFailure(() => adapter.render(REQUEST), "unknown", vendor.provider);
  });

  it("is what IMAGE_PROVIDER resolves to, keyed by its own setting", async () => {
    const fetch = stubFetch({ search: () => Response.json(vendor.body([vendor.photo])) });
    vi.stubGlobal("fetch", fetch);
    const { image } = getAdapters({ IMAGE_PROVIDER: vendor.provider, [vendor.envVar]: KEY });

    await expect(image.render(REQUEST)).resolves.toMatchObject({ provider: vendor.provider });
    expect(authorizationOf(fetch, 0)).toBe(vendor.authorization);
  });
});

describe("Unsplash's own rules (T10: download notice and photographer link)", () => {
  useNoNetwork();
  const unsplash = VENDORS[0];

  it("sends the download notice for the photo it hands out, with its ixid and the key", async () => {
    const { fetch, adapter } = stubbed(unsplash);
    await adapter.render(REQUEST);

    expect(fetch).toHaveBeenCalledTimes(3);
    expect(sentTo(fetch)[2].toString()).toBe(UNSPLASH_PHOTO.links.download_location);
    expect(authorizationOf(fetch, 2)).toBe(`Client-ID ${KEY}`);
  });

  it("keeps the ixid on the picture's address, which counts the view", async () => {
    const { fetch, adapter } = stubbed(unsplash);
    await adapter.render(REQUEST);
    expect(sentTo(fetch)[1].searchParams.get("ixid")).toBe("M3wxfDB8MXxzZWFyY2h8MXw");
  });

  it("withholds the photo when the download notice fails", async () => {
    const { adapter } = stubbed(unsplash, [UNSPLASH_PHOTO], { notice: () => new Response("", { status: 503 }) });
    await expectFailure(() => adapter.render(REQUEST), "transient", "unsplash");
  });

  it("sends no download notice when the picture does not arrive", async () => {
    const { fetch, adapter } = stubbed(unsplash, [UNSPLASH_PHOTO], { image: () => new Response("", { status: 500 }) });
    await expectFailure(() => adapter.render(REQUEST), "transient", "unsplash");
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["no download address", {}],
    ["a download address outside Unsplash's API", { download_location: "https://example.test/download" }],
  ])("passes over a photo with %s, so no use goes unreported and the key stays put", async (_why, links) => {
    const { fetch, adapter } = stubbed(unsplash, [{ ...UNSPLASH_PHOTO, links }]);
    await expectInvalidInput(adapter, () => adapter.render(REQUEST));
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
