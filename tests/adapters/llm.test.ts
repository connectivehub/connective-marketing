import { describe, expect, it } from "vitest";
import { FakeLlmAdapter } from "../../src/adapters/providers/fake/llm";
import { adapterErrorFrom, useNoNetwork } from "./support";
import { runLlmContract } from "./llm.contract";

runLlmContract(() => new FakeLlmAdapter());

describe("fake llm adapter (T01b: fake implementations)", () => {
  useNoNetwork();

  it("echoes the tier and prompt it was given (T01b: deterministic)", async () => {
    const adapter = new FakeLlmAdapter();
    const response = await adapter.complete({ tier: "judge", prompt: "Grade this take." });
    expect(response.text).toBe("fake judge: Grade this take.");
    expect(response.model).toBe("fake-judge");
    expect(response.provider).toBe("fake");
  });

  it("records every call with its request (T01b: records its calls so tests can assert on them)", async () => {
    const adapter = new FakeLlmAdapter();
    const request = { tier: "cheap" as const, prompt: "One line." };
    await adapter.complete(request);
    expect(adapter.calls).toEqual([{ method: "complete", input: request }]);
  });

  it("hands out seeded replies in order, then falls back to the echo (T01b: can be seeded with fixture data)", async () => {
    const adapter = new FakeLlmAdapter([
      { text: "first canned reply", json: { ok: true }, provider: "fake", model: "fake-seeded" },
    ]);
    const seeded = await adapter.complete({ tier: "cheap", prompt: "anything" });
    expect(seeded.text).toBe("first canned reply");
    expect(seeded.json).toEqual({ ok: true });
    expect(seeded.model).toBe("fake-seeded");
    expect((await adapter.complete({ tier: "cheap", prompt: "next" })).text).toBe("fake cheap: next");
  });

  it("fails with the seeded AdapterError and keeps its retryable flag (T01b: can be told to fail with a given AdapterError)", async () => {
    const adapter = new FakeLlmAdapter();
    adapter.failWith = { provider: "fake", code: "transient", message: "overloaded", retryable: true };
    const error = await adapterErrorFrom(() => adapter.complete({ tier: "cheap", prompt: "hi" }));
    expect(error).toEqual({ provider: "fake", code: "transient", message: "overloaded", retryable: true });
  });

  it("is deterministic: two adapters answer the same prompt alike (T01b: deterministic)", async () => {
    const first = await new FakeLlmAdapter().complete({ tier: "cheap", prompt: "same prompt" });
    const second = await new FakeLlmAdapter().complete({ tier: "cheap", prompt: "same prompt" });
    expect(second).toEqual(first);
  });
});
