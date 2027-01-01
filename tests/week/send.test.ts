// Leon's go covers exactly what he was shown, and nothing else gets out.

import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createBufferPublisher } from "../../lib/week/buffer.ts";
import { dueAt, releaseWeek, sendRelease } from "../../lib/week/send.ts";
import type { Approval, Week } from "../../lib/week/types.ts";
import { approve, frozen, options, StandIn, words } from "./helpers.ts";

const now = new Date("2027-01-04T12:30:00Z");
const target = (): string => path.join(mkdtempSync(path.join(tmpdir(), "posts-")), "w01");

function refused(folder: string, reason: string, at = now): void {
  const out = target();
  expect(() => releaseWeek(folder, out, { ...options, now: at })).toThrow(reason);
  expect(existsSync(out)).toBe(false);
}

function released(approval: Partial<Approval> = {}, change?: (week: Week) => void): string {
  const { folder, fingerprint } = frozen(change);
  approve(folder, fingerprint, approval);
  const out = target();
  releaseWeek(folder, out, { ...options, now });
  return out;
}

const send = (folder: string, publisher: StandIn, at = now) =>
  sendRelease(folder, publisher, { guardrails: options.guardrails, now: at });

describe("releasing what Leon approved", () => {
  it("copies the approved posts and their Singapore times", () => {
    const out = released();
    const release = JSON.parse(readFileSync(path.join(out, "release.json"), "utf8"));
    expect(release.posts[0]).toMatchObject({ id: "first", channel: "linkedin", due_at: "2027-01-12T00:30:00.000Z" });
    expect(readdirSync(out).sort()).toEqual(["first.mp4", "first.txt", "release.json", "second.txt"]);
  });

  it("leaves no trace of a dropped post, of the notes on a hot one, or of what he said", () => {
    const out = released({ said: "go, drop 1, too boring", dropped: ["first"] }, (week) => {
      week.pieces[1]!.hot = { proof: "private proof", reply: "private reply" };
    });
    const all = readdirSync(out).map((file) => file + readFileSync(path.join(out, file), "utf8")).join("\n");
    expect(all).toContain(words.second);
    for (const secret of ["first", "boring", "private", "hot"]) expect(all).not.toContain(secret);
  });

  it("refuses with no go at all", () => {
    refused(frozen().folder, "Leon hasn't said go");
  });

  it("refuses when a word or a video changed after he saw it", () => {
    for (const [file, content] of [["2-second.txt", "different words"], ["out/a.mp4", "other bytes"]] as const) {
      const { folder, fingerprint } = frozen();
      approve(folder, fingerprint);
      writeFileSync(path.join(folder, file), content);
      refused(folder, "changed after the batch was frozen");
    }
  });

  it("refuses a batch that was frozen again after his go", () => {
    const { folder } = frozen();
    approve(folder, "the fingerprint he saw");
    refused(folder, "a different version");
  });

  it("refuses a sensitive post under a bare go, and takes it when he named it", () => {
    const sensitive = (week: Week) => (week.pieces[1]!.sensitive = true);
    const { folder, fingerprint } = frozen(sensitive);
    approve(folder, fingerprint);
    refused(folder, "Leon didn't say yes to it by name");
    expect(existsSync(released({ said: "go, and yes to 2", sensitive: ["second"] }, sensitive))).toBe(true);
  });

  it("refuses a time that has gone by, a start that isn't a Monday, and an unknown post", () => {
    const { folder, fingerprint } = frozen();
    approve(folder, fingerprint);
    refused(folder, "already gone by", new Date("2027-01-13T00:00:00Z"));
    approve(folder, fingerprint, { start: "2027-01-12" });
    refused(folder, "has to be a Monday");
    approve(folder, fingerprint, { dropped: ["third"] });
    refused(folder, "isn't in the batch");
  });

  it("refuses without the private word list, because names can't be checked", () => {
    const { folder, fingerprint } = frozen();
    approve(folder, fingerprint);
    expect(() => releaseWeek(folder, target(), { ...options, guardrails: { clientBlocklist: [] }, now })).toThrow("word list is empty");
  });

  it("refuses to release the same week twice", () => {
    const { folder, fingerprint } = frozen();
    approve(folder, fingerprint);
    const out = target();
    releaseWeek(folder, out, { ...options, now });
    expect(() => releaseWeek(folder, out, { ...options, now })).toThrow("already released");
  });

  it("counts days from Monday in Singapore time", () => {
    expect(dueAt("2027-01-11", { day: "sun", time: "00:15" })).toBe("2027-01-16T16:15:00.000Z");
  });
});

