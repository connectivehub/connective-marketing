import { describe, expect, it } from "vitest";
import { FakeVoiceAdapter } from "../../src/adapters/providers/fake/voice";
import type { VoiceRequest } from "../../src/adapters/voice";
import { adapterErrorFrom, useNoNetwork } from "./support";
import { runVoiceContract } from "./voice.contract";

runVoiceContract(() => new FakeVoiceAdapter());

const REQUEST: VoiceRequest = { text: "A calm sentence read aloud.", voiceId: "voice-a", persona: "leon" };

describe("fake voice adapter (T01b: fake implementations)", () => {
  useNoNetwork();

  it("scales duration with text length instead of guessing (T01b: deterministic)", async () => {
    const short = await new FakeVoiceAdapter().synthesize({ ...REQUEST, text: "x".repeat(15) });
    const long = await new FakeVoiceAdapter().synthesize({ ...REQUEST, text: "x".repeat(150) });
    expect(short.durationSec).toBe(1);
    expect(long.durationSec).toBe(10);
  });

  it("lists a voice with an id and a name (T01b: VoiceAdapter.listVoices)", async () => {
    expect(await new FakeVoiceAdapter().listVoices()).toEqual([{ id: "fake-voice", name: "Fake voice" }]);
  });

  it("records every synthesize call (T01b: records its calls so tests can assert on them)", async () => {
    const adapter = new FakeVoiceAdapter();
    await adapter.synthesize(REQUEST);
    expect(adapter.calls).toEqual([{ method: "synthesize", input: REQUEST }]);
  });

  it("gives the same url for the same request (T01b: deterministic)", async () => {
    const first = await new FakeVoiceAdapter().synthesize(REQUEST);
    const second = await new FakeVoiceAdapter().synthesize(REQUEST);
    expect(second.media.url).toBe(first.media.url);
  });

  it("fails with the seeded AdapterError and keeps its retryable flag (T01b: can be told to fail with a given AdapterError)", async () => {
    const adapter = new FakeVoiceAdapter();
    adapter.failWith = { provider: "fake", code: "rate_limit", message: "too many", retryable: true };
    const error = await adapterErrorFrom(() => adapter.synthesize(REQUEST));
    expect(error.retryable).toBe(true);
  });
});
