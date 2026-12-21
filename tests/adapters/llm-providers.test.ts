// Intent: the Wave 2 brief, W2-D. Cheap calls go to Groq and judge calls to Anthropic, JSON is
// parsed with one retry, token use is counted, failures are typed, and a key is never logged.
// Every request is answered by a stub; nothing here reaches a vendor.
import { afterEach, describe, expect, it, vi } from "vitest";
import { AnthropicLlmAdapter } from "../../src/adapters/providers/anthropic/llm";
import { GroqLlmAdapter } from "../../src/adapters/providers/groq/llm";
import { RoutedLlmAdapter } from "../../src/adapters/providers/routed/llm";
import { getAdapters } from "../../src/adapters/registry";
import { runLlmContract } from "./llm.contract";
import { adapterErrorFrom, expectFailure, stallingFetch } from "./support";

const ANTHROPIC_KEY = "anthropic-test-key";
const GROQ_KEY = "groq-test-key";
const OPUS = "claude-opus-5-5";
const CHEAP = "llama-3.3-70b-versatile";
const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

const SCHEMA = {
  type: "object",
  properties: { pass: { type: "boolean" }, reasons: { type: "array", items: { type: "string" } } },
  required: ["pass", "reasons"],
};

interface Sent {
  url: string;
  headers: Record<string, string>;
  body: Record<string, any>;
}

function stub(answer: (sent: Sent, call: number) => Response) {
  const sent: Sent[] = [];
  const fetch = (async (url: string, init: RequestInit) => {
    const request = {
      url: String(url),
      headers: init.headers as Record<string, string>,
      body: JSON.parse(String(init.body)),
    };
    sent.push(request);
    return answer(request, sent.length);
  }) as unknown as typeof globalThis.fetch;
  return { fetch, sent };
}

function claude(text: string, over: Record<string, unknown> = {}): Response {
  return Response.json({
    type: "message",
    role: "assistant",
    model: OPUS,
    content: [
      { type: "thinking", thinking: "", signature: "sig" },
      { type: "text", text },
    ],
    stop_reason: "end_turn",
    usage: { input_tokens: 41, output_tokens: 17 },
    ...over,
  });
}

function groqReply(content: string, finish = "stop"): Response {
  return Response.json({
    object: "chat.completion",
    model: CHEAP,
    choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: finish }],
    usage: { prompt_tokens: 30, completion_tokens: 12, total_tokens: 42 },
  });
}

function anthropic(answer: (sent: Sent, call: number) => Response = () => claude("Keep it.")) {
  const { fetch, sent } = stub(answer);
  return { adapter: new AnthropicLlmAdapter({ apiKey: ANTHROPIC_KEY, model: OPUS, fetch }), sent };
}

function groq(answer: (sent: Sent, call: number) => Response = () => groqReply("Cut it.")) {
  const { fetch, sent } = stub(answer);
  return { adapter: new GroqLlmAdapter({ apiKey: GROQ_KEY, model: CHEAP, fetch }), sent };
}

function routed() {
  const cheap = groq();
  const judge = anthropic();
  const adapter = new RoutedLlmAdapter({ cheap: cheap.adapter, judge: judge.adapter });
  return { adapter, cheap: cheap.sent, judge: judge.sent };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Anthropic", () => {
  runLlmContract(() => anthropic().adapter);
});

describe("Groq", () => {
  runLlmContract(() => groq().adapter);
});

describe("routed", () => {
  runLlmContract(() => routed().adapter);
});

