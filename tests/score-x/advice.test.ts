// Intent: ticket T40. "Adding a link, stuffing hashtags and asking for likes each move the
// score the way X's weights say", "Give a score, each part of it, and what to change",
// "every estimate is marked as one", and one post scores the same however it is sent.
// And three fixed bugs: the rewrite offered for an insult reads as a correct sentence, a listed
// word said in its ordinary sense is not an insult, and every insult that costs a draft points
// is offered a rewrite, wherever in a thread it sits.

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
    ["Shut up and stop chasing invoices by hand.", "Be quiet and stop chasing invoices by hand."],
    ["SHUT UP AND SEND THE INVOICE.", "BE QUIET AND SEND THE INVOICE."],
  ])("rewrites '%s' as a sentence", (post, rewrite) => {
    const fix = scoreDraft(post).fixes.find((candidate) => candidate.suggestion === INSULT_FIX)!;

    expect(fix.after.posts).toEqual([rewrite]);
    expect(scoreDraft(fix.after).features.insults).toBe(0);
  });

  // Built from their opening words, as below, so no abusive sentence stands whole in this file.
  it.each<[string, string, string]>([
    ["I", "hate you", "I blame you."],
    ["We really", "hate you", "We really blame you."],
    ["Go", "kill yourself", "Go tire yourself."],
    ["Please", "kill urself", "Please tire urself."],
    ["I'll", "kill you", "I'll stop you."],
  ])("rewrites what '%s' opens", (lead, rest, rewrite) => {
    const fix = scoreDraft(`${lead} ${rest}.`).fixes.find((candidate) => candidate.suggestion === INSULT_FIX)!;

    expect(fix.after.posts).toEqual([rewrite]);
    expect(scoreDraft(fix.after).features.insults).toBe(0);
  });

  it.each([
    "You idiot.",
    "You moron.",
    "What a clown.",
    "Do not be a loser.",
    "Only losers skip it.",
    "Stupid advice.",
    "You scum.",
    "That is pathetic.",
    "You're trash.",
    "What a load of garbage.",
    "Shut up.",
    ["I", "hate you."].join(" "),
    ["Go", "kill yourself."].join(" "),
    ["I'll", "kill you."].join(" "),
  ])("is offered for '%s' in any post of a thread", (insult) => {
    const thread = [POST, "Here is the fix.", "Send it the same day."];
    for (let at = 0; at < thread.length; at += 1) {
      const posts = thread.map((post, index) => (index === at ? `${post} ${insult}` : post));
      const fix = scoreDraft({ posts }).fixes[0]!;

      expect(fix.suggestion).toBe(INSULT_FIX);
      expect(fix.after.posts.filter((_, index) => index !== at)).toEqual(thread.filter((_, index) => index !== at));
      expect(scoreDraft(fix.after).features.insults).toBe(0);
    }
  });

  it("takes out every insult in the thread at once", () => {
    const posts = ["Stupid advice: chase every invoice yourself.", "Only losers do that. Shut up and automate it, idiot."];
    const fix = scoreDraft({ posts }).fixes[0]!;

    expect(fix.after.posts).toEqual([
      "Wrong advice: chase every invoice yourself.",
      "Only beginners do that. Be quiet and automate it, beginner.",
    ]);
    expect(scoreDraft(fix.after).features.insults).toBe(0);
  });

  // Each reads as an insult only when two posts are run together, or when a link is cut out
  // rather than blanked, so no rewrite of a post as written could remove it.
  it.each([
    [["Most invoicing advice is", "trash, and it shows."]],
    [[`This advice is https://example.com/${"a".repeat(90)} trash, honestly.`]],
  ])("is never counted without being offered: %j", (posts) => {
    const result = scoreDraft({ posts });
    const offered = result.fixes.some((fix) => fix.suggestion === INSULT_FIX);

    expect(offered).toBe(result.features.insults === 1);
  });
});

