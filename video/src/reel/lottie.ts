// Lottie files in our colours. @remotion/lottie plays them by frame: see skills/produce/infographic-reels/media/animation/toolbox.md.

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

const toHex = (rgb: number[]): string => `#${rgb.slice(0, 3).map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("")}`;
const toRgb = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/** Calls `visit` on every flat colour in the file. Gradients and animated colours aren't covered, so look at the result. */
function eachColour(node: Json, visit: (rgb: number[]) => void): void {
  if (Array.isArray(node)) node.forEach((child) => eachColour(child, visit));
  else if (node && typeof node === "object") {
    const colour = (node.ty === "fl" || node.ty === "st") && node.c && typeof node.c === "object" && !Array.isArray(node.c) ? node.c.k : null;
    if (Array.isArray(colour) && colour.length >= 3 && colour.every((v) => typeof v === "number")) visit(colour as number[]);
    Object.values(node).forEach((child) => eachColour(child, visit));
  }
}

/** The colours a file uses, to decide what each becomes. */
export function colours(file: object): string[] {
  const found = new Set<string>();
  eachColour(file as Json, (rgb) => found.add(toHex(rgb)));
  return [...found];
}

/** The same file with some colours swapped, such as `{ "#25d366": "#ff6b35" }`. The original isn't changed. */
export function recolour<File extends object>(file: File, swap: Record<string, string>): File {
  const copy = structuredClone(file);
  const to = new Map(Object.entries(swap).map(([from, hex]) => [from.toLowerCase(), toRgb(hex)]));
  eachColour(copy as unknown as Json, (rgb) => to.get(toHex(rgb))?.forEach((value, i) => (rgb[i] = value)));
  return copy;
}
