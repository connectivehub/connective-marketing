import { describe, expect, it } from "vitest";
import type { VoiceAdapter, VoiceRequest } from "../../src/adapters/voice";
import { expectInvalidInput, expectNonEmptyName, useNoNetwork } from "./support";

const REQUEST: VoiceRequest = {
  text: "A calm sentence read aloud for a short clip.",
  voiceId: "voice-a",
  persona: "leon",
  language: "en",
  format: "mp3",
};

export type VoiceFactory = () => VoiceAdapter;

export function runVoiceContract(makeAdapter: VoiceFactory): void {
  describe("VoiceAdapter contract", () => {
    useNoNetwork();

    it("exposes a non-empty name (T01b: every adapter exposes readonly name)", () => {
      expectNonEmptyName(makeAdapter());
    });

    it("synthesize returns an audio MediaRef and the aiGenerated label (T01b: happy path returns the documented shape)", async () => {
      const adapter = makeAdapter();
      const result = await adapter.synthesize(REQUEST);
      expect(result.media.kind).toBe("audio");
      expect(result.media.url.trim().length).toBeGreaterThan(0);
      expect(result.media.mime.trim().length).toBeGreaterThan(0);
      expect(result.aiGenerated).toBe(true);
      expect(result.provider).toBe(adapter.name);
      if (result.durationSec !== undefined) {
        expect(result.durationSec).toBeGreaterThan(0);
      }
    });

    it("synthesize accepts a zh clip as well as en (T01b: VoiceRequest.language)", async () => {
      const adapter = makeAdapter();
      const result = await adapter.synthesize({ ...REQUEST, language: "zh" });
      expect(result.media.kind).toBe("audio");
    });

    it("rejects empty text with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter();
      await expectInvalidInput(adapter, () => adapter.synthesize({ ...REQUEST, text: "  " }));
    });

    it("rejects an empty voiceId with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter();
      await expectInvalidInput(adapter, () => adapter.synthesize({ ...REQUEST, voiceId: "" }));
    });

    it("listVoices, when implemented, returns id and name for each voice (T01b: VoiceAdapter.listVoices)", async () => {
      const adapter = makeAdapter();
      if (adapter.listVoices === undefined) return;
      const voices = await adapter.listVoices();
      expect(voices.length).toBeGreaterThan(0);
      for (const voice of voices) {
        expect(voice.id.trim().length).toBeGreaterThan(0);
        expect(voice.name.trim().length).toBeGreaterThan(0);
      }
    });
  });
}
