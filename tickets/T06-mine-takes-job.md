# T06: Nightly job, cut the quotes

**Status:** parked 25 Dec 2026, do not build. It was: open
**Needs:** T04
**Who:** Infinitary

`mineCalls` from T25, on a timer. Already on the schedule: daily, 11:30 PM Singapore time.

## Files

`jobs/mine-takes.ts`, `jobs/index.ts`, `prompts/mine-takes.md`, `tests/jobs/`.

## Build

- At most 10 calls a run, oldest first.
- Ask the model for a `pillar` with each quote, using the four in `PILLARS`. Leave it unset when unsure.
- A quote matching one already saved, word for word, is not saved again even from another call.
- Counts: `calls_read`, `takes_saved`, `dropped`, `failed`.

## Done when

- Every saved take's words appear word for word in its call, spoken by Leon.
- A model failure on one call doesn't stop the others, and that call is tried the next night.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
