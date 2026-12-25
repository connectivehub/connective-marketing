# T27: One way to run every job

**Status:** parked 25 Dec 2026, do not build. It was: open
**Needs:** T23
**Who:** Infinitary

Six timed jobs are scheduled and only a test job exists. Give them one wrapper, so each job is a short function.

## Files

`jobs/index.ts`, new `lib/jobs/run.ts` and `lib/jobs/retry.ts`, `app/api/jobs/[job]/route.ts`, `lib/store/records.ts`, `lib/status/queries.ts`, tests.

## Build

1. `runJob(name, work)` saves a `JobRun` when it starts and again when it ends. `result` gains `running`, and `finished_at` becomes optional.
2. If the same job started less than 10 minutes ago and hasn't ended, answer 409 and do nothing.
3. `work` returns counts, such as `{ saved: 3, skipped: 1 }`. The route returns them, and the status API shows the last run of each job.
4. On failure: save the error, answer 500, and post one line to `ALERT_WEBHOOK_URL` when it is set. The line names the job and the error code. It never holds a transcript, a key or a client name.
5. `withRetry` tries three times, waiting 1 then 4 seconds, and only for an `AdapterException` marked `retryable`.
6. Set the route's `maxDuration` to 300 seconds. A job that may run longer does a fixed number of records and leaves the rest for the next run.

## Done when

- A good run, a failing run and an overlapping run each leave the right `JobRun`.
- A test plants a secret-looking value in an error and finds it nowhere in the alert or the logs.
- A job that isn't built still answers 501.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
