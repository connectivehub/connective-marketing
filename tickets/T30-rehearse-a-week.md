# T30: Rehearse a whole week

**Status:** parked 25 Dec 2026, do not build. It was: open
**Needs:** T17
**Who:** Infinitary

One command that proves the line is joined from end to end, before any real account is connected.

## Files

New `scripts/rehearse-week.ts`, `tests/rehearsal.test.ts`, `package.json`, made-up calls in `tests/fixtures/rehearsal/`.

## Build

`npm run rehearse:week` runs the real job functions in order on a temporary database file, with stand-in services and fixed replies: find calls, cut quotes, judge, Keep some and Kill some, draft, approve, mark as posted, type in results, report. It prints one line per step with its counts, and stops with an error at the first step that hands nothing on.

Include one unmarked call, one off-the-record call, one quote naming a blocklisted client, one repeat of a past post and one draft that fails grading. All five must be stopped at the right step.

## Done when

- The command passes with no network and no keys, and so does the same run as a test.
- Breaking any one join, such as drafting `fresh` takes, makes it fail. Show this in the pull request.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
