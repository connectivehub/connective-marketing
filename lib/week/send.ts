// Two gates. `releaseWeek` turns Leon's go into a release, inside the private folder's side.
// `sendRelease` puts that release in Buffer, from the public repo. Each refuses before it acts.

import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { runGuardrails, type GuardrailConfig } from "../guardrails/index.ts";
import { checkWeek, problemsIn, type CheckOptions } from "./check.ts";
import { freeze, inside, readApproval, readBatch, readRelease, readSent, readText, readWeek, sha256, WeekError } from "./files.ts";
import { CHANNELS, DAYS, type Channel, type FrozenPiece, type Release, type ReleasedPost, type Sent } from "./types.ts";

/** Buffer's free plan holds this many scheduled posts on each channel. */
export const MAX_SCHEDULED = 10;

const DAY_MS = 86_400_000;

/** The moment a piece goes out, in UTC. Singapore is always UTC+8. */
export function dueAt(start: string, piece: Pick<FrozenPiece, "day" | "time">): string {
  const monday = Date.parse(`${start}T${piece.time}:00+08:00`);
  return new Date(monday + DAYS.indexOf(piece.day) * DAY_MS).toISOString();
}

/** Copies exactly what Leon approved to `target`, and nothing that says what he didn't. */
export function releaseWeek(folder: string, target: string, options: CheckOptions & { now: Date }): Release {
  if (options.guardrails.clientBlocklist.length === 0) {
    throw new WeekError(["the private word list is empty, so nothing can be released"]);
  }
  const approval = readApproval(folder);
  if (approval === undefined) throw new WeekError(["there is no approval.json, so Leon hasn't said go"]);
  const batch = readBatch(folder);
  if (batch === undefined) throw new WeekError(["there is no batch.json, so nothing was shown to Leon"]);
  if (existsSync(path.join(target, "release.json"))) throw new WeekError(["this week was already released"]);

  const week = readWeek(folder);
  const refusals: string[] = [];
  if (freeze(folder, week).fingerprint !== batch.fingerprint) {
    refusals.push("the posts or videos changed after the batch was frozen, so it has to be shown again");
  }
  if (approval.fingerprint !== batch.fingerprint) refusals.push("Leon approved a different version of this batch");
  if (!approval.said?.trim()) refusals.push("the approval doesn't record what Leon said");
  if (!Array.isArray(approval.dropped) || !Array.isArray(approval.sensitive)) {
    throw new WeekError([...refusals, "the approval needs its dropped and sensitive lists"]);
  }
  const known = new Set(batch.pieces.map(({ id }) => id));
  for (const id of [...approval.dropped, ...approval.sensitive]) {
    if (!known.has(id)) refusals.push(`the approval names "${id}", which isn't in the batch`);
  }
  const start = Date.parse(`${approval.start}T00:00:00Z`);
  if (Number.isNaN(start) || new Date(start).getUTCDay() !== 1) refusals.push("start has to be a Monday, YYYY-MM-DD");
  if (refusals.length > 0) throw new WeekError(refusals);

  const kept = batch.pieces.filter(({ id }) => !approval.dropped.includes(id));
  if (kept.length === 0) refusals.push("he dropped every post, so there is nothing to release");
  for (const piece of kept) {
    if (piece.sensitive && !approval.sensitive.includes(piece.id)) {
      refusals.push(`${piece.id}: it's sensitive, and Leon didn't say yes to it by name`);
    }
    if (Date.parse(dueAt(approval.start, piece)) <= options.now.getTime()) {
      refusals.push(`${piece.id}: its time has already gone by`);
    }
  }
  const pieces = week.pieces.filter(({ id }) => !approval.dropped.includes(id));
  refusals.push(...problemsIn(checkWeek(folder, { ...week, pieces }, options)));
  if (refusals.length > 0) throw new WeekError(refusals);

  mkdirSync(target, { recursive: true });
  const posts = kept.map((piece): ReleasedPost => {
    const text = `${piece.id}.txt`;
    writeFileSync(path.join(target, text), `${readText(folder, week.pieces.find(({ id }) => id === piece.id)!.text)}\n`);
    const post: ReleasedPost = {
      id: piece.id,
      channel: piece.channel,
      due_at: dueAt(approval.start, piece),
      ai_label: piece.ai_label,
      text,
      text_sha256: piece.text_sha256,
    };
    if (piece.file === undefined) return post;
    const video = `${piece.id}.mp4`;
    copyFileSync(inside(folder, piece.file), path.join(target, video));
    return { ...post, video, video_sha256: piece.file_sha256! };
  });
  const release: Release = { week: week.id, rehearsal: approval.rehearsal === true, posts };
  // Written last, so a release that broke halfway is never sent.
  writeFileSync(path.join(target, "release.json"), `${JSON.stringify(release, null, 2)}\n`);
  return release;
}

