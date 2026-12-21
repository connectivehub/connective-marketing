// Model-call wrapper named in SPEC.md. T01b replaces this with the LlmAdapter
// and provider registry. Until then this file calls no model and no network.

export type LlmTier = "cheap" | "judge";

export interface LlmRequest {
  tier: LlmTier;
  system?: string;
  prompt: string;
  jsonSchema?: object;
  maxTokens?: number;
}

export interface LlmResponse {
  text: string;
  json?: unknown;
  provider: string;
  model: string;
  inputTokens?: number;
  outputTokens?: number;
}

export async function complete(request: LlmRequest): Promise<LlmResponse> {
  throw new Error(
    `No LLM provider is wired yet (tier "${request.tier}"). Provider selection arrives with T01b.`,
  );
}
