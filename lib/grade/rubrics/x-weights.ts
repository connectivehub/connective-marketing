// The one table of X ranking signals this grader scores.
//
// Two different numbers sit in each row. `published` is what X itself released: weights on
// the predicted probability that a viewer takes an action. They are not points for a trait
// of the text, and X says they cannot be read as "one reply is worth N likes". `points` is
// this grader's own heuristic for how much a text trait that invites that action is worth.
// Every `points` value is a heuristic.

export interface PublishedWeight {
  name: string;
  value: number;
  source: string;
}

export interface XSignalRow {
  signal: XSignalId;
  /** Heuristic rubric points. Negative for a penalty. */
  points: number;
  published: PublishedWeight[];
  note: string;
}

export type XSignalId =
  | "x.reply_chain"
  | "x.reply_prompt"
  | "x.share"
  | "x.save"
  | "x.dwell_hook"
  | "x.external_link"
  | "x.hashtag_stuffing"
  | "x.engagement_bait";

// github.com/xai-org/x-algorithm, home-mixer/params/param.rs, default values at commit
// 706805e (18 December 2026).
const CURRENT = "xai-org/x-algorithm home-mixer/params/param.rs @706805e";
// github.com/twitter/the-algorithm-ml, projects/home/recap/README.md, "current weighting
// (April 5, 2023)". Superseded, and kept only for a signal the current file dropped.
const APRIL_2023 = "twitter/the-algorithm-ml projects/home/recap/README.md (5 April 2023)";

const current = (name: string, value: number): PublishedWeight => ({ name, value, source: CURRENT });

export const X_SIGNAL_TABLE: readonly XSignalRow[] = [
  {
    signal: "x.reply_chain",
    points: 10,
    published: [current("ReplyWeight", 5.0), current("BidirectionalFollowReplyWeightBoost", 15.0)],
    note: "A stance and a question start reply chains.",
  },
  {
    signal: "x.reply_prompt",
    points: 9,
    published: [{ name: "reply_engaged_by_author", value: 75.0, source: APRIL_2023 }],
    note: "A real closing question gives the author something to answer. The current file has no such weight.",
  },
  {
    signal: "x.share",
    points: 7,
    published: [current("RetweetWeight", 1.0), current("QuoteWeight", 7.0), current("ShareWeight", 2.118)],
    note: "A line that stands alone is what gets reposted or quoted.",
  },
  {
    signal: "x.save",
    points: 6,
    published: [current("ShareViaCopyLinkWeight", 20.0), current("ShareViaDmWeight", 5.0)],
    note: "X publishes no bookmark weight; private shares are the nearest published actions.",
  },
  {
    signal: "x.dwell_hook",
    points: 8,
    published: [
      current("DwellWeight", 0.05),
      current("ContDwellTimeWeight", 0.0075),
      current("NotDwelledWeight", -0.02),
    ],
    note: "A short first line and short paragraphs hold a reader.",
  },
  {
    signal: "x.external_link",
    points: -10,
    published: [current("OpenLinkWeight", 0.2)],
    note: "Heuristic penalty only: the current file weighs opening a link positively and publishes no link penalty.",
  },
  {
    signal: "x.hashtag_stuffing",
    points: -10,
    published: [],
    note: "Heuristic only: no published weight mentions hashtags.",
  },
  {
    signal: "x.engagement_bait",
    points: -25,
    published: [
      current("NotInterestedWeight", -61.8),
      current("MuteAuthorWeight", -58.8),
      current("BlockAuthorWeight", -31.2),
      current("ReportWeight", -234.0),
    ],
    note: "Bait and shouting invite these negative actions; spotting them by wording is a heuristic.",
  },
];

export function xPoints(signal: XSignalId): number {
  const row = X_SIGNAL_TABLE.find((candidate) => candidate.signal === signal);
  if (row === undefined) throw new Error(`no X ranking row for ${signal}`);
  return row.points;
}
