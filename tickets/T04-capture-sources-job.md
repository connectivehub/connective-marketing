# T04: Nightly job, find new calls

**Status:** parked 25 Dec 2026, do not build. It was: open
**Needs:** T27
**Who:** Infinitary

`captureCalls` from T25, on a timer. Already on the schedule: daily, 11 PM Singapore time.

## Files

`jobs/capture-sources.ts`, `jobs/index.ts`, `tests/jobs/`.

## Build

- `since` is two days before the last good run, or seven days back on the first run. The overlap catches calls whose notes came late.
- Save who, when and the cleaned title. Never save the transcript: T06 asks for it again when it needs it.
- Counts: `found`, `saved`, `left_out`.

## Done when

- Two runs over the same notes save each call once.
- A call that finished processing a day late is still caught.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
