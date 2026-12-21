import type { TranscriptionAdapter } from "../../transcription";
import type { MediaRef } from "../../types";
import { FAKE_PROVIDER, FakeBase, invalidInput } from "./common";

// Echoes the media url, or the transcript seeded up front when there is one.
export class FakeTranscriptionAdapter extends FakeBase implements TranscriptionAdapter {
  readonly name = FAKE_PROVIDER;

  constructor(private readonly transcript?: string) {
    super();
  }

  async transcribe(audio: MediaRef, _opts?: { language?: string }): Promise<{ text: string }> {
    this.enter("transcribe", audio);
    if (audio.url.trim() === "") throw invalidInput("audio url is empty");
    if (audio.kind !== "audio") throw invalidInput(`audio media must have kind "audio", got "${audio.kind}"`);
    return { text: this.transcript ?? `fake transcript of ${audio.url}` };
  }
}
