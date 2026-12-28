// Shows what the Instagram feed shows of a caption before "... more", and checks the rest.
// Ported from skills/ig-caption/caption.py in instagram-agent-skill (MIT): see
// scripts/ig-tools/NOTICE.

import { PLATFORM_CHAR_LIMITS } from "../guardrails/config.ts";
import { invisibleIn, stripInvisible } from "../guardrails/text.ts";
import { CONCRETE } from "./beats.ts";

/** Roughly where the feed cuts. The real number moves with the phone, the font and the line breaks. */
export const TRUNCATE_AT = 125;
/** Instagram's cap on hashtags for a post or Reel, down from 30 in December 2025. */
const HASHTAG_CAP = 5;

// Several tags can be typed with no space between them, and Instagram counts each.
const HASHTAGS = /(?<![\p{L}\p{N}_&/])(?:#[\p{L}\p{N}_]+)+/gu;
const LINK = /https?:\/\/\S+|\bwww\.\S+|\b[a-z0-9-]+\.(?:com|co|io|net|org|ai|app|sg)\/\S*/gi;
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}]/gu;
const EMOJI_LINE = /^[ \t]*[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gmu;

const ASKS: [RegExp, string][] = [
  [/\bcomment (?:the word |")?[A-Z0-9]{2,}\b/i, "comment a keyword"],
  [/\b(?:dm|message) me\b/i, "DM me"],
  [/\bsave (?:this|it)\b/i, "save this"],
  [/\bshare (?:this|it)\b/i, "share this"],
  [/\bfollow (?:me|for)\b/i, "follow"],
  [/\blink in (?:my )?bio\b/i, "link in bio"],
  [/\b(?:swipe|tap) (?:through|left|right|for|to)\b/i, "swipe or tap"],
  [/\btell me\b|\bwhat would you\b|\bwhich one\b/i, "answer a question"],
];

const GENERIC_TAGS = new Set(
  ["#viral", "#fyp", "#explore", "#explorepage", "#foryou", "#foryoupage", "#trending", "#instagood", "#love", "#follow", "#like4like", "#reels", "#reelsinstagram", "#viralreels", "#instadaily"],
);

export interface CaptionCheck {
  check: string;
  status: "PASS" | "WARN" | "FAIL";
  detail: string;
}

export interface CaptionReport {
  characters: number;
  /** What the feed shows. */
  visible: string;
  truncated: boolean;
  hashtags: string[];
  asks: string[];
  checks: CaptionCheck[];
  verdict: "READY" | "REVIEW" | "FIX";
}

const tagsIn = (text: string): string[] => (text.match(HASHTAGS) ?? []).flatMap((run) => run.match(/#[\p{L}\p{N}_]+/gu)!);

export function lintCaption(caption: string, options: { cut?: number; keywords?: string[] } = {}): CaptionReport {
  const cut = options.cut ?? TRUNCATE_AT;
  const limit = PLATFORM_CHAR_LIMITS.instagram!;
  const sent = caption.replace(/\r\n?/g, "\n").trim();
  // Counted and cut as it would be sent, in code points; read without the hidden characters.
  const characters = [...sent].length;
  const text = stripInvisible(sent).trim();
  const visible = stripInvisible([...sent].slice(0, cut).join(""));
  const firstLine = text.split("\n")[0]!.trim();
  const firstLength = [...firstLine].length;
  const hashtags = tagsIn(text);
  const asks = ASKS.filter(([pattern]) => pattern.test(text)).map(([, name]) => name);

  const checks: CaptionCheck[] = [];
  const add = (check: string, status: CaptionCheck["status"], detail: string) => checks.push({ check, status, detail });

  add("LENGTH", characters > limit ? "FAIL" : "PASS", `${characters} / ${limit} characters`);

  if (firstLine.startsWith("#") || firstLine.startsWith("@")) add("FIRST LINE", "FAIL", "it opens on a hashtag or a mention");
  else if (firstLength > cut) add("FIRST LINE", "WARN", `${firstLength} characters, so it's cut at ${cut}`);
  else add("FIRST LINE", "PASS", `${firstLength} characters, shown whole`);

  const concrete = CONCRETE.test(visible);
  add("HOOK IS CONCRETE", concrete ? "PASS" : "WARN", concrete ? "a number or a name before the cut" : "no number and no name before the cut");

  const generic = hashtags.filter((tag) => GENERIC_TAGS.has(tag.toLowerCase()));
  if (hashtags.length > HASHTAG_CAP) add("HASHTAGS", "FAIL", `${hashtags.length} hashtags, over Instagram's cap of ${HASHTAG_CAP}`);
  else if (generic.length > 0) add("HASHTAGS", "WARN", `${hashtags.length} hashtags, ${generic.length} of them generic (${generic.join(", ")})`);
  else add("HASHTAGS", "PASS", hashtags.length > 0 ? `${hashtags.length}: ${hashtags.join(" ")}` : "none");

  const early = tagsIn(visible).length > 0;
  add("TAG PLACEMENT", early ? "WARN" : "PASS", early ? "a hashtag takes up room before the cut" : "no hashtag before the cut");

  const links = text.match(LINK)?.length ?? 0;
  add("LINKS", links > 0 ? "WARN" : "PASS", links > 0 ? `${links === 1 ? "a link" : `${links} links`}, and nobody can click in a caption` : "no links");

  // No ask is fine: skills/produce/infographic-reels asks for none in a Reel.
  if (asks.length > 1) add("ONE ASK", "WARN", `${asks.length} asks (${asks.join(", ")}). Keep one at most`);
  else add("ONE ASK", "PASS", asks.length === 1 ? `one ask: ${asks[0]}` : "no ask");

  const emoji = text.match(EMOJI)?.length ?? 0;
  const bullets = text.match(EMOJI_LINE)?.length ?? 0;
  const perHundred = (emoji * 100) / Math.max(characters, 1);
  if (bullets > 1) add("EMOJI", "WARN", `${bullets} lines start with an emoji, which reads as a template`);
  else add("EMOJI", perHundred > 4 ? "WARN" : "PASS", `${emoji} emoji, ${perHundred.toFixed(1)} per 100 characters`);

  const hidden = invisibleIn(caption.trim());
  add("INVISIBLE", hidden.length > 0 ? "WARN" : "PASS", hidden.length > 0 ? `${hidden.join(", ")}. Run scripts/ig-tools/strip.ts` : "no hidden characters or odd spaces");

  const keywords = (options.keywords ?? []).map((word) => word.trim()).filter(Boolean);
  if (keywords.length > 0) {
    const has = (within: string) => (word: string) => within.toLowerCase().includes(word.toLowerCase());
    const found = keywords.filter(has(text));
    const missing = keywords.filter((word) => !found.includes(word));
    add(
      "SEARCH TERMS",
      missing.length === 0 ? "PASS" : found.length > 0 ? "WARN" : "FAIL",
      `${found.length} of ${keywords.length} present, ${found.filter(has(visible)).length} before the cut${missing.length > 0 ? `. Missing: ${missing.join(", ")}` : ""}`,
    );
  }

  return {
    characters,
    visible,
    truncated: characters > cut,
    hashtags,
    asks,
    checks,
    verdict: checks.some(({ status }) => status === "FAIL") ? "FIX" : checks.some(({ status }) => status === "WARN") ? "REVIEW" : "READY",
  };
}

const BOX_WIDTH = 52;
const BOX_LINES = 8;

function wrap(line: string): string[] {
  const rows: string[] = [];
  let row = "";
  for (let word of line.split(/\s+/).filter(Boolean)) {
    if (row && [...row].length + 1 + [...word].length > BOX_WIDTH) {
      rows.push(row);
      row = "";
    }
    while ([...word].length > BOX_WIDTH) {
      rows.push([...word].slice(0, BOX_WIDTH).join(""));
      word = [...word].slice(BOX_WIDTH).join("");
    }
    row = row ? `${row} ${word}` : word;
  }
  return [...rows, row];
}

export function showCaption(report: CaptionReport): string {
  const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;
  const head = `CAPTION LINT · ${report.characters} chars · ${count(report.hashtags.length, "hashtag")} · ${count(report.asks.length, "ask")}`;
  const tail = report.truncated ? "... more" : "(whole caption fits)";
  return [
    head,
    "=".repeat(Math.max(head.length, 62)),
    "  WHAT THE FEED SHOWS",
    `  +${"-".repeat(BOX_WIDTH + 2)}+`,
    ...report.visible.split("\n").flatMap(wrap).slice(0, BOX_LINES).map((row) => `  | ${row}${" ".repeat(BOX_WIDTH - [...row].length)} |`),
    `  +${"-".repeat(BOX_WIDTH - tail.length)} ${tail} +`,
    "",
    ...report.checks.map(({ check, status, detail }) => `  ${status.padEnd(5)} ${check.padEnd(17)} ${detail}`),
    "-".repeat(Math.max(head.length, 62)),
    `  VERDICT  ${report.verdict}`,
  ].join("\n");
}
