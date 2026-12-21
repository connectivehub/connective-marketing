import { describe, expect, it } from "vitest";
import { FakeTranscriptionAdapter } from "../../src/adapters/providers/fake/transcription";
import type { MediaRef } from "../../src/adapters/types";
import { adapterErrorFrom, useNoNetwork } from "./support";
import { runTranscriptionContract } from "./transcription.contract";

runTranscriptionContract(() => new FakeTranscriptionAdapter());

const AUDIO: MediaRef = { url: "memory://audio/clip.mp3", mime: "audio/mpeg", kind: "audio" };

describe("fake transcription adapter (T01b: fake implementations)", () => {
  useNoNetwork();

  it("echoes the media url when nothing is seeded (T01b: deterministic)", async () => {
    expect(await new FakeTranscriptionAdapter().transcribe(AUDIO)).toEqual({
      text: "fake transcript of memory://audio/clip.mp3",
    });
  });

  it("returns the seeded transcript when one is given (T01b: can be seeded with fixture data)", async () => {
    const adapter = new FakeTranscriptionAdapter("speaker-a: hello from the fixture.");
    expect(await adapter.transcribe(AUDIO)).toEqual({ text: "speaker-a: hello from the fixture." });
  });

  it("records every call with its audio and options (T01b: records its calls so tests can assert on them)", async () => {
    const adapter = new FakeTranscriptionAdapter();
    await adapter.transcribe(AUDIO, { language: "en" });
    expect(adapter.calls).toEqual([{ method: "transcribe", input: AUDIO }]);
  });

  it("fails with the seeded AdapterError and keeps its retryable flag (T01b: can be told to fail with a given AdapterError)", async () => {
    const adapter = new FakeTranscriptionAdapter();
    adapter.failWith = { provider: "fake", code: "unknown", message: "mystery", retryable: false };
    const error = await adapterErrorFrom(() => adapter.transcribe(AUDIO));
    expect(error.code).toBe("unknown");
    expect(error.retryable).toBe(false);
  });
});
