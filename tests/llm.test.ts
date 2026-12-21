import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { complete } from "../lib/llm";

describe("lib/llm complete (T01: wrapper present, no vendor call yet)", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", () => {
      throw new Error("fetch must not be called from lib/llm in T01");
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("refuses to call a model until a provider is wired, and makes no network call", async () => {
    await expect(complete({ tier: "cheap", prompt: "hello" })).rejects.toThrow(
      'No LLM provider is wired yet (tier "cheap")',
    );
  });
});
