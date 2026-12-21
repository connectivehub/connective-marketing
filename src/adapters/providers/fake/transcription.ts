import type { MediaRef } from "../../types";
import type { TranscriptionAdapter } from "../../transcription";
import { FAKE_PROVIDER, FakeBase } from "./common";

export class FakeTranscriptionAdapter extends FakeBase implements TranscriptionAdapter {
  readonly name = FAKE_PROVIDER;

  async transcribe(audio: MediaRef): Promise<{ text: string }> {
    this.enter("transcribe", audio);
    return { text: `fake transcript of ${audio.url}` };
  }
}
