// T18/T19: a draft that repeats a past post. The verdict and its threshold come from
// lib/history; this module adds the warning band just under that threshold.

import { textSimilarity } from "../../history/normalise.ts";
import { checkForRepeat, REPEAT_TEXT_SIMILARITY_THRESHOLD } from "../../history/repeat-check.ts";
import type { HistoryPost } from "../../schemas/types.ts";
import type { Evaluation, SignalContext, Violation } from "./shared.ts";

function toHistory(context: SignalContext): HistoryPost[] {
  const { input } = context;
  return (input.history ?? []).map((post, index) => ({
    id: post.id ?? `history[${index}]`,
    identity: input.identity,
    platform: input.platform,
    posted_at: post.posted_at ?? "1970-01-01T00:00:00.000Z",
    url: post.url ?? "",
    text: post.text,
    summary: post.summary ?? "",
    topic: post.topic ?? "",
    source: "published",
  }));
}

const nameOf = (post: HistoryPost): string => post.url || post.id;

export function repeatSignals(context: SignalContext): { violations: Violation[]; evaluations: Evaluation[] } {
  const reading = (value: number, reason: string, fix?: string): Evaluation => ({
    id: "repeat.history",
    group: "repeat",
    value,
    reason,
    ...(fix ? { fix } : {}),
  });
  const history = toHistory(context);
  if (history.length === 0) {
    return { violations: [], evaluations: [reading(0, "No history was given, so repeats were not checked.")] };
  }

  const verdict = checkForRepeat({ text: context.text, topic: context.input.topic ?? "" }, history);
  if (!verdict.pass) {
    const match = history.find((post) => post.id === verdict.post_id)!;
    const reason = `Repeats a past post: ${nameOf(match)}`;
    const instruction = `Change the angle: this says what ${nameOf(match)} already said.`;
    const violations: Violation[] =
      context.rubric.repeat.mode === "hard_fail" ? [{ check: "repeat", reason, instruction }] : [];
    return { violations, evaluations: [reading(1, reason, instruction)] };
  }

  let closest = history[0]!;
  let similarity = 0;
  for (const post of history) {
    const score = Math.max(textSimilarity(context.text, post.text), textSimilarity(context.text, post.summary));
    if (score > similarity) [closest, similarity] = [post, score];
  }
  const { nearThreshold } = context.rubric.repeat;
  if (similarity < nearThreshold) {
    return { violations: [], evaluations: [reading(0, "Not close to any past post given.")] };
  }
  const span = REPEAT_TEXT_SIMILARITY_THRESHOLD - nearThreshold;
  return {
    violations: [],
    evaluations: [
      reading(
        0.5 + (0.5 * (similarity - nearThreshold)) / span,
        `Word overlap of ${Math.round(similarity * 100)}% with ${nameOf(closest)}.`,
        `Too close to ${nameOf(closest)}; change the angle.`,
      ),
    ],
  };
}
