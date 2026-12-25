# T34: Voice notes to text

**Status:** parked 25 Dec 2026, do not build. It was: open
**Needs:** nothing
**Who:** Capy or Infinitary (`capy-safe`)

Telegram voice notes already reach the app, but only a stand-in writes them down.

## Files

New `src/adapters/providers/elevenlabs/transcription.ts`, `src/adapters/registry.ts` (only the `STT_PROVIDER` part), `tests/adapters/`.

## Build

- A `TranscriptionAdapter` named `elevenlabs`, using `SPEECH_TO_TEXT_API_KEY`. Read the vendor's current speech-to-text page first.
- Follow `src/adapters/providers/elevenlabs/voice.ts` for errors, time limits and how the key is kept out of messages.
- Accept the audio Telegram sends (OGG). Refuse anything over 20 MB as `invalid_input`.
- Don't tidy, shorten or translate. Leon's words are saved as he said them.

## Done when

- `runTranscriptionContract` passes with stubbed `fetch`.
- Tests cover a good reply, an empty one, a refused key, a rate limit and a time-out.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
