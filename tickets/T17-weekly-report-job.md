# T17: Monday report

**Status:** parked 25 Dec 2026, do not build. It was: half: the report is worked out and laid out in `lib/analytics/weekly-report.ts`; no job makes it and it doesn't count by pillar
**Needs:** T16 step 1
**Who:** Infinitary

Already on the schedule: Monday, 8 AM Singapore time.

## Files

`lib/analytics/weekly-report.ts`, `jobs/weekly-report.ts`, `jobs/index.ts`, new `app/approvals/report/page.tsx`, `src/adapters/approval.ts` and its adapters, tests.

## Build

1. Turn stored `StatsRecord` rows into the report's input. Group by pillar as well as by account.
2. Open with three lines: first calls with owners this week, the best post, and what needs Leon.
3. List positions whose `recheck_on` has passed, and house note predictions due to be marked held, missed or too early.
4. Save it in `reports` and show it on a page behind the same key as approvals.
5. Give the approval adapter an optional `notify(text)`. Telegram sends the three lines and no more.
6. The "less than 14 days queued" flag only shows once a scheduler is in use.

## Done when

- A made-up week gives the right totals by pillar and by account.
- A week with no numbers says so, and doesn't report zeros.
- Running it twice on one Monday sends one message.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
