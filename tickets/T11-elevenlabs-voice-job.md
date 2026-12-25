# T11: Voice clips

**Status:** parked 25 Dec 2026, do not build. It was: later: a tactic. Half built: the ElevenLabs adapter works in tests, nothing uses it
**Needs:** T35, T37
**Who:** Infinitary

## Files

New `lib/pipeline/voice.ts`, new `prompts/clip-script.md`, tests.

## Build

- From an approved `clip` or `reel` draft with a `script`, make one MP3, save it as an `Asset` with `ai_generated: true`, and set `ai_label_required` on the draft.
- Leon's cloned voice is only for Leon's and Connective Labs' pages. TK Ong has his own designed voice. Refuse any other pairing.
- Refuse scripts over 60 seconds, at 150 words a minute. Count characters used, and stop the job at a monthly limit set in one place.

## Done when

- A sample script gives an MP3 for each voice on the stand-in, and a wrong pairing is refused.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
