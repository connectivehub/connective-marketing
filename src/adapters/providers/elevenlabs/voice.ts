import type { VoiceAdapter, VoiceRequest, VoiceResult } from "../../voice";
import { callVendor, vendorError, type Fetch } from "../shared/http";

const PROVIDER = "elevenlabs";
const ENDPOINT = "https://api.elevenlabs.io/v1/text-to-speech";
// Speaks both en and zh. It reads the language from the text and does not accept language_code.
const MODEL = "eleven_multilingual_v2";
const OUTPUT_FORMAT = "mp3_44100_128";

export interface ElevenLabsOptions {
  apiKey?: string;
  fetch?: Fetch;
  timeoutMs?: number;
}

export class ElevenLabsVoiceAdapter implements VoiceAdapter {
  readonly name = PROVIDER;

  constructor(private readonly options: ElevenLabsOptions = {}) {}

  // The clip comes back inside the MediaRef as a data: URL. Nothing is written to disk or
  // uploaded here; the caller stores it through AssetStoreAdapter if it needs a public URL.
  async synthesize(req: VoiceRequest): Promise<VoiceResult> {
    if (req.text.trim() === "") throw vendorError(PROVIDER, "invalid_input", "text is empty");
    const voiceId = req.voiceId.trim();
    if (voiceId === "") throw vendorError(PROVIDER, "invalid_input", "voiceId is empty");
    const apiKey = this.options.apiKey?.trim();
    if (!apiKey) throw vendorError(PROVIDER, "auth", "ELEVENLABS_API_KEY is not set");

    const reply = await callVendor({
      provider: PROVIDER,
      url: `${ENDPOINT}/${encodeURIComponent(voiceId)}?output_format=${OUTPUT_FORMAT}`,
      init: {
        method: "POST",
        headers: { "xi-api-key": apiKey, "content-type": "application/json", accept: "audio/mpeg" },
        body: JSON.stringify({ text: req.text, model_id: MODEL }),
      },
      fetch: this.options.fetch,
      timeoutMs: this.options.timeoutMs,
    });
    // A 200 carrying a JSON or HTML page would otherwise be saved as a broken clip.
    if (reply.body.byteLength === 0 || /json|^text\//.test(reply.contentType)) {
      throw vendorError(PROVIDER, "unknown", `${PROVIDER} returned no audio`);
    }
    return {
      media: {
        url: `data:audio/mpeg;base64,${Buffer.from(reply.body).toString("base64")}`,
        mime: "audio/mpeg",
        kind: "audio",
        bytes: reply.body.byteLength,
      },
      aiGenerated: true,
      provider: PROVIDER,
    };
  }
}
