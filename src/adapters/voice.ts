import type { MediaRef, Persona } from "./types";

export interface VoiceRequest {
  text: string;
  voiceId: string;
  persona: Persona;
  language?: "en" | "zh";
  format?: "mp3";
}

export interface VoiceResult {
  media: MediaRef;
  durationSec?: number;
  aiGenerated: true;
  provider: string;
}

export interface VoiceAdapter {
  readonly name: string;
  synthesize(req: VoiceRequest): Promise<VoiceResult>;
  listVoices?(): Promise<{ id: string; name: string }[]>;
}
