import type { LlmAdapter, LlmRequest, LlmResponse } from "../../llm";
import { FAKE_PROVIDER, FakeBase, invalidInput } from "./common";

// Echoes the prompt, so a caller can see exactly what it sent. No model is called.
// Replies seeded up front are handed out in order first, so a test can pin an answer.
export class FakeLlmAdapter extends FakeBase implements LlmAdapter {
  readonly name = FAKE_PROVIDER;
  private readonly replies: LlmResponse[];

  constructor(replies: LlmResponse[] = []) {
    super();
    this.replies = replies.map((reply) => ({ ...reply }));
  }

  async complete(req: LlmRequest): Promise<LlmResponse> {
    this.enter("complete", req);
    if (req.prompt.trim() === "") throw invalidInput("prompt is empty");
    const seeded = this.replies.shift();
    if (seeded !== undefined) return seeded;
    return {
      text: `fake ${req.tier}: ${req.prompt}`,
      provider: FAKE_PROVIDER,
      model: `fake-${req.tier}`,
    };
  }
}