describe("sending a release to Buffer", () => {
  it("schedules the approved words and video", async () => {
    const publisher = new StandIn();
    const { sent } = await send(released(), publisher);
    expect(sent.map(({ id }) => id)).toEqual(["first", "second"]);
    expect(publisher.created[0]).toMatchObject({ channelId: "L", text: words.first, dueAt: "2027-01-12T00:30:00.000Z" });
    expect(publisher.created[0]!.video).toMatch(/first\.mp4$/);
  });

  it("only makes drafts in a rehearsal", async () => {
    const publisher = new StandIn();
    await send(released({ rehearsal: true }), publisher);
    expect(publisher.created).toHaveLength(2);
    expect(publisher.created.every((post) => post.dueAt === undefined)).toBe(true);
  });

  it("refuses when a word or a video changed after the release", async () => {
    for (const [file, reason] of [["second.txt", "words aren't the ones"], ["first.mp4", "video isn't the one"]] as const) {
      const out = released();
      writeFileSync(path.join(out, file), "something else");
      const publisher = new StandIn();
      await expect(send(out, publisher)).rejects.toThrow(reason);
      expect(publisher.created).toEqual([]);
    }
  });

  it("refuses a time that has gone by", async () => {
    await expect(send(released(), new StandIn(), new Date("2027-01-13T00:00:00Z"))).rejects.toThrow("already gone by");
  });

  it("refuses to go over Buffer's ten", async () => {
    const publisher = new StandIn();
    publisher.waiting.X = Array.from({ length: 10 }, (_, index) => `post ${index}`);
    await expect(send(released(), publisher)).rejects.toThrow("over 10");
    expect(publisher.created).toEqual([]);
  });

  it("skips a channel that isn't connected and still sends the rest", async () => {
    const { sent, skipped } = await send(released(), new StandIn({ x: "X" }));
    expect(sent.map(({ id }) => id)).toEqual(["second"]);
    expect(skipped).toEqual(["first: linkedin isn't connected in Buffer"]);
  });

  it("can run again after a break without sending twice", async () => {
    const out = released();
    const publisher = new StandIn();
    publisher.failOn = "wrong quote";
    const broken = await send(out, publisher);
    expect(broken.stopped).toContain("second");
    writeFileSync(path.join(out, "sent.json"), JSON.stringify(broken.sent));
    publisher.failOn = undefined;
    expect((await send(out, publisher)).sent).toHaveLength(2);
    expect(publisher.created).toHaveLength(2);

    const full = new StandIn();
    full.waiting = { L: [words.first], X: [words.second] };
    await send(released(), full);
    expect(full.created).toEqual([]);
  });
});

describe("the Buffer client", () => {
  function stub(replies: unknown[]) {
    const calls: { url: string; body: any }[] = [];
    const fetcher = (async (url: string, init: RequestInit) => {
      calls.push({ url, body: typeof init.body === "string" ? JSON.parse(init.body) : init.body });
      return new Response(JSON.stringify(replies.shift()), { status: 200 });
    }) as unknown as typeof fetch;
    return { calls, publisher: createBufferPublisher("test-key", fetcher) };
  }
  const org = { data: { account: { organizations: [{ id: "O" }] } } };

  it("marks a post with no time as a draft, and one with a time as scheduled", async () => {
    const ok = { data: { createPost: { post: { id: "P" } } } };
    const { calls, publisher } = stub([ok, ok]);
    await publisher.create({ channelId: "L", channel: "linkedin", text: "hi", aiLabel: false });
    await publisher.create({ channelId: "L", channel: "linkedin", text: "hi", aiLabel: false, dueAt: "2027-01-12T00:30:00.000Z" });
    expect(calls[0]!.body.variables.input).toMatchObject({ saveToDraft: true });
    expect(calls[0]!.body.variables.input).not.toHaveProperty("dueAt");
    expect(calls[1]!.body.variables.input).toMatchObject({ mode: "customScheduled", saveToDraft: false });
  });

  it("uploads the video first and attaches it by id", async () => {
    const { calls, publisher } = stub([org, { id: "V" }, { data: { createPost: { post: { id: "P" } } } }]);
    await publisher.create({ channelId: "L", channel: "linkedin", text: "hi", aiLabel: false, video: path.join(frozen().folder, "out/a.mp4") });
    expect(calls[1]!.url).toContain("uploads.buffer.com");
    expect(calls[2]!.body.variables.input.assets).toEqual([{ video: { id: "V" } }]);
  });

  it("tells Instagram a video is a Reel, and both apps when it's AI", async () => {
    const ok = { data: { createPost: { post: { id: "P" } } } };
    const file = path.join(frozen().folder, "out/a.mp4");
    const { calls, publisher } = stub([org, { id: "V" }, ok, ok]);
    await publisher.create({ channelId: "I", channel: "instagram", text: "hi", aiLabel: false, video: file });
    await publisher.create({ channelId: "T", channel: "tiktok", text: "hi", aiLabel: true });
    expect(calls[2]!.body.variables.input.metadata).toEqual({ instagram: { type: "reel", shouldShareToFeed: true } });
    expect(calls[3]!.body.variables.input.metadata).toEqual({ tiktok: { isAiGenerated: true } });
  });

  it("treats a refusal inside a 200 answer as a failure", async () => {
    const post = { channelId: "L", channel: "linkedin" as const, text: "hi", aiLabel: false };
    await expect(stub([{ data: { createPost: { message: "limit reached" } } }]).publisher.create(post)).rejects.toThrow("limit reached");
    await expect(stub([{ errors: [{ message: "unknown field" }] }]).publisher.create(post)).rejects.toThrow("unknown field");
  });

  it("leaves out a disconnected channel, and stops when two could match", async () => {
    const channel = (id: string, isDisconnected = false) => ({ id, service: "linkedin", isDisconnected, isQueuePaused: false });
    expect(await stub([org, { data: { channels: [channel("A", true), channel("B")] } }]).publisher.channels()).toEqual({ linkedin: "B" });
    await expect(stub([org, { data: { channels: [channel("A"), channel("B")] } }]).publisher.channels()).rejects.toThrow("two linkedin");
  });
});
