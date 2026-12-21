import { describe, expect, it, vi } from "vitest";
import { ElevenLabsVoiceAdapter } from "../../src/adapters/providers/elevenlabs/voice";
import type { Fetch } from "../../src/adapters/providers/shared/http";
import { getAdapters } from "../../src/adapters/registry";
import type { VoiceRequest } from "../../src/adapters/voice";
import { adapterErrorFrom, expectFailure, expectInvalidInput, stallingFetch, useNoNetwork } from "./support";
import { runVoiceContract } from "./voice.contract";

// Intent: docs/handoff/WAVE-2-BRIEF.md, W2-A.

const KEY = "test-key-4f2a";
// The first bytes of an ID3 tagged MP3 file, enough to stand for a clip.
const MP3 = new Uint8Array([0x49, 0x44, 0x33, 0x04, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);
const REQUEST: VoiceRequest = {
  text: "Cash in the bank beats a big invoice.",
  voiceId: "21m00Tcm4TlvDq8ikWAM",
  persona: "leon",
};

const audio = () => new Response(MP3, { status: 200, headers: { "content-type": "audio/mpeg" } });

function stubbed(respond: () => Response = audio) {
  const fetch = vi.fn<Fetch>(async () => respond());
  return { fetch, adapter: new ElevenLabsVoiceAdapter({ apiKey: KEY, fetch }) };
}

runVoiceContract(() => stubbed().adapter);

describe("ElevenLabs voice adapter (Wave 2 brief, W2-A)", () => {
  useNoNetwork();

  it("posts the text to the voice's text-to-speech endpoint with the xi-api-key header", async () => {
    const { fetch, adapter } = stubbed();
    await adapter.synthesize(REQUEST);

    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe(
      "https://api.elevenlabs.io/v1/text-to-speech/21m00Tcm4TlvDq8ikWAM?output_format=mp3_44100_128",
    );
    expect(init?.method).toBe("POST");
    expect(new Headers(init?.headers).get("xi-api-key")).toBe(KEY);
    expect(JSON.parse(String(init?.body))).toEqual({
      text: "Cash in the bank beats a big invoice.",
      model_id: "eleven_multilingual_v2",
    });
  });

  it("returns the clip as an AI-generated data URL holding the vendor's bytes", async () => {
    const result = await stubbed().adapter.synthesize(REQUEST);
    expect(result).toEqual({
      media: {
        url: "data:audio/mpeg;base64,SUQzBAAAAAAAAA==",
        mime: "audio/mpeg",
        kind: "audio",
        bytes: 10,
      },
      aiGenerated: true,
      provider: "elevenlabs",
    });
  });

  it.each([
    [401, "auth", false],
    [403, "auth", false],
    [429, "rate_limit", true],
    [500, "transient", true],
    [503, "transient", true],
    [400, "invalid_input", false],
    [422, "invalid_input", false],
  ] as const)("maps HTTP %i to %s", async (status, code, retryable) => {
    const { adapter } = stubbed(() => new Response("{}", { status }));
    const error = await expectFailure(() => adapter.synthesize(REQUEST), code, "elevenlabs");
    expect(error.retryable).toBe(retryable);
  });

  it("maps a network failure to a retryable transient error", async () => {
    const { adapter } = stubbed(() => {
      throw new TypeError("fetch failed");
    });
    const error = await expectFailure(() => adapter.synthesize(REQUEST), "transient", "elevenlabs");
    expect(error.retryable).toBe(true);
  });

  it("ends a request that outlives its timeout as a retryable transient error (T01b: a vendor that stops responding is transient)", async () => {
    const adapter = new ElevenLabsVoiceAdapter({ apiKey: KEY, fetch: stallingFetch(), timeoutMs: 5 });
    const error = await expectFailure(() => adapter.synthesize(REQUEST), "transient", "elevenlabs");
    expect(error.retryable).toBe(true);
  });

  it.each([
    ["a vendor error body that echoes it", () => new Response(`bad key ${KEY}`, { status: 401 })],
    [
      "a raw network error that echoes it",
      () => {
        throw new Error(`request with xi-api-key ${KEY} failed`);
      },
    ],
  ])("keeps the API key out of the error message, given %s", async (_name, respond) => {
    const { adapter } = stubbed(respond);
    const error = await adapterErrorFrom(() => adapter.synthesize(REQUEST));
    expect(error.message).not.toContain(KEY);
  });

  it.each([undefined, "", "   "])("fails with auth, sending nothing, when the key is %j", async (apiKey) => {
    const fetch = vi.fn<Fetch>(async () => audio());
    const adapter = new ElevenLabsVoiceAdapter({ apiKey, fetch });
    const error = await expectFailure(() => adapter.synthesize(REQUEST), "auth", "elevenlabs");
    expect(error.retryable).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("sends nothing when the text or voiceId is empty", async () => {
    const { fetch, adapter } = stubbed();
    await expectInvalidInput(adapter, () => adapter.synthesize({ ...REQUEST, text: " " }));
    await expectInvalidInput(adapter, () => adapter.synthesize({ ...REQUEST, voiceId: " " }));
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([
    ["an empty body", () => new Response(new Uint8Array(), { headers: { "content-type": "audio/mpeg" } })],
    ["a JSON page", () => Response.json({ detail: "not audio" })],
    [
      "an HTML page",
      () => new Response("<html>maintenance</html>", { headers: { "content-type": "text/html" } }),
    ],
  ])("refuses a 200 that carries %s instead of audio", async (_name, respond) => {
    const { adapter } = stubbed(respond);
    await expectFailure(() => adapter.synthesize(REQUEST), "unknown", "elevenlabs");
  });

  it("is what VOICE_PROVIDER=elevenlabs resolves to, keyed by ELEVENLABS_API_KEY", async () => {
    const fetch = vi.fn<Fetch>(async () => audio());
    vi.stubGlobal("fetch", fetch);
    const { voice } = getAdapters({ VOICE_PROVIDER: "elevenlabs", ELEVENLABS_API_KEY: KEY });

    expect(voice).toBeInstanceOf(ElevenLabsVoiceAdapter);
    await voice.synthesize(REQUEST);
    expect(new Headers(fetch.mock.calls[0][1]?.headers).get("xi-api-key")).toBe(KEY);
  });
});
