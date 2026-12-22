// Unsplash's API rules: https://help.unsplash.com/en/articles/2511245-unsplash-api-guidelines
import type { ImageAdapter, ImageRequest, ImageResult } from "../../image";
import { callVendor, readJson, vendorError } from "../shared/http";
import { stockPhoto, webUrl, type Frame, type StockCandidate, type StockOptions } from "../shared/stock-image";

const PROVIDER = "unsplash";
const API_ORIGIN = "https://api.unsplash.com";
// Unsplash requires every link back to it to carry the app's name this way.
const REFERRAL = { utm_source: "connective_marketing", utm_medium: "referral" };

export interface UnsplashOptions extends StockOptions {
  accessKey?: string;
}

interface Photo {
  width?: unknown;
  height?: unknown;
  urls?: { raw?: unknown };
  links?: { download_location?: unknown };
  user?: { name?: unknown; links?: { html?: unknown } };
}

export class UnsplashImageAdapter implements ImageAdapter {
  readonly name = PROVIDER;

  constructor(private readonly options: UnsplashOptions = {}) {}

  render(req: ImageRequest): Promise<ImageResult> {
    return stockPhoto(
      { provider: PROVIDER, label: "Unsplash", search: (query, frame) => this.search(query, frame) },
      req,
      this.options,
    );
  }

  private async call(url: string) {
    const accessKey = this.options.accessKey?.trim();
    if (!accessKey) throw vendorError(PROVIDER, "auth", "UNSPLASH_ACCESS_KEY is not set");
    return callVendor({
      provider: PROVIDER,
      url,
      init: { headers: { authorization: `Client-ID ${accessKey}`, "accept-version": "v1" } },
      fetch: this.options.fetch,
      timeoutMs: this.options.timeoutMs,
    });
  }

  private async search(query: string, frame: Frame): Promise<StockCandidate[]> {
    const url = `${API_ORIGIN}/search/photos?${new URLSearchParams({ query, orientation: "portrait", per_page: "15" })}`;
    const body = readJson(PROVIDER, await this.call(url)) as { results?: (Photo | null)[] } | null;
    if (!Array.isArray(body?.results)) {
      throw vendorError(PROVIDER, "unknown", `${PROVIDER} returned no list of results`);
    }
    return body.results.map((photo) => this.candidate(photo ?? {}, frame));
  }

  private candidate(photo: Photo, frame: Frame): StockCandidate {
    // The download notice carries the key, so it goes to Unsplash's API and nowhere else.
    const location = webUrl(photo.links?.download_location);
    const notice = location && new URL(location).origin === API_ORIGIN ? location : undefined;
    // A photo whose use cannot be reported is not one Unsplash lets us hand out.
    if (!notice) return {};
    return {
      width: photo.width,
      height: photo.height,
      photographer: photo.user?.name,
      creditUrl: webUrl(photo.user?.links?.html, REFERRAL),
      // Setting the size keeps the address's ixid, which is how Unsplash counts the view.
      imageUrl: webUrl(photo.urls?.raw, {
        w: String(frame.width),
        h: String(frame.height),
        fit: "crop",
        fm: "jpg",
        q: "80",
      }),
      // Unsplash counts a picked photo as a download and requires this notice for it.
      reportUse: async () => {
        await this.call(notice);
      },
    };
  }
}
