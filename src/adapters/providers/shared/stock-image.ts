import type { ImageRequest, ImageResult } from "../../image";
import { callVendor, vendorError, type Fetch } from "./http";

// The carousel slide is 1080 wide, so a narrower photo would be stretched on it.
const MIN_WIDTH = 1080;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

export interface StockOptions {
  fetch?: Fetch;
  timeoutMs?: number;
}

export interface Frame {
  width: number;
  height: number;
}

/** One search result as the vendor described it, where any field can be missing. */
export interface StockCandidate {
  width?: unknown;
  height?: unknown;
  photographer?: unknown;
  /** Where the credit links to. */
  creditUrl?: string;
  /** The picture, cropped to the frame asked for. */
  imageUrl?: string;
  /** Tells the vendor the photo was taken. If this fails the photo is not handed out. */
  reportUse?: () => Promise<void>;
}

export interface StockVendor {
  provider: string;
  /** The vendor's name as the credit line writes it. */
  label: string;
  search(query: string, frame: Frame): Promise<StockCandidate[]>;
}

/** An address a reader or a request can safely follow, with `params` set on it. */
export function webUrl(value: unknown, params: Record<string, string> = {}): string | undefined {
  if (typeof value !== "string" || !URL.canParse(value)) return undefined;
  const url = new URL(value);
  if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
  for (const [name, param] of Object.entries(params)) url.searchParams.set(name, param);
  return url.toString();
}

function frameFor(provider: string, req: ImageRequest): Frame {
  const { width, height } = req;
  if (!Number.isInteger(width) || width <= 0 || !Number.isInteger(height) || height <= 0) {
    throw vendorError(provider, "invalid_input", `size ${width}x${height} is not a positive whole number`);
  }
  if (height <= width) {
    throw vendorError(provider, "invalid_input", `a stock photo is upright, but ${width}x${height} is not`);
  }
  if (width >= MIN_WIDTH) return { width, height };
  return { width: MIN_WIDTH, height: Math.round((height * MIN_WIDTH) / width) };
}

// A photo that cannot be credited, or is too small for the frame, is passed over.
function usable(candidate: StockCandidate, frame: Frame) {
  const { width, height, creditUrl, imageUrl, reportUse } = candidate;
  const name = typeof candidate.photographer === "string" ? candidate.photographer.replace(/\s+/g, " ").trim() : "";
  if (!name || !creditUrl || !imageUrl) return undefined;
  if (typeof width !== "number" || typeof height !== "number") return undefined;
  if (height <= width || width < frame.width || height < frame.height) return undefined;
  return { name, creditUrl, imageUrl, reportUse };
}

export async function stockPhoto(
  vendor: StockVendor,
  req: ImageRequest,
  options: StockOptions,
): Promise<ImageResult> {
  const { provider } = vendor;
  if (req.kind !== "stock") {
    throw vendorError(provider, "unsupported", `${provider} only answers stock requests, not ${req.kind}`);
  }
  const frame = frameFor(provider, req);
  const query = (req.query ?? "").trim();
  if (query === "") throw vendorError(provider, "invalid_input", "stock image needs a query");

  const photo = (await vendor.search(query, frame))
    .map((candidate) => usable(candidate, frame))
    .find((candidate) => candidate !== undefined);
  if (!photo) {
    throw vendorError(provider, "invalid_input", `${provider} has no credited upright photo for these words`);
  }

  // The image address comes from the vendor's reply, so it gets no key.
  const reply = await callVendor({
    provider,
    url: photo.imageUrl,
    fetch: options.fetch,
    timeoutMs: options.timeoutMs,
  });
  const mime = reply.contentType.split(";")[0].trim().toLowerCase();
  if (reply.body.byteLength === 0 || !PHOTO_TYPES.includes(mime)) {
    throw vendorError(provider, "unknown", `${provider} returned no picture`);
  }
  // After the picture is in hand, so a failed fetch is not counted as a use.
  await photo.reportUse?.();

  // Inline data, because the slide template refuses outside addresses.
  return {
    media: {
      url: `data:${mime};base64,${Buffer.from(reply.body).toString("base64")}`,
      mime,
      kind: "image",
      bytes: reply.body.byteLength,
    },
    credit: `Photo by ${photo.name} on ${vendor.label}`,
    creditUrl: photo.creditUrl,
    aiGenerated: false,
    provider,
  };
}
