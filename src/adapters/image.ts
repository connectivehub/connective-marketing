import type { MediaRef } from "./types";

// Carousel render, stock and generated images.
export interface ImageRequest {
  kind: "carousel_slide" | "stock" | "generated";
  template?: string;
  slots?: Record<string, string>;
  query?: string;
  prompt?: string;
  width: number;
  height: number;
}

export interface ImageResult {
  media: MediaRef;
  credit?: string;
  /** The link the credit needs. A picture cannot carry one, so it travels beside it. */
  creditUrl?: string;
  aiGenerated: boolean;
  provider: string;
}

export interface ImageAdapter {
  readonly name: string;
  render(req: ImageRequest): Promise<ImageResult>;
}
