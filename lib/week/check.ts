// Everything that must be true of a week before Leon sees it. No network.

import { gradeContent } from "../grade/index.ts";
import { POLICY_KEYWORDS } from "../guardrails/config.ts";
import { runGuardrails, type GuardrailConfig } from "../guardrails/index.ts";
import { containsPhrase, tokenize } from "../guardrails/text.ts";
import type { Draft } from "../schemas/types.ts";
import { readText } from "./files.ts";
import { repeatProblems, type PastRow } from "./past.ts";
import type { Piece, Week } from "./types.ts";

/** How old a source check may be. A quarter-old figure can have moved. */
export const MAX_CLAIM_AGE_DAYS = 21;

export interface Problem {
  piece: string;
  problem: string;
}

export interface CheckOptions {
  /** YYYY-MM-DD. */
  today: string;
  guardrails: GuardrailConfig;
  /** Everything already said. Missing means it wasn't checked. */
  past?: readonly PastRow[];
}

const DAY_MS = 86_400_000;

/** Every string a video shows. File names aren't shown. */
export function shownText(value: unknown, key = ""): string[] {
  if (typeof value === "string") return key === "src" ? [] : [value];
  if (Array.isArray(value)) return value.flatMap((item) => shownText(item, key));
  if (value !== null && typeof value === "object") {
    return Object.entries(value).flatMap(([name, item]) => shownText(item, name));
  }
  return [];
}

// 10x, 91%, S$350, 10,000. A bare small number ("three things", "8 hours") isn't a claim about
// the world by itself, but the post around it might be, so a writer lists those by hand.
const FIGURE = /(?:S\$|US\$|\$)\s?\d[\d,.]*|\d[\d,.]*\s?%|\d{1,3}(?:,\d{3})+/g;

function claimProblems(piece: Piece, text: string, today: string): string[] {
  const problems: string[] = [];
  const claims = piece.claims ?? [];
  for (const claim of claims) {
    const name = `"${claim.text}"`;
    if (!text.includes(claim.text)) problems.push(`the claim ${name} isn't in the post any more`);
    if (!/^https:\/\//.test(claim.source ?? "")) problems.push(`${name} has no source`);
    const age = (Date.parse(today) - Date.parse(claim.checked_on)) / DAY_MS;
    if (Number.isNaN(age) || age < 0) problems.push(`${name} has no usable check date`);
    else if (age > MAX_CLAIM_AGE_DAYS) problems.push(`${name} was last checked ${age} days ago`);
  }
  if (piece.illustrative === true) {
    if (!/\b(made[- ]up|our own round|illustrative|example) (numbers|figures)\b/i.test(text)) {
      problems.push("its numbers are made up, and it doesn't say so");
    }
    return problems;
  }
  for (const figure of text.match(FIGURE) ?? []) {
    const bare = figure.replace(/[.,]$/, "");
    if (!claims.some((claim) => claim.text.includes(bare))) problems.push(`${bare} has no source`);
  }
  return problems;
}

export function checkPiece(folder: string, piece: Piece, options: CheckOptions): string[] {
  const body = readText(folder, piece.text);
  const onScreen = piece.video === undefined ? [] : shownText(piece.video.props);
  const draft: Pick<Draft, "identity" | "platform" | "body" | "script" | "ai_label_required"> = {
    identity: piece.channel === "instagram" ? "connective_labs" : "leon",
    platform: piece.channel,
    body,
    ...(onScreen.length > 0 ? { script: onScreen.join("\n") } : {}),
    ai_label_required: piece.ai_label === true,
  };
  const report = runGuardrails(
    {
      draft,
      assets: piece.video?.kind === "drama" ? [{ ai_generated: true }] : [],
      postDate: options.today,
      story: piece.story === true,
      isPolicyPost: piece.sensitive === true,
    },
    options.guardrails,
  );
  const grade = gradeContent(
    {
      text: body,
      platform: draft.platform,
      identity: draft.identity,
      postDate: options.today,
      links: (piece.claims ?? []).map((claim) => claim.source),
    },
    { guardrails: options.guardrails },
  );
  const tokens = tokenize([body, ...onScreen].join("\n"));
  const policy = piece.sensitive !== true && POLICY_KEYWORDS.find((word) => containsPhrase(tokens, word));
  return [
    ...new Set([
      ...(policy ? [`it says "${policy}", so mark it sensitive if it's about policy, or reword it`] : []),
      ...report.failures.map((failure) => failure.reason ?? failure.check),
      ...grade.layer1.hardFails.map((fail) => fail.reason),
      ...repeatProblems(folder, piece, options.past ?? [], options.today),
      ...claimProblems(piece, [body, ...onScreen].join("\n"), options.today),
    ]),
  ];
}

export function checkWeek(folder: string, week: Week, options: CheckOptions): Problem[] {
  const problems = week.pieces.flatMap((piece) =>
    checkPiece(folder, piece, options).map((problem) => ({ piece: piece.id, problem })),
  );
  const hot = week.pieces.filter((piece) => piece.hot !== undefined);
  for (const { id, hot: notes } of hot) {
    if (!notes!.proof?.trim() || !notes!.reply?.trim()) {
      problems.push({ piece: id, problem: "a hot post needs its proof and a reply ready" });
    }
  }
  if (hot.length > 1) problems.push({ piece: hot[1]!.id, problem: "one hot post a week is the most" });
  return problems;
}

const CHANNEL_NAMES = { linkedin: "LinkedIn", x: "X", instagram: "Instagram" } as const;
const DAY_NAMES = { mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat", sun: "Sun" } as const;

/** The batch as Leon sees it: every post, whole, with its number. */
export function showWeek(folder: string, week: Week): string {
  return week.pieces
    .map((piece, index) => {
      const video = piece.video === undefined ? "" : ` · video ${piece.video.file}`;
      const flag = `${piece.hot === undefined ? "" : " · HOT"}${piece.sensitive === true ? " · needs his yes by number" : ""}`;
      return `${index + 1}. ${CHANNEL_NAMES[piece.channel]} · ${DAY_NAMES[piece.day]} ${piece.time}${video}${flag}\n\n${readText(folder, piece.text)}`;
    })
    .join("\n\n---\n\n");
}
