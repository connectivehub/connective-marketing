// Intent: the Wave 2 brief, W2-D: lib/llm.ts hands each call to the registry's adapter.
// And the Wave 3A brief, W3A-1: drafting can be sent to the model SONNET_MODEL_NAME names.
import { afterEach, describe, expect, it, vi } from "vitest";
import { complete, completeDraft } from "../lib/llm";

describe("lib/llm complete", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("answers from the fake, with no network call, when LLM_PROVIDER is unset", async () => {
    vi.stubEnv("LLM_PROVIDER", "");
    vi.stubGlobal("fetch", () => {
      throw new Error("fetch must not be called for the fake");
    });

    await expect(complete({ tier: "cheap", prompt: "hello" })).resolves.toEqual({
      text: "fake cheap: hello",
      provider: "fake",
      model: "fake-cheap",
    });
  });

  it("sends a draft to the model SONNET_MODEL_NAME names", async () => {
    vi.stubEnv("LLM_PROVIDER", "routed");
    vi.stubEnv("ANTHROPIC_API_KEY", "anthropic-test-key");
    vi.stubEnv("SONNET_MODEL_NAME", "claude-sonnet-5-6");
    let asked: unknown;
    vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
      asked = JSON.parse(String(init.body)).model;
      return Response.json({
        content: [{ type: "text", text: "A draft." }],
        stop_reason: "end_turn",
        usage: { input_tokens: 5, output_tokens: 2 },
      });
    });

    await expect(completeDraft({ tier: "cheap", prompt: "Draft it." })).resolves.toMatchObject({
      text: "A draft.",
      provider: "anthropic",
    });
    expect(asked).toBe("claude-sonnet-5-6");
  });

  it("calls the provider LLM_PROVIDER names", async () => {
    vi.stubEnv("LLM_PROVIDER", "groq");
    vi.stubEnv("CHEAP_MODEL_API_KEY", "groq-test-key");
    vi.stubEnv("CHEAP_MODEL_NAME", "llama-3.3-70b-versatile");
    vi.stubGlobal("fetch", async () =>
      Response.json({
        model: "llama-3.3-70b-versatile",
        choices: [{ message: { content: "Hi." }, finish_reason: "stop" }],
        usage: { prompt_tokens: 5, completion_tokens: 2 },
      }),
    );

    await expect(complete({ tier: "cheap", prompt: "hello" })).resolves.toEqual({
      text: "Hi.",
      provider: "groq",
      model: "llama-3.3-70b-versatile",
      inputTokens: 5,
      outputTokens: 2,
    });
  });
});
