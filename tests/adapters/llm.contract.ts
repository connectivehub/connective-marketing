import { describe, expect, it } from "vitest";
import type { LlmAdapter } from "../../src/adapters/llm";
import { expectInvalidInput, expectNonEmptyName, useNoNetwork } from "./support";

export type LlmFactory = () => LlmAdapter;

export function runLlmContract(makeAdapter: LlmFactory): void {
  describe("LlmAdapter contract", () => {
    useNoNetwork();

    it("exposes a non-empty name (T01b: every adapter exposes readonly name)", () => {
      expectNonEmptyName(makeAdapter());
    });

    it.each(["cheap", "judge"] as const)(
      "complete returns the documented shape for the %s tier (T01b: happy path returns the documented shape)",
      async (tier) => {
        const response = await makeAdapter().complete({
          tier,
          system: "You are a careful editor.",
          prompt: "Draft one sentence about a hiring policy.",
          maxTokens: 120,
        });
        expect(typeof response.text).toBe("string");
        expect(response.text.trim().length).toBeGreaterThan(0);
        expect(typeof response.provider).toBe("string");
        expect(response.provider.trim().length).toBeGreaterThan(0);
        expect(typeof response.model).toBe("string");
        expect(response.model.trim().length).toBeGreaterThan(0);
      },
    );

    it("rejects an empty prompt with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter();
      await expectInvalidInput(adapter, () => adapter.complete({ tier: "cheap", prompt: "" }));
    });

    it("rejects a whitespace-only prompt with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter();
      await expectInvalidInput(adapter, () => adapter.complete({ tier: "judge", prompt: "   \n\t " }));
    });
  });
}
