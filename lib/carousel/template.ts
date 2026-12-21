// Fills templates/carousel/index.html from one Draft slide (T09).

import type { DraftSlide, Identity } from "../schemas/types";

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

export interface CarouselSlide extends DraftSlide {
  photo_url?: string;
  photo_credit?: string;
  signoff?: string;
}

export interface CarouselDraft {
  identity?: Identity;
  slides: CarouselSlide[];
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

// The photo URL sits inside a <style> block, so HTML escaping does not protect
// it: a quote or paren would close url("…"). Only inline images get through,
// and remote photos wait for the stock picker (T10) rather than rendering an
// empty grey box.
export function photoUrl(slide: CarouselSlide, slideNumber: number): string {
  const url = (slide.photo_url ?? "").trim();
  if (url === "") return "";
  if (!url.startsWith("data:image/") || !URL_CHARS.test(url)) {
    const shown = url.length > 60 ? `${url.slice(0, 60)}…` : url;
    throw new Error(
      `slide ${slideNumber}: photo_url must be an inline "data:image/…" URL until the stock photo picker lands (T10), got "${shown}"`,
    );
  }
  return url;
}

export function slideSlots(
  slide: CarouselSlide,
  slideNo: number,
  slideTotal: number,
): Record<SlotName, string> {
  return {
    heading: escapeHtml(slide.heading ?? ""),
    text: escapeHtml(slide.text ?? ""),
    photo_url: photoUrl(slide, slideNo),
    photo_credit: escapeHtml(slide.photo_credit ?? ""),
    slide_no: String(slideNo),
    slide_total: String(slideTotal),
    character_url: "",
    signoff: escapeHtml(slide.signoff ?? ""),
  };
}

// One pass over the template: a value that happens to contain {{…}} is inserted
// as text and never scanned again, so slide copy with braces stays literal.
export function fillSlots(template: string, slots: Record<SlotName, string>): string {
  return template.replace(/\{\{([^{}]*)\}\}/g, (token, name: string) => {
    if (!Object.hasOwn(slots, name)) {
      throw new Error(`carousel template has a slot the renderer cannot fill: ${token}`);
    }
    return slots[name as SlotName];
  });
}

// The template's own comments document the slots in {{braces}}, which are not
// slots to fill; the renderer drops comments before filling.
export function stripComments(template: string): string {
  return template.replace(/<!--[\s\S]*?-->/g, "");
}

export function slideHtml(template: string, slide: CarouselSlide, index: number, total: number): string {
  return fillSlots(stripComments(template), slideSlots(slide, index + 1, total));
}
