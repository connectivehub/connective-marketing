# T01: App, timed jobs and the secret check

**Status:** removed 25 Dec 2026 with the server. It was: done (#10)
**Needs:** nothing
**Who:** closed

## Proof

`tests/job-route.test.ts` and `tests/cron-auth.test.ts`: a job route answers 200 with the secret and 401 without. `npm run build` passes.

## Left

Nothing.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
