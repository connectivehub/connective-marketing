import type { MediaRef } from "./types";

// Split out of voice.ts so the file list matches the ticket's layout.
export interface TranscriptionAdapter {
  readonly name: string;
  transcribe(audio: MediaRef, opts?: { language?: string }): Promise<{ text: string }>;
}