export interface NewPost {
  channelId: string;
  channel: Channel;
  text: string;
  /** Full path of the video, when there is one. */
  video?: string;
  aiLabel: boolean;
  /** Left out for a draft. */
  dueAt?: string;
}

/** What sending needs from a scheduler. Tests use a stand-in. */
export interface Publisher {
  channels(): Promise<Partial<Record<Channel, string>>>;
  /** The words of every post waiting on a channel. */
  scheduled(channelId: string): Promise<string[]>;
  create(post: NewPost): Promise<string>;
}

export interface SendResult {
  sent: Sent[];
  skipped: string[];
  /** Set when Buffer stopped the run partway. Nothing after it was tried. */
  stopped?: string;
}

function checkRelease(folder: string, release: Release, guardrails: GuardrailConfig, now: Date): string[] {
  const problems: string[] = [];
  if (!Array.isArray(release.posts) || release.posts.length === 0) return ["the release has no posts"];
  if (typeof release.rehearsal !== "boolean") problems.push("the release doesn't say whether it's a rehearsal");
  for (const post of release.posts) {
    if (!CHANNELS.includes(post.channel)) {
      problems.push(`${post.id}: unknown channel "${post.channel}"`);
      continue;
    }
    const text = readText(folder, post.text);
    if (sha256(text) !== post.text_sha256) problems.push(`${post.id}: its words aren't the ones Leon approved`);
    if (post.video !== undefined && sha256(readFileSync(inside(folder, post.video))) !== post.video_sha256) {
      problems.push(`${post.id}: its video isn't the one Leon approved`);
    }
    const due = Date.parse(post.due_at);
    if (Number.isNaN(due)) problems.push(`${post.id}: it has no time`);
    else if (!release.rehearsal && due <= now.getTime()) problems.push(`${post.id}: its time has already gone by`);
    const report = runGuardrails(
      {
        draft: {
          identity: post.channel === "instagram" || post.channel === "tiktok" ? "connective_labs" : "leon",
          platform: post.channel,
          body: text,
          ai_label_required: post.ai_label,
        },
        postDate: post.due_at.slice(0, 10),
      },
      guardrails,
    );
    problems.push(...report.failures.map(({ reason }) => `${post.id}: ${reason}`));
  }
  return problems;
}

/** Puts a release in Buffer. A rehearsal makes drafts, which never post themselves. */
export async function sendRelease(
  folder: string,
  publisher: Publisher,
  options: { guardrails: GuardrailConfig; now: Date },
): Promise<SendResult> {
  const release = readRelease(folder);
  const already = readSent(folder);
  const waiting: Release = { ...release, posts: (release.posts ?? []).filter(({ id }) => !already.some((sent) => sent.id === id)) };
  if (already.length > 0 && waiting.posts.length === 0) return { sent: already, skipped: [] };
  const refusals = checkRelease(folder, waiting, options.guardrails, options.now);
  if (refusals.length > 0) throw new WeekError(refusals);

  const result: SendResult = { sent: [...already], skipped: [] };
  const channels = await publisher.channels();
  const ready: { post: ReleasedPost; send: NewPost }[] = [];
  for (const channel of new Set(waiting.posts.map((post) => post.channel))) {
    const mine = waiting.posts.filter((post) => post.channel === channel);
    const channelId = channels[channel];
    if (channelId === undefined) {
      result.skipped.push(...mine.map(({ id }) => `${id}: ${channel} isn't connected in Buffer`));
      continue;
    }
    const inBuffer = await publisher.scheduled(channelId);
    const fresh = mine.flatMap((post) => {
      const text = readText(folder, post.text);
      if (!release.rehearsal && inBuffer.some((other) => other.trim() === text)) {
        result.skipped.push(`${post.id}: Buffer already has a scheduled post with these words`);
        return [];
      }
      const send: NewPost = {
        channelId,
        channel,
        text,
        aiLabel: post.ai_label,
        ...(post.video === undefined ? {} : { video: inside(folder, post.video) }),
        ...(release.rehearsal ? {} : { dueAt: post.due_at }),
      };
      return [{ post, send }];
    });
    if (!release.rehearsal && inBuffer.length + fresh.length > MAX_SCHEDULED) {
      refusals.push(`${channel} would hold ${inBuffer.length + fresh.length} scheduled posts, over ${MAX_SCHEDULED}`);
    }
    ready.push(...fresh);
  }
  if (refusals.length > 0) throw new WeekError(refusals);

  for (const { post, send } of ready) {
    try {
      const post_id = await publisher.create(send);
      result.sent.push({ id: post.id, channel: post.channel, post_id, due_at: release.rehearsal ? "draft" : post.due_at });
    } catch (error) {
      return { ...result, stopped: `${post.id}: ${(error as Error).message}` };
    }
  }
  return result;
}