describe("tier routing", () => {
  it("sends a cheap call to Groq with the cheap model and key", async () => {
    const { adapter, cheap, judge } = routed();
    const reply = await adapter.complete({ tier: "cheap", system: "Edit hard.", prompt: "Trim this." });

    expect(reply).toEqual({
      text: "Cut it.",
      provider: "groq",
      model: CHEAP,
      inputTokens: 30,
      outputTokens: 12,
    });
    expect(judge).toHaveLength(0);
    expect(cheap[0].url).toBe(GROQ_URL);
    expect(cheap[0].headers.authorization).toBe(`Bearer ${GROQ_KEY}`);
    expect(cheap[0].body).toEqual({
      model: CHEAP,
      messages: [
        { role: "system", content: "Edit hard." },
        { role: "user", content: "Trim this." },
      ],
    });
  });

  it("sends a judge call to Anthropic with the judge model and key", async () => {
    const { adapter, cheap, judge } = routed();
    const reply = await adapter.complete({ tier: "judge", system: "Judge heat.", prompt: "A take." });

    expect(reply).toEqual({
      text: "Keep it.",
      provider: "anthropic",
      model: OPUS,
      inputTokens: 41,
      outputTokens: 17,
    });
    expect(cheap).toHaveLength(0);
    expect(judge[0].url).toBe(ANTHROPIC_URL);
    expect(judge[0].headers["x-api-key"]).toBe(ANTHROPIC_KEY);
    expect(judge[0].headers["anthropic-version"]).toBe("2026-10-21");
    expect(judge[0].body).toMatchObject({
      model: OPUS,
      max_tokens: 16000,
      system: "Judge heat.",
      messages: [{ role: "user", content: "A take." }],
    });
  });

  it("passes the caller's token limit to either vendor", async () => {
    const { adapter, cheap, judge } = routed();
    await adapter.complete({ tier: "cheap", prompt: "x", maxTokens: 200 });
    await adapter.complete({ tier: "judge", prompt: "x", maxTokens: 300 });

    expect(cheap[0].body.max_completion_tokens).toBe(200);
    expect(judge[0].body.max_tokens).toBe(300);
  });

  it("asks for a server-side fallback only on a model that takes one", async () => {
    const newer = anthropic();
    await newer.adapter.complete({ tier: "judge", prompt: "x" });
    expect(newer.sent[0].body.fallbacks).toBe("default");
    expect(newer.sent[0].headers["anthropic-beta"]).toBe("server-side-fallback-2026-07-01");

    const { fetch, sent } = stub(() => claude("ok"));
    const older = new AnthropicLlmAdapter({ apiKey: ANTHROPIC_KEY, model: "claude-opus-4-8", fetch });
    await older.complete({ tier: "judge", prompt: "x" });
    expect(sent[0].body).not.toHaveProperty("fallbacks");
    expect(sent[0].headers).not.toHaveProperty("anthropic-beta");
  });

  it("names the model that answered when it is not the one asked", async () => {
    const { adapter } = anthropic(() => claude("ok", { model: "claude-opus-4-8" }));
    const reply = await adapter.complete({ tier: "judge", prompt: "x" });
    expect(reply.model).toBe("claude-opus-4-8");
  });
});

describe("JSON replies", () => {
  const request = { tier: "judge" as const, prompt: "Judge this.", jsonSchema: SCHEMA };
  const good = '{"pass":true,"reasons":["specific"]}';
  const parsed = { pass: true, reasons: ["specific"] };

  it("asks Anthropic for the schema, closed to extra properties, and parses the reply", async () => {
    const { adapter, sent } = anthropic(() => claude(good));
    const reply = await adapter.complete(request);

    expect(reply.json).toEqual(parsed);
    expect(sent[0].body.output_config).toEqual({
      format: { type: "json_schema", schema: { ...SCHEMA, additionalProperties: false } },
    });
  });

  it("asks Groq for JSON mode with the schema in the system message, and parses the reply", async () => {
    const { adapter, sent } = groq(() => groqReply(good));
    const reply = await adapter.complete({ ...request, tier: "cheap", system: "Judge." });

    expect(reply.json).toEqual(parsed);
    expect(sent[0].body.response_format).toEqual({ type: "json_object" });
    expect(sent[0].body.messages[0]).toEqual({
      role: "system",
      content: `Judge.\n\nReply with JSON only, matching this JSON schema:\n${JSON.stringify(SCHEMA)}`,
    });
  });

  it("retries once when the reply is not JSON, counting both calls' tokens", async () => {
    const { adapter, sent } = anthropic((_, call) => claude(call === 1 ? "Sure! Here it is" : good));
    const reply = await adapter.complete(request);

    expect(reply.json).toEqual(parsed);
    expect(sent).toHaveLength(2);
    expect(reply.inputTokens).toBe(82);
    expect(reply.outputTokens).toBe(34);
  });

  it("gives up as unknown after two replies that are not JSON", async () => {
    const { adapter, sent } = anthropic(() => claude("not json"));
    await expectFailure(() => adapter.complete(request), "unknown", "anthropic");
    expect(sent).toHaveLength(2);
  });

  it("retries when Groq reports that it could not produce JSON", async () => {
    const failed = () =>
      Response.json(
        { error: { type: "invalid_request_error", code: "json_validate_failed" } },
        { status: 400 },
      );
    const { adapter, sent } = groq((_, call) => (call === 1 ? failed() : groqReply(good)));
    const reply = await adapter.complete(request);

    expect(reply.json).toEqual(parsed);
    expect(sent).toHaveLength(2);
  });

  it("does not retry any other Groq 400", async () => {
    const { adapter, sent } = groq(() =>
      Response.json({ error: { type: "invalid_request_error" } }, { status: 400 }),
    );
    await expectFailure(() => adapter.complete(request), "invalid_input", "groq");
    expect(sent).toHaveLength(1);
  });

  it("retries a reply cut off mid-JSON", async () => {
    const { adapter, sent } = groq((_, call) =>
      call === 1 ? groqReply('{"pass":tr', "length") : groqReply(good),
    );
    expect((await adapter.complete(request)).json).toEqual(parsed);
    expect(sent).toHaveLength(2);
  });
});

