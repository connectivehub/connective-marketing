export type LlmTier = "cheap" | "judge";

export interface LlmRequest {
  tier: LlmTier;
  system?: string;
  prompt: string;
  /**
   * A vendor reply's `json` is checked against this before it is returned. The checker covers
   * type, properties, required, items, enum and additionalProperties; a schema using any other
   * constraint is refused before the call.
   */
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
