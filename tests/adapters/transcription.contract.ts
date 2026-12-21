import { describe, expect, it } from "vitest";
import type { TranscriptionAdapter } from "../../src/adapters/transcription";
import type { MediaRef } from "../../src/adapters/types";
import { expectInvalidInput, expectNonEmptyName, useNoNetwork } from "./support";

const AUDIO: MediaRef = { url: "memory://audio/clip.mp3", mime: "audio/mpeg", kind: "audio" };

export type TranscriptionFactory = () => TranscriptionAdapter;

export function runTranscriptionContract(makeAdapter: TranscriptionFactory): void {
  describe("TranscriptionAdapter contract", () => {
    useNoNetwork();

    it("exposes a non-empty name (T01b: every adapter exposes readonly name)", () => {
      expectNonEmptyName(makeAdapter());
    });

    it("transcribe returns text for an audio MediaRef (T01b: happy path returns the documented shape)", async () => {
      const result = await makeAdapter().transcribe(AUDIO, { language: "en" });
      expect(typeof result.text).toBe("string");
      expect(result.text.trim().length).toBeGreaterThan(0);
    });

    it("transcribe rejects an empty url with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter();
      await expectInvalidInput(adapter, () => adapter.transcribe({ ...AUDIO, url: "" }));
    });

    it("transcribe rejects a non-audio MediaRef with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter();
      await expectInvalidInput(adapter, () =>
        adapter.transcribe({ url: "memory://image/slide.png", mime: "image/png", kind: "image" }),
      );
    });
  });
}
