// Intent: ticket T40. "Adding a link, stuffing hashtags and asking for likes each move the
// score the way X's weights say", "Give a score, each part of it, and what to change",
// "every estimate is marked as one", and one post scores the same however it is sent.
// And a fixed bug: the rewrite offered for an insult reads as a correct sentence.

import { describe, expect, it } from "vitest";
import { scoreDraft, type ScoreResult } from "../../lib/score-x/score.ts";
import { callTool } from "../../mcp/score-x/tools.ts";

const POST = "Most small shops lose 3 hours a week to invoicing.";
const COMPLAINTS = ["not_interested", "mute_author", "block_author", "report"];
const LIKE_FIX = "Stop asking for likes: X weighs a like lightly and a complaint far more heavily.";
const INSULT_FIX = "Drop the insult: it costs report and mute weight.";

const part = (result: ScoreResult, key: string) => result.actions.find((action) => action.key === key)!.contribution;

describe("adding a link", () => {
  // X weighs opening a link above zero and publishes no penalty for carrying one.
  it.each<[string, string[], string[]]>([
    ["the only post", [POST], [`${POST} https://example.com/a`]],
    ["a later post of a thread", [POST, "Here is the fix."], [POST, "Here is the fix. https://example.com/a"]],
  ])("in %s raises the score and costs nothing in complaints", (_, without, linked) => {
    const before = scoreDraft({ posts: without });
    const after = scoreDraft({ posts: linked });

    expect(after.weightedSum).toBeGreaterThan(before.weightedSum);
    expect(part(after, "open_link")).toBeGreaterThan(part(before, "open_link"));
    for (const key of COMPLAINTS) expect(part(after, key)).toBe(part(before, key));
  });

  it("does not read the words in the address as words in the post", () => {
    const plain = scoreDraft(`${POST}\nhttps://example.com/a`);
    const wordy = scoreDraft(`${POST}\nhttps://example.com/how-to-checklist-2026?why=1`);

    expect(wordy.actions).toEqual(plain.actions);
    expect(wordy.score).toBe(plain.score);
  });
});

describe("stuffing hashtags", () => {
  const stuffed = `${POST} #sme #finance #ops #tools #growth #deals`;

  it("raises every complaint and lowers the score", () => {
    const before = scoreDraft(POST);
    const after = scoreDraft(stuffed);

    expect(after.score).toBeLessThan(before.score);
    for (const key of COMPLAINTS) expect(part(after, key)).toBeLessThan(part(before, key));
  });

  it("is answered by keeping one hashtag", () => {
    const fix = scoreDraft(stuffed).fixes[0]!;

    expect(fix.suggestion).toBe("Cut the post down to one hashtag.");
    expect(fix.after.posts).toEqual([`${POST} #sme`]);
  });
});

describe("asking for likes", () => {
  it.each([
    "Like this post if you agree.",
    "Like and repost if this helped.",
    "Please like and share.",
    "Smash the like button!",
    "Drop a like.",
    "Give it a like if you run a shop.",
    "If this helped, like it.",
  ])("'%s' buys a few likes, costs more in complaints and is told to stop", (ask) => {
    const before = scoreDraft(POST);
    const after = scoreDraft(`${POST}\n\n${ask}`);

    expect(part(after, "favorite")).toBeGreaterThan(part(before, "favorite"));
    for (const key of COMPLAINTS) expect(part(after, key)).toBeLessThan(part(before, key));
    expect(after.weightedSum).toBeLessThan(before.weightedSum);
    expect(after.fixes[0]).toMatchObject({ suggestion: LIKE_FIX, after: { posts: [POST] } });
  });

  it.each([
    "I like this post.",
    "Like this:\n1. Invoice on the day the work lands",
    "Like it or not, invoices matter.",
    "We hit like 40 orders that day.",
    "Leave it like this for a week.",
    "Customers like if the queue is short.",
  ])("is not what '%s' does", (text) => {
    expect(scoreDraft(text).features.asksForLike).toBe(0);
  });

  it("is not read as inviting a reply", () => {
    expect(scoreDraft(`${POST}\n\nDrop a like.`).features.asksForReply).toBe(0);
  });
});

describe("what to change", () => {
  it("names each change for what it does, even on a post with an insult", () => {
    const post = "You are an idiot if you chase invoices by hand.";
    const fixes = scoreDraft(post).fixes;

    expect(fixes.map((fix) => [fix.suggestion, fix.after.posts[0], fix.after.hasMedia ?? false])).toEqual([
      [INSULT_FIX, "You are a beginner if you chase invoices by hand.", false],
      ["End with a question that invites a reply.", `${post}\n\nWhat would you add?`, false],
      ["Add an image or video; the text cannot stand in for one.", post, true],
    ]);
  });
});

describe("dropping an insult", () => {
  it.each([
    ["Some clown told me to chase invoices by hand.", "Some beginner told me to chase invoices by hand."],
    ["Only losers chase invoices by hand.", "Only beginners chase invoices by hand."],
    ["Stupid advice: chase every invoice yourself.", "Wrong advice: chase every invoice yourself."],
    ["Chasing invoices by hand is a pathetic use of a Friday.", "Chasing invoices by hand is a weak use of a Friday."],
    ["Most invoicing advice is garbage.", "Most invoicing advice is noise."],
    ['An "idiot" chases invoices by hand.', 'A "beginner" chases invoices by hand.'],
    ["YOU ARE AN IDIOT IF YOU CHASE INVOICES BY HAND.", "YOU ARE A BEGINNER IF YOU CHASE INVOICES BY HAND."],
  ])("rewrites '%s' as a sentence", (post, rewrite) => {
    const fix = scoreDraft(post).fixes.find((candidate) => candidate.suggestion === INSULT_FIX)!;

    expect(fix.after.posts).toEqual([rewrite]);
  });
});

describe("what is guessed", () => {
  it("marks the chances as our estimate beside X's weights", () => {
    const payload = callTool("score_weights", {}).payload as { chances: { estimate: boolean; note: string } };

    expect(payload.chances.estimate).toBe(true);
    expect(payload.chances.note).toContain("not figures from X");
  });
});

describe("the same post", () => {
  const lines = ["Most small shops lose 3 hours a week to invoicing.", "", "What would you add?"];

  it.each<[string, unknown]>([
    ["as bare text", lines.join("\r\n")],
    ["as { text }", { text: lines.join("\r\n") }],
  ])("scores the same with Windows line endings, %s", (_, windows) => {
    expect(scoreDraft(windows)).toEqual(scoreDraft({ posts: [lines.join("\n")] }));
  });
});
