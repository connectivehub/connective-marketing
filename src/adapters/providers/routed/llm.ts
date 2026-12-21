import type { LlmRequest, LlmResponse, LlmTier } from "../../llm";
import { vendorError } from "../shared/http";
import type { LlmUsage, MeteredLlmAdapter } from "../shared/llm";

const PROVIDER = "routed";

// Holds one adapter per tier, so cheap work and judging go to different vendors behind the
// one LlmAdapter the registry hands out. Each reply names the vendor that answered.
export class RoutedLlmAdapter implements MeteredLlmAdapter {
  readonly name = PROVIDER;

  constructor(private readonly tiers: Record<LlmTier, MeteredLlmAdapter>) {}

  get usage(): LlmUsage {
    const all = Object.values(this.tiers).map((adapter) => adapter.usage);
    return {
      calls: all.reduce((sum, usage) => sum + usage.calls, 0),
      inputTokens: all.reduce((sum, usage) => sum + usage.inputTokens, 0),
      outputTokens: all.reduce((sum, usage) => sum + usage.outputTokens, 0),
    };
  }

  async complete(req: LlmRequest): Promise<LlmResponse> {
    if (req.prompt.trim() === "") throw vendorError(PROVIDER, "invalid_input", "prompt is empty");
    return this.tiers[req.tier].complete(req);
  }
}
