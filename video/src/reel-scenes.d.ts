// The drawing code of one Reel. It lives with the piece, and video/reel-build.ts points this name at it.
declare module "reel-scenes" {
  export const Scene: (props: { index: number; frame: number; length: number }) => import("react").ReactNode;
  /** Beats drawn on a dark ground. */
  export const dark: number[] | undefined;
  /** A caption's height on the frame, by beat, where the usual place would cover the picture. */
  export const captionTop: Record<number, number> | undefined;
}
