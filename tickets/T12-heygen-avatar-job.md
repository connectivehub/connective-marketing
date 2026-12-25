# T12: Video

**Status:** parked 25 Dec 2026, do not build. It was: later: a tactic
**Needs:** T11, and a HeyGen account
**Who:** Infinitary

## Files

New `src/adapters/providers/heygen/video.ts`, `src/adapters/registry.ts`, new `lib/pipeline/video.ts`, tests.

## Build

- A `VideoAdapter` named `heygen`: `submit`, then `poll` from a timed job rather than waiting.
- Leon's likeness is only for Leon's and Connective Labs' pages. TK Ong's Reels are drawn, not filmed: a second adapter named `remotion`, in its own pull request, turns his slides and voice into a 9:16 video. Check Remotion's licence for our team size first.
- Upright 9:16 with captions, saved as an `Asset` with `ai_generated: true`, and the AI label required.
- Show the cost of each clip before making it. Nothing is made without approval of the script.

## Done when

- `runVideoContract` passes with stubbed `fetch`, and a sample MP3 becomes a finished job on the stand-in.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
