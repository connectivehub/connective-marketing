import "@fontsource-variable/inter-tight";
import { continueRender, delayRender } from "remotion";

export const FPS = 30;
export const ORANGE = "#ff6b35";
export const NAVY = "#0b1626";
export const PAPER = "#f7f4ef";
export const MUTED = "#5d6878";
export const FONT = "'Inter Tight Variable', sans-serif";

// Holds the first frame until the font is in, so no frame is drawn in a fallback.
const font = delayRender("Inter Tight");
Promise.all([400, 600, 800].map((weight) => document.fonts.load(`${weight} 40px 'Inter Tight Variable'`)))
  .then(() => continueRender(font));
