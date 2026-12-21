// Fills templates/carousel/index.html from one Draft slide (T09).

export const SLOT_NAMES = [
  "heading",
  "text",
  "photo_url",
  "photo_credit",
  "slide_no",
  "slide_total",
  "character_url",
  "signoff",
] as const;

export type SlotName = (typeof SLOT_NAMES)[number];

export interface SlideContent {
  heading?: string;
  text?: string;
  photo_query?: string;
  photo_url?: string;
  photo_credit?: string;
  signoff?: string;
}

export interface CarouselDraft {
  identity?: string;
  slides: SlideContent[];
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const URL_CHARS = /^[A-Za-z0-9!#$%&'*+,\-./:;=?@_~]+$/;
const URL_SCHEMES = new Set(["http:", "https:", "data:"]);

// The URL slots sit inside a <style> block, so HTML escaping does not protect
// them: a quote or paren would close url("…") and a "<" would close the block.
// Only well-formed http(s)/data URLs of plain URL characters get through.
export function safeUrl(raw: string | undefined): string {
  const url = (raw ?? "").trim();
  if (!url || !URL_CHARS.test(url)) return "";
  try {
    return URL_SCHEMES.has(new URL(url).protocol) ? url : "";
  } catch {
    return "";
  }
}

export function slideSlots(
  slide: SlideContent,
  slideNo: number,
  slideTotal: number,
): Record<SlotName, string> {
  const photoUrl = safeUrl(slide.photo_url);
  return {
    heading: escapeHtml(slide.heading ?? ""),
    text: escapeHtml(slide.text ?? ""),
    photo_url: photoUrl,
    photo_credit: escapeHtml(slide.photo_credit ?? ""),
    slide_no: String(slideNo),
    slide_total: String(slideTotal),
    character_url: "",
    signoff: escapeHtml(slide.signoff ?? ""),
  };
}

export function fillSlots(template: string, slots: Record<SlotName, string>): string {
  let html = template;
  for (const name of SLOT_NAMES) html = html.split(`{{${name}}}`).join(slots[name]);
  const unfilled = html.match(/\{\{[^{}]*\}\}/);
  if (unfilled) {
    throw new Error(`carousel template has a slot the renderer cannot fill: ${unfilled[0]}`);
  }
  return html;
}

// The template's own comments document the slots in {{braces}}, which are not
// slots to fill; the renderer drops comments before checking for leftovers.
export function stripComments(template: string): string {
  return template.replace(/<!--[\s\S]*?-->/g, "");
}

export function slideHtml(template: string, slide: SlideContent, index: number, total: number): string {
  return fillSlots(stripComments(template), slideSlots(slide, index + 1, total));
}
