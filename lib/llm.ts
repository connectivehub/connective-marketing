// Model-call wrapper named in SPEC.md. The provider comes from LLM_PROVIDER; unset means the
// fake, which calls no model and no network.
import type { LlmRequest, LlmResponse } from "../src/adapters/llm";
import { getAdapters } from "../src/adapters/registry";

export type { LlmRequest, LlmResponse, LlmTier } from "../src/adapters/llm";

export async function complete(request: LlmRequest): Promise<LlmResponse> {
  return getAdapters().llm.complete(request);
}

// For drafting-quality work: a cheap-tier call goes to Sonnet when SONNET_MODEL_NAME names it,
// and otherwise answers as complete() does.
export async function completeDraft(request: LlmRequest): Promise<LlmResponse> {
  return getAdapters().draftingLlm.complete(request);
}
