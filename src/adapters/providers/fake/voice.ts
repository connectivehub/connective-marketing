import type { VoiceAdapter, VoiceRequest, VoiceResult } from "../../voice";
import { FAKE_PROVIDER, FakeBase, invalidInput } from "./common";

// Fake speech rate: duration scales with text length, so tests can check it without audio.
const CHARS_PER_SECOND = 15;

export class FakeVoiceAdapter extends FakeBase implements VoiceAdapter {
  readonly name = FAKE_PROVIDER;

  async synthesize(req: VoiceRequest): Promise<VoiceResult> {
    this.enter("synthesize", req);
    if (req.text.trim() === "") throw invalidInput("text is empty");
    return {
      media: {
        url: `memory://audio/${this.calls.length}.mp3`,
        mime: "audio/mpeg",
        kind: "audio",
      },
      durationSec: Math.ceil(req.text.length / CHARS_PER_SECOND),
      aiGenerated: true,
      provider: FAKE_PROVIDER,
    };
  }

  async listVoices(): Promise<{ id: string; name: string }[]> {
    this.enter("listVoices");
    return [{ id: "fake-voice", name: "Fake voice" }];
  }
}
