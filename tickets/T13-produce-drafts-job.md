# T13: Write the drafts once Leon has picked

**Status:** parked 25 Dec 2026, do not build. It was: half: writing and grading work; nothing starts them
**Needs:** T08, T28
**Who:** Infinitary

## Files

New `jobs/produce-drafts.ts`, `jobs/index.ts`, `vercel.json`, the approvals and Telegram routes, tests.

## Build

1. The job runs `draftKept` from T25.
2. It starts two ways: right after Leon answers the last take on the short list, and every morning at 8 AM Singapore time (`0 0 * * *`) for anything left over. Start the first with Next's `after()`, so his tap is answered at once.
3. One approval message for the batch, not one per take.
4. One draft per active identity and channel, inside the length limits in `lib/guardrails/config.ts`.
5. If a draft fails grading, try once more with the grader's `fixes` in the prompt. If it fails again, save it as `failed` with the reason.

## Done when

- Keeping three takes and killing five gives one message with six drafts, LinkedIn and X for each.
- No draft exists while a short list is half answered, until the morning run.
- Two starts at once write each draft once.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
