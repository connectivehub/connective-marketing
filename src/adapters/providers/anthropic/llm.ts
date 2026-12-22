import type { LlmRequest } from "../../llm";
import { callVendor, readJson, vendorError, type Fetch } from "../shared/http";
import {
  count,
  field,
  VendorLlmAdapter,
  type VendorCompletion,
  type VendorLlmOptions,
} from "../shared/llm";

const PROVIDER = "anthropic";
const URL = "https://api.anthropic.com/v1/messages";
const API_VERSION = "2026-10-21";
// The cap covers thinking as well as the reply, so a small default would cut replies short.
const DEFAULT_MAX_TOKENS = 16_000;
// A non-streaming reply that long can take minutes; this is the official SDKs' default.
const DEFAULT_TIMEOUT_MS = 600_000;
// Models whose safety classifiers can decline a request and that accept a server-side
// fallback. Older models reject the parameter.
const TAKES_FALLBACKS = /^claude-(fable-5|opus-5|sonnet-5-[56])/;

export interface AnthropicOptions extends VendorLlmOptions {
  fetch?: Fetch;
  timeoutMs?: number;
}

export class AnthropicLlmAdapter extends VendorLlmAdapter {
  readonly name = PROVIDER;
  protected readonly keyEnv = "ANTHROPIC_API_KEY";
  protected readonly modelEnv = "OPUS_MODEL_NAME";

  constructor(private readonly options: AnthropicOptions = {}) {
    super(options);
  }

  protected async send(req: LlmRequest, apiKey: string, model: string): Promise<VendorCompletion> {
    const fallbacks = TAKES_FALLBACKS.test(model);
    const reply = await callVendor({
      provider: PROVIDER,
      url: URL,
      fetch: this.options.fetch,
      timeoutMs: this.options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
      init: {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": API_VERSION,
          ...(fallbacks ? { "anthropic-beta": "server-side-fallback-2026-07-01" } : {}),
        },
        body: JSON.stringify({
          model,
          max_tokens: req.maxTokens ?? DEFAULT_MAX_TOKENS,
          ...(req.system ? { system: req.system } : {}),
          messages: [{ role: "user", content: req.prompt }],
          ...(req.jsonSchema
            ? { output_config: { format: { type: "json_schema", schema: closed(req.jsonSchema) } } }
            : {}),
          ...(fallbacks ? { fallbacks: "default" } : {}),
        }),
      },
    });

    const json = readJson(PROVIDER, reply);
    const content = field(json, "content");
    if (!Array.isArray(content)) {
      throw vendorError(PROVIDER, "unknown", "anthropic returned a reply without content");
    }
    // Thinking blocks come before the answer and are not part of it.
    const text = content
      .filter((block) => field(block, "type") === "text")
      .map((block) => String(field(block, "text") ?? ""))
      .join("");
    const usage = field(json, "usage");
    const served = field(json, "model");
    return {
      text,
      stop: stopOf(field(json, "stop_reason")),
      // A fallback may have answered, so the reply names the model, not the request.
      model: typeof served === "string" ? served : model,
      inputTokens: count(field(usage, "input_tokens")),
      outputTokens: count(field(usage, "output_tokens")),
    };
  }
}

function stopOf(reason: unknown): VendorCompletion["stop"] {
  if (reason === "refusal") return "declined";
  // Claude 5.6 can answer HTTP 200 with output that never matched the schema.
  if (reason === "schema_enforcement_failed") return "bad_json";
  if (reason === "max_tokens" || reason === "model_context_window_exceeded") return "cut_off";
  return "done";
}

// Structured output is rejected unless every object schema closes itself to extra properties.
function closed(schema: unknown): unknown {
  if (Array.isArray(schema)) return schema.map(closed);
  if (typeof schema !== "object" || schema === null) return schema;
  const out: Record<string, unknown> = { ...(schema as Record<string, unknown>) };
  for (const key of ["properties", "$defs", "definitions"]) {
    const named = out[key];
    if (typeof named === "object" && named !== null) {
      out[key] = Object.fromEntries(Object.entries(named).map(([name, sub]) => [name, closed(sub)]));
    }
  }
  for (const key of ["items", "anyOf", "allOf"]) {
    if (key in out) out[key] = closed(out[key]);
  }
  if (out.type === "object" && !("additionalProperties" in out)) out.additionalProperties = false;
  return out;
}