describe("a listed word said in its ordinary sense", () => {
  // Each pair differs only in the words that carry the listed one, word for word, so
  // every part of the score has to come out the same.
  it.each([
    ["Trash the spreadsheet and invoice from the job sheet.", "Bin the spreadsheet and invoice from the job sheet."],
    ["Trash old quotes every Friday.", "Bin old quotes every Friday."],
    ["What do you trash after a job?", "What do you shred after a job?"],
    ["The paper job sheet goes in the trash.", "The paper job sheet goes in the bin."],
    ["Tuesday is trash day for the shop.", "Tuesday is bin day for the shop."],
    ["We run a garbage collection company.", "We run a waste collection company."],
    ["Garbage in, garbage out: check the job sheet first.", "Errors in, errors out: check the job sheet first."],
    ["Trash posts that bring no calls.", "Bin posts that bring no calls."],
    ["Late payments kill small shops.", "Late payments sink small shops."],
    ["Don't kill yourself chasing invoices.", "Don't tire yourself chasing invoices."],
    ["Slow follow-up will kill you.", "Slow follow-up will sink you."],
    ["Keep it simple, stupid.", "Keep it simple, always."],
    ["It's the follow-up, stupid.", "It's the follow-up, always."],
    ["A stupid simple invoice habit.", "A very simple invoice habit."],
    ["There are no stupid questions about tax.", "There are no silly questions about tax."],
    ["An idiot-proof invoice template saves 2 hours.", "A fool-proof invoice template saves 2 hours."],
    ["Clear the soap scum before the inspection.", "Clear the lime scale before the inspection."],
    ["Late payers made us shut up shop.", "Late payers made us close up shop."],
    ["Shut up and take my money.", "Wake up and take my money."],
    ["Every price change has winners and losers.", "Every price change has upsides and downsides."],
    ["Your customers will hate you for late invoices.", "Your customers will blame you for late invoices."],
  ])("'%s' keeps its score", (post, plain) => {
    const result = scoreDraft(post);

    expect(result.actions).toEqual(scoreDraft(plain).actions);
    expect(result.fixes.map((fix) => fix.suggestion)).not.toContain(INSULT_FIX);
  });

  it.each([
    "You're trash.",
    "That pitch is total trash, honestly.",
    "What a load of garbage.",
    "This app? Garbage.",
    "Another trash take on cold calling.",
    "Trash advice: chase every invoice yourself.",
    "This is completely trash.",
    "Your landing page looks like garbage.",
    "Trash take on cold calling.",
  ])("still counts '%s'", (post) => {
    expect(scoreDraft(post).features.insults).toBe(1);
  });

  // Orders, threats and hate are built from their opening words, so this public file holds
  // no abusive sentence that could be quoted on its own.
  it.each(["Go", "Please", "Honestly,"])("still counts an order opening '%s'", (lead) => {
    expect(scoreDraft(`${lead} kill yourself.`).features.insults).toBe(1);
  });

  it.each(["I'll", "I will literally"])("still counts a threat opening '%s'", (lead) => {
    expect(scoreDraft(`${lead} kill you.`).features.insults).toBe(1);
  });

  it.each(["I", "I really"])("still counts hate when the writer says it, as '%s'", (speaker) => {
    expect(scoreDraft(`${speaker} hate you.`).features.insults).toBe(1);
  });

  it.each([
    ["You idiot, trash the old spreadsheet.", "You beginner, trash the old spreadsheet."],
    ["Only an idiot skips the idiot-proof template.", "Only a beginner skips the idiot-proof template."],
    ["Stupid advice. Keep it simple, stupid.", "Wrong advice. Keep it simple, stupid."],
    ["You idiot, read https://example.com/stupid-mistakes", "You beginner, read https://example.com/stupid-mistakes"],
  ])("is left alone when '%s' is rewritten for a real insult", (post, rewrite) => {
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
