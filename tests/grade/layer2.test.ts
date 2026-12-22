// Intent: the W3A-2 brief, the Layer 2 taste gate. It is opt-in, runs only on a draft that
// passes Layer 1 above the rubric's threshold, and never clears a hard fail. Anthropic is
// stubbed; nothing here reaches a vendor.

import { afterEach, describe, expect, it, vi } from "vitest";
import { addTasteVerdict } from "../../lib/grade/layer2.ts";
import { DEFAULT_RUBRIC } from "../../lib/grade/rubrics/index.ts";
import { callTool, contextFromEnv } from "../../mcp/grade-content/tools.ts";
import type { GradeResult } from "../../lib/grade/types.ts";
import { GOOD_LINKEDIN, grade } from "./support.ts";

const DRAFT = { text: GOOD_LINKEDIN, platform: "linkedin", identity: "leon", layer2: true };
const KEY = "anthropic-test-key";
const MODEL = "claude-opus-5-6";

async function graded(args: object): Promise<GradeResult> {
  const outcome = await callTool("grade_content", args, contextFromEnv({}));
  return outcome.payload as unknown as GradeResult;
}

function useAnthropic(answer: () => Response) {
  vi.stubEnv("LLM_PROVIDER", "anthropic");
  vi.stubEnv("ANTHROPIC_API_KEY", KEY);
  vi.stubEnv("OPUS_MODEL_NAME", MODEL);
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => answer());
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

const verdict = (value: unknown): Response =>
  Response.json({
    model: MODEL,
    content: [{ type: "text", text: JSON.stringify(value) }],
    stop_reason: "end_turn",
    usage: { input_tokens: 40, output_tokens: 20 },
  });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("Layer 2", () => {
  it("is left out unless asked for", async () => {
    const fetch = useAnthropic(() => verdict({ score: 90, notes: "Good.", fixes: [] }));
    const result = await graded({ ...DRAFT, layer2: false });

    expect(result.layer2).toBeUndefined();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("is skipped on the fake provider, which judges nothing", async () => {
    vi.stubEnv("LLM_PROVIDER", "");
    const result = await graded(DRAFT);

    expect(result.layer2).toEqual({
      status: "skipped",
      provider: "fake",
      model: "fake-judge",
      notes: "LLM_PROVIDER is unset, so no model judged this draft.",
    });
  });

  // Only fetch is stubbed: a schema the real adapter refuses ends as "unavailable" here.
  it("sends a passing draft to the judge model and reports its verdict", async () => {
    const fetch = useAnthropic(() => verdict({ score: 55, notes: "The story lands.", fixes: ["Name the trade."] }));
    const result = await graded(DRAFT);

    expect(result.layer2).toEqual({
      status: "graded",
      provider: "anthropic",
      model: MODEL,
      score: 55,
      notes: "The story lands.",
      fixes: [{ signal: "layer2.taste", instruction: "Name the trade.", priority: 2 }],
    });
    const body = JSON.parse(String(fetch.mock.calls[0]![1].body));
    expect(body.messages[0].content).toContain(GOOD_LINKEDIN);
    expect(body.output_config.format.schema.required).toEqual(["score", "notes", "fixes"]);
  });

  it("never scores above Layer 1", async () => {
    useAnthropic(() => verdict({ score: 100, notes: "Flawless.", fixes: [] }));
    const result = await graded(DRAFT);

    expect(result.layer2!.score).toBe(result.layer1.score);
    expect(result.layer1.score).toBeLessThan(100);
  });

  it("does not call the model on a hard-failed draft, even at a threshold of 0", async () => {
    const fetch = useAnthropic(() => verdict({ score: 100, notes: "Ship it.", fixes: [] }));
    const text = `${GOOD_LINKEDIN} —`;
    const everyDraft = { ...DEFAULT_RUBRIC, layer2: { minScore: 0 } };
    const result = await addTasteVerdict({ text, platform: "linkedin", identity: "leon" }, grade(text), everyDraft);

    expect(fetch).not.toHaveBeenCalled();
    expect(result.layer1).toMatchObject({ passed: false, score: 0 });
    expect(result.layer2).toMatchObject({ status: "skipped", provider: "none" });
  });

  it("does not call the model under the rubric's threshold", async () => {
    const fetch = useAnthropic(() => verdict({ score: 90, notes: "Good.", fixes: [] }));
    const result = await graded({ ...DRAFT, text: "We opened a second shop." });

    expect(fetch).not.toHaveBeenCalled();
    expect(result.layer2!.notes).toContain("under the rubric's 60");
  });

  it.each([
    ["a score out of range", { score: 140, notes: "Good.", fixes: [] }],
    ["a missing field", { score: 70 }],
    ["fixes that are not strings", { score: 70, notes: "Good.", fixes: [{ edit: "x" }] }],
  ])("does not trust a verdict with %s", async (_, reply) => {
    useAnthropic(() => verdict(reply));
    const result = await graded(DRAFT);

    expect(result.layer2).toMatchObject({ status: "unavailable", provider: "anthropic" });
    expect(result.layer2!.score).toBeUndefined();
  });

  it("keeps the Layer 1 result when the vendor refuses, without repeating the key", async () => {
    useAnthropic(() => new Response("bad key " + KEY, { status: 401 }));
    const result = await graded(DRAFT);

    expect(result.layer1.passed).toBe(true);
    expect(result.layer2).toEqual({
      status: "unavailable",
      provider: "anthropic",
      notes: "auth: anthropic request failed with HTTP 401",
    });
    expect(JSON.stringify(result)).not.toContain(KEY);
  });
});
