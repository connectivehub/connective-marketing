import type { LlmRequest } from "../../llm";
import { callVendor, readJson, vendorError, type Fetch } from "../shared/http";
import {
  count,
  field,
  VendorLlmAdapter,
  type VendorCompletion,
  type VendorLlmOptions,
} from "../shared/llm";

const PROVIDER = "groq";
const URL = "https://api.groq.com/openai/v1/chat/completions";

export interface GroqOptions extends VendorLlmOptions {
  fetch?: Fetch;
  timeoutMs?: number;
}

export class GroqLlmAdapter extends VendorLlmAdapter {
  readonly name = PROVIDER;
  protected readonly keyEnv = "CHEAP_MODEL_API_KEY";
  protected readonly modelEnv = "CHEAP_MODEL_NAME";

  constructor(private readonly options: GroqOptions = {}) {
    super(options);
  }

  protected async send(req: LlmRequest, apiKey: string, model: string): Promise<VendorCompletion> {
    // JSON mode works on every chat model, where schema mode is limited to a few. It takes no
    // schema, so the schema goes in the system message, and the word JSON has to appear.
    const system = req.jsonSchema
      ? [req.system, `Reply with JSON only, matching this JSON schema:\n${JSON.stringify(req.jsonSchema)}`]
          .filter(Boolean)
          .join("\n\n")
      : req.system;
    const reply = await callVendor({
      provider: PROVIDER,
      url: URL,
      fetch: this.options.fetch,
      timeoutMs: this.options.timeoutMs,
      // JSON mode answers 400 when the model fails to produce JSON.
      allowStatus: req.jsonSchema ? 400 : undefined,
      init: {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model,
          messages: [
            ...(system ? [{ role: "system", content: system }] : []),
            { role: "user", content: req.prompt },
          ],
          ...(req.maxTokens ? { max_completion_tokens: req.maxTokens } : {}),
          ...(req.jsonSchema ? { response_format: { type: "json_object" } } : {}),
        }),
      },
    });

    const json = readJson(PROVIDER, reply);
    if (reply.status === 400) {
      if (field(field(json, "error"), "code") !== "json_validate_failed") {
        throw vendorError(PROVIDER, "invalid_input", "groq request failed with HTTP 400");
      }
      return { text: "", stop: "bad_json", model, inputTokens: 0, outputTokens: 0 };
    }

    const choices = field(json, "choices");
    const choice = Array.isArray(choices) ? choices[0] : undefined;
    const content = field(field(choice, "message"), "content");
    const usage = field(json, "usage");
    const served = field(json, "model");
    return {
      text: typeof content === "string" ? content : "",
      stop: field(choice, "finish_reason") === "length" ? "cut_off" : "done",
      model: typeof served === "string" ? served : model,
      inputTokens: count(field(usage, "prompt_tokens")),
      outputTokens: count(field(usage, "completion_tokens")),
    };
  }
}