describe("replies that cannot be used", () => {
  it.each([
    ["anthropic", () => anthropic(() => claude("Half a", { stop_reason: "max_tokens" })).adapter],
    ["groq", () => groq(() => groqReply("Half a", "length")).adapter],
  ])("rejects a cut-off %s reply instead of returning half of it", async (provider, make) => {
    await expectFailure(() => make().complete({ tier: "judge", prompt: "x" }), "unknown", provider);
  });

  it("reports a refusal as invalid input without retrying, even when JSON was asked", async () => {
    const { adapter, sent } = anthropic(() => claude("", { content: [], stop_reason: "refusal" }));
    await expectFailure(
      () => adapter.complete({ tier: "judge", prompt: "x", jsonSchema: SCHEMA }),
      "invalid_input",
      "anthropic",
    );
    expect(sent).toHaveLength(1);
  });

  it.each([
    ["anthropic", () => anthropic(() => Response.json({ type: "message" })).adapter],
    ["groq", () => groq(() => Response.json({ object: "chat.completion", choices: [] })).adapter],
    ["anthropic", () => anthropic(() => new Response("<html>")).adapter],
    ["groq", () => groq(() => groqReply("   ")).adapter],
    ["anthropic", () => anthropic(() => Response.json({ content: "Keep it." })).adapter],
    ["anthropic", () => anthropic(() => Response.json(null)).adapter],
    ["anthropic", () => anthropic(() => Response.json([])).adapter],
    ["anthropic", () => anthropic(() => new Response("")).adapter],
    ["anthropic", () => anthropic(() => claude("")).adapter],
    ["groq", () => groq(() => Response.json({ choices: "none" })).adapter],
    ["groq", () => groq(() => Response.json({ choices: [{ message: { content: null } }] })).adapter],
    ["groq", () => groq(() => Response.json(null)).adapter],
    ["groq", () => groq(() => new Response("")).adapter],
  ])("reports a malformed %s reply as unknown", async (provider, make) => {
    await expectFailure(() => make().complete({ tier: "cheap", prompt: "x" }), "unknown", provider);
  });

  it.each([
    ["anthropic", () => new AnthropicLlmAdapter({ apiKey: ANTHROPIC_KEY, model: OPUS, fetch: stallingFetch(), timeoutMs: 5 })],
    ["groq", () => new GroqLlmAdapter({ apiKey: GROQ_KEY, model: CHEAP, fetch: stallingFetch(), timeoutMs: 5 })],
  ])("turns an overlong %s response into a retryable transient error", async (provider, make) => {
    const error = await expectFailure(
      () => make().complete({ tier: "cheap", prompt: "x" }),
      "transient",
      provider,
    );
    expect(error.retryable).toBe(true);
  });

  it.each([
    ["a malformed reply from its tier", () => anthropic(() => Response.json({ type: "message" })).adapter],
    ["an empty reply from its tier", () => anthropic(() => claude("")).adapter],
  ])("reports %s as the tier's own unknown error through the routed adapter", async (_name, makeTier) => {
    const adapter = new RoutedLlmAdapter({ cheap: groq().adapter, judge: makeTier() });
    await expectFailure(() => adapter.complete({ tier: "judge", prompt: "x" }), "unknown", "anthropic");
  });

  it("reports a tier's timeout as that vendor's transient error, having no timeout of its own", async () => {
    const adapter = new RoutedLlmAdapter({
      cheap: groq().adapter,
      judge: new AnthropicLlmAdapter({
        apiKey: ANTHROPIC_KEY,
        model: OPUS,
        fetch: stallingFetch(),
        timeoutMs: 5,
      }),
    });
    const error = await expectFailure(
      () => adapter.complete({ tier: "judge", prompt: "x" }),
      "transient",
      "anthropic",
    );
    expect(error.retryable).toBe(true);
  });
});

