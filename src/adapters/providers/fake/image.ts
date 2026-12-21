import type { ImageAdapter, ImageRequest, ImageResult } from "../../image";
import { FAKE_PROVIDER, FakeBase, invalidInput } from "./common";

export class FakeImageAdapter extends FakeBase implements ImageAdapter {
  readonly name = FAKE_PROVIDER;

  async render(req: ImageRequest): Promise<ImageResult> {
    this.enter("render", req);
    if (!Number.isInteger(req.width) || req.width <= 0 || !Number.isInteger(req.height) || req.height <= 0) {
      throw invalidInput(`size ${req.width}x${req.height} is not a positive whole number`);
    }
    if (req.kind === "stock" && (req.query ?? "").trim() === "") throw invalidInput("stock image needs a query");
    if (req.kind === "generated" && (req.prompt ?? "").trim() === "") {
      throw invalidInput("generated image needs a prompt");
    }
    if (req.kind === "carousel_slide" && (req.template ?? "").trim() === "") {
      throw invalidInput("carousel slide needs a template");
    }
    return {
      media: {
        url: `memory://image/${slugFor(req)}.png`,
        mime: "image/png",
        kind: "image",
      },
      credit: req.kind === "stock" ? "fake credit" : undefined,
      aiGenerated: req.kind === "generated",
      provider: FAKE_PROVIDER,
    };
  }
}

// The url depends on the request only, so the same request always names the same asset.
function slugFor(req: ImageRequest): string {
  const subject = req.template ?? req.query ?? req.prompt ?? "media";
  return `${req.kind}-${subject}-${req.width}x${req.height}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
