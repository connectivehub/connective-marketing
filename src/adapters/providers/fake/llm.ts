import type { LlmAdapter, LlmRequest, LlmResponse } from "../../llm";
import { FAKE_PROVIDER, FakeBase, invalidInput } from "./common";

// Echoes the prompt, so a caller can see exactly what it sent. No model is called.
export class FakeLlmAdapter extends FakeBase implements LlmAdapter {
  readonly name = FAKE_PROVIDER;

  async complete(req: LlmRequest): Promise<LlmResponse> {
    this.enter("complete", req);
    if (req.prompt.trim() === "") throw invalidInput("prompt is empty");
    return {
      text: `fake ${req.tier}: ${req.prompt}`,
      provider: FAKE_PROVIDER,
      model: `fake-${req.tier}`,
    };
  }
}
