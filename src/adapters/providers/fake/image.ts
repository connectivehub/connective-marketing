import type { ImageAdapter, ImageRequest, ImageResult } from "../../image";
import { FAKE_PROVIDER, FakeBase, invalidInput } from "./common";

export class FakeImageAdapter extends FakeBase implements ImageAdapter {
  readonly name = FAKE_PROVIDER;

  async render(req: ImageRequest): Promise<ImageResult> {
    this.enter("render", req);
    if (!Number.isInteger(req.width) || req.width <= 0 || !Number.isInteger(req.height) || req.height <= 0) {
      throw invalidInput(`size ${req.width}x${req.height} is not a positive whole number`);
    }
    return {
      media: {
        url: `memory://image/${this.calls.length}.png`,
        mime: "image/png",
        kind: "image",
      },
      credit: req.kind === "stock" ? "fake credit" : undefined,
      aiGenerated: req.kind === "generated",
      provider: FAKE_PROVIDER,
    };
  }
}
