import type { VoiceAdapter, VoiceRequest, VoiceResult } from "../../voice";
import { FAKE_PROVIDER, FakeBase, invalidInput } from "./common";

// Fake speech rate: duration scales with text length, so tests can check it without audio.
const CHARS_PER_SECOND = 15;

export class FakeVoiceAdapter extends FakeBase implements VoiceAdapter {
  readonly name = FAKE_PROVIDER;

  async synthesize(req: VoiceRequest): Promise<VoiceResult> {
    this.enter("synthesize", req);
    if (req.text.trim() === "") throw invalidInput("text is empty");
    if (req.voiceId.trim() === "") throw invalidInput("voiceId is empty");
    return {
      media: {
        url: `memory://audio/${slugFor(req)}.mp3`,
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

// The url depends on voice and text only, so the same request always names the same clip.
function slugFor(req: VoiceRequest): string {
  return `${req.voiceId}-${req.text.slice(0, 16)}-${req.language ?? "en"}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
