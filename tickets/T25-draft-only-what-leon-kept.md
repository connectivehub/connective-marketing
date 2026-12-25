# T25: Draft only what Leon kept

**Status:** parked 25 Dec 2026, do not build. It was: open
**Needs:** T24, T26
**Who:** Infinitary

The one break in the line today: `runTextPipeline` writes posts from takes Leon hasn't seen. Split it so his Keep sits in the middle.

## Files

`lib/pipeline/text-drafts.ts` (replaced), `lib/pipeline/draft.ts`, `tests/pipeline/`, `README.md` where it names the old function.

## Build

Three functions in place of one, each returning a report like today's:

| Function | Does |
| --- | --- |
| `captureCalls({ since })` | Saves a source record for each new usable call. No model call |
| `mineCalls({ limit })` | Reads each call with no `mined_at`, saves its takes as `fresh`, then sets `mined_at`. A model failure leaves the call for next time |
| `draftKept({ takeIds? })` | Writes, grades and queues drafts for `kept` takes only, then sends the approval prompt |

- Keep what works: the word-for-word check, the client-name check, grading, the TK Ong pilot rules, repeat check, stable ids, and running twice adds nothing.
- Draft from `edited_words` when present, otherwise `words`. Pass the take's `pillar` and `position_id` to the draft.
- `ACTIVE_IDENTITIES` in `lib/pipeline/draft.ts`, set to `["leon"]`. Other identities on a take are skipped with the reason "not active yet". T39 turns the rest on.
- A take marked `rerun_of` passes the repeat check for that post.

## Done when

- A `fresh`, `killed`, `used` or `retired` take gets no draft. A `kept` one gets one for LinkedIn and one for X.
- A call with no good quotes is read once, not every night.
- Every existing pipeline test still holds, moved to the function it belongs to.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
