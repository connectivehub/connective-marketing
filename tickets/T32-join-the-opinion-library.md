# T32: Join the opinion library to the system

**Status:** parked 25 Dec 2026, do not build. It was: open
**Needs:** T23, T31
**Who:** Infinitary

## Files

New `lib/pipeline/positions.ts`, `jobs/mine-takes.ts`, `lib/pipeline/judge.ts`, `app/approvals/` (a Positions part), new `scripts/opinions/sync.ts`, tests. Change `lib/opinions/` only to fix a fault.

## Build

1. **One home for takes:** the `records` table holds them. The library's own copy is an index, rebuilt from it at any time with `npm run opinions:sync`.
2. After new takes are saved, add them to the library, group them, and save new groups as `Position` records marked `proposed`.
3. On the page, Leon keeps a proposed position (it becomes `current`), edits its wording, or drops it. Only he can. Changing a current one marks the old `changed` and links the new one to it.
4. The library misses some contradictions today (7.5 of 15 points in its own score), so also show Leon the closest older takes beside each new position. When a new take seems to contradict a current position, show the two side by side and ask. Never change it alone.
5. The weekly judge sees the current positions. A take gets its `position_id` when it backs one.
6. `npm run opinions:import -- <file>` loads the opinions Leon has already marked, from `/private/`.

**Measure first:** the language model that compares meanings may be too large or slow for a Vercel job. Try it, and write the size and time in the pull request. If it doesn't fit, run the sync on a computer or as a timed GitHub job instead, and note which in STACK.md.

## Done when

- Deleting the index and running the sync gives the same positions.
- No code path makes a position `current` without Leon's action.
- A contradiction in the sample data reaches the page.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
