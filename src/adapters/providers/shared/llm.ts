import type { LlmAdapter, LlmRequest, LlmResponse } from "../../llm";
import { vendorError } from "./http";

export interface LlmUsage {
  /** Vendor replies received, retries included. */
  calls: number;
  inputTokens: number;
  outputTokens: number;
}

export interface MeteredLlmAdapter extends LlmAdapter {
  /** Running total for this adapter instance. A rejected reply still cost tokens, so it counts. */
  readonly usage: Readonly<LlmUsage>;
}

export interface VendorCompletion {
  text: string;
  /** "bad_json" is a vendor refusing to return the JSON it was asked for. */
  stop: "done" | "cut_off" | "declined" | "bad_json";
  model: string;
  inputTokens: number;
  outputTokens: number;
}

export interface VendorLlmOptions {
  apiKey?: string;
  model?: string;
}

export abstract class VendorLlmAdapter implements MeteredLlmAdapter {
  abstract readonly name: string;
  protected abstract readonly keyEnv: string;
  protected abstract readonly modelEnv: string;
  readonly usage: LlmUsage = { calls: 0, inputTokens: 0, outputTokens: 0 };

  constructor(private readonly credentials: VendorLlmOptions) {}

  protected abstract send(req: LlmRequest, apiKey: string, model: string): Promise<VendorCompletion>;

  async complete(req: LlmRequest): Promise<LlmResponse> {
    if (req.prompt.trim() === "") throw vendorError(this.name, "invalid_input", "prompt is empty");
    const apiKey = this.credentials.apiKey?.trim();
    if (!apiKey) throw vendorError(this.name, "auth", `${this.keyEnv} is not set`);
    const model = this.credentials.model?.trim();
    if (!model) throw vendorError(this.name, "invalid_input", `${this.modelEnv} is not set`);

    const attempts = req.jsonSchema ? 2 : 1;
    let inputTokens = 0;
    let outputTokens = 0;
    for (let attempt = 0; attempt < attempts; attempt += 1) {
      const reply = await this.send(req, apiKey, model);
      this.usage.calls += 1;
      this.usage.inputTokens += reply.inputTokens;
      this.usage.outputTokens += reply.outputTokens;
      inputTokens += reply.inputTokens;
      outputTokens += reply.outputTokens;

      if (reply.stop === "declined") {
        throw vendorError(this.name, "invalid_input", `${this.name} declined the request`);
      }
      const response: LlmResponse = {
        text: reply.text,
        provider: this.name,
        model: reply.model,
        inputTokens,
        outputTokens,
      };
      if (req.jsonSchema) {
        const json = reply.stop === "bad_json" ? undefined : parseJson(reply.text);
        if (json !== undefined) return { ...response, json };
        continue;
      }
      if (reply.stop === "cut_off") {
        throw vendorError(this.name, "unknown", `${this.name} reply was cut off at its token limit`);
      }
      if (reply.text.trim() === "") {
        throw vendorError(this.name, "unknown", `${this.name} returned no text`);
      }
      return response;
    }
    throw vendorError(this.name, "unknown", `${this.name} returned invalid JSON twice`);
  }
}

// JSON.parse never yields undefined, so undefined can stand for "did not parse".
function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export function field(value: unknown, key: string): unknown {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)[key]
    : undefined;
}

export function count(value: unknown): number {
  return typeof value === "number" ? value : 0;
}
