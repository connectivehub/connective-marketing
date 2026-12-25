# T16: Collect the results

**Status:** parked 25 Dec 2026, do not build. It was: open
**Needs:** T29
**Who:** Infinitary

Two steps. Merge the first by itself; the second waits for T15.

## Files

`app/approvals/` (Posted list), new `src/adapters/providers/manual/analytics.ts`, later `src/adapters/providers/buffer/analytics.ts`, `jobs/stats-pull.ts`, `src/adapters/registry.ts`, tests.

## Build

**Step 1, typed in.** Each posted draft gets a small form: impressions, reactions, comments, shares, saves, followers. Any box may be blank. Blank goes in `missing`, never as 0. Saves a `StatsRecord` with `source: "manual"`. Also one box a week for first calls with owners and what sent them, saved as `inbound_leads`, because that is the number [positioning.md](../positioning.md) counts.

**Step 2, automatic.** A Buffer analytics adapter behind the same interface, run daily at 6 AM Singapore time (already on the schedule). Read Buffer's current API pages first. If it doesn't give post results on our plan, stop and say so in the ticket.

## Done when

- One record per post per day, and a second run or a second save that day updates it.
- A blank box is reported as missing in the weekly report.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
