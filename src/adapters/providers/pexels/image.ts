// Pexels' API rules: https://www.pexels.com/api/documentation/#guidelines
import type { ImageAdapter, ImageRequest, ImageResult } from "../../image";
import { callVendor, readJson, vendorError } from "../shared/http";
import { stockPhoto, webUrl, type Frame, type StockCandidate, type StockOptions } from "../shared/stock-image";

const PROVIDER = "pexels";
const ENDPOINT = "https://api.pexels.com/v1/search";

export interface PexelsOptions extends StockOptions {
  apiKey?: string;
}

interface Photo {
  width?: unknown;
  height?: unknown;
  /** The photo's own page on Pexels. */
  url?: unknown;
  photographer?: unknown;
  src?: { original?: unknown };
}

export class PexelsImageAdapter implements ImageAdapter {
  readonly name = PROVIDER;

  constructor(private readonly options: PexelsOptions = {}) {}

  render(req: ImageRequest): Promise<ImageResult> {
    return stockPhoto(
      { provider: PROVIDER, label: "Pexels", search: (query, frame) => this.search(query, frame) },
      req,
      this.options,
    );
  }

  private async search(query: string, frame: Frame): Promise<StockCandidate[]> {
    const apiKey = this.options.apiKey?.trim();
    if (!apiKey) throw vendorError(PROVIDER, "auth", "PEXELS_API_KEY is not set");
    const reply = await callVendor({
      provider: PROVIDER,
      url: `${ENDPOINT}?${new URLSearchParams({ query, orientation: "portrait", per_page: "15" })}`,
      init: { headers: { authorization: apiKey } },
      fetch: this.options.fetch,
      timeoutMs: this.options.timeoutMs,
    });
    const body = readJson(PROVIDER, reply) as { photos?: (Photo | null)[] } | null;
    if (!Array.isArray(body?.photos)) {
      throw vendorError(PROVIDER, "unknown", `${PROVIDER} returned no list of photos`);
    }
    return body.photos.map((photo) => ({
      width: photo?.width,
      height: photo?.height,
      photographer: photo?.photographer,
      // Pexels asks for the credit to link to the photo's page.
      creditUrl: webUrl(photo?.url),
      // The ready-made "portrait" size is only 800 wide, so size the original instead.
      imageUrl: webUrl(photo?.src?.original, {
        auto: "compress",
        cs: "tinysrgb",
        fit: "crop",
        w: String(frame.width),
        h: String(frame.height),
      }),
    }));
  }
}