describe("token use", () => {
  it("adds every call to the adapter's running total, rejected replies included", async () => {
    const { adapter } = anthropic(() => claude("not json"));
    await adapter.complete({ tier: "judge", prompt: "x" });
    await adapterErrorFrom(() => adapter.complete({ tier: "judge", prompt: "x", jsonSchema: SCHEMA }));

    expect(adapter.usage).toEqual({ calls: 3, inputTokens: 123, outputTokens: 51 });
  });

  it("totals both vendors on the routed adapter", async () => {
    const { adapter } = routed();
    await adapter.complete({ tier: "cheap", prompt: "x" });
    await adapter.complete({ tier: "judge", prompt: "x" });

    expect(adapter.usage).toEqual({ calls: 2, inputTokens: 71, outputTokens: 29 });
  });
});

describe("failures", () => {
  it.each([
    [401, "auth", false],
    [429, "rate_limit", true],
    [529, "transient", true],
  ] as const)("maps HTTP %i to %s without repeating the key", async (status, code, retryable) => {
    for (const [provider, make, key] of [
      ["anthropic", anthropic, ANTHROPIC_KEY],
      ["groq", groq, GROQ_KEY],
    ] as const) {
      const { adapter } = make(() => new Response(`bad key ${key}`, { status }));
      const error = await expectFailure(
        () => adapter.complete({ tier: "cheap", prompt: "x" }),
        code,
        provider,
      );
      expect(error.retryable).toBe(retryable);
      expect(error.message).not.toContain(key);
    }
  });

  it.each([
    ["anthropic", AnthropicLlmAdapter, "ANTHROPIC_API_KEY", "OPUS_MODEL_NAME"],
    ["groq", GroqLlmAdapter, "CHEAP_MODEL_API_KEY", "CHEAP_MODEL_NAME"],
  ] as const)("names the unset variable for %s and sends nothing", async (provider, Adapter, keyEnv, modelEnv) => {
    const { fetch, sent } = stub(() => claude("ok"));
    const noKey = new Adapter({ apiKey: " ", model: "m", fetch });
    const noModel = new Adapter({ apiKey: "k", fetch });

    const auth = await expectFailure(() => noKey.complete({ tier: "cheap", prompt: "x" }), "auth", provider);
    const input = await expectFailure(
      () => noModel.complete({ tier: "cheap", prompt: "x" }),
      "invalid_input",
      provider,
    );
    expect(auth.message).toBe(`${keyEnv} is not set`);
    expect(input.message).toBe(`${modelEnv} is not set`);
    expect(sent).toHaveLength(0);
  });

  it("writes no key to the console, on success or failure", async () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => {}),
    );
    const ok = routed();
    await ok.adapter.complete({ tier: "cheap", prompt: "x" });
    await ok.adapter.complete({ tier: "judge", prompt: "x" });
    for (const make of [anthropic, groq]) {
      const { adapter } = make(() => new Response("", { status: 401 }));
      await adapterErrorFrom(() => adapter.complete({ tier: "cheap", prompt: "x" }));
    }

    const written = JSON.stringify(spies.flatMap((spy) => spy.mock.calls));
    expect(written).not.toContain(ANTHROPIC_KEY);
    expect(written).not.toContain(GROQ_KEY);
  });
});

describe("registry", () => {
  const env = {
    ANTHROPIC_API_KEY: ANTHROPIC_KEY,
    OPUS_MODEL_NAME: OPUS,
    CHEAP_MODEL_API_KEY: GROQ_KEY,
    CHEAP_MODEL_NAME: CHEAP,
  };

  // Each row: what LLM_PROVIDER is set to, and the vendor that then answers each tier.
  it.each([
    ["routed", "groq", "anthropic"],
    ["anthropic", "anthropic", "anthropic"],
    ["groq", "groq", "groq"],
  ])("LLM_PROVIDER=%s answers cheap from %s and judge from %s", async (provider, cheap, judge) => {
    const { fetch, sent } = stub((request) =>
      request.url === GROQ_URL ? groqReply("ok") : claude("ok"),
    );
    vi.stubGlobal("fetch", fetch);
    const llm = getAdapters({ ...env, LLM_PROVIDER: provider }).llm;

    expect(llm.name).toBe(provider);
    expect((await llm.complete({ tier: "cheap", prompt: "x" })).provider).toBe(cheap);
    expect((await llm.complete({ tier: "judge", prompt: "x" })).provider).toBe(judge);
    expect(sent.map((request) => request.body.model)).toEqual(
      [cheap, judge].map((vendor) => (vendor === "groq" ? CHEAP : OPUS)),
    );
  });
});
