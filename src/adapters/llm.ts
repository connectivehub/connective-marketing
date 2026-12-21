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

export interface LlmAdapter {
  readonly name: string;
  complete(req: LlmRequest): Promise<LlmResponse>;
}
