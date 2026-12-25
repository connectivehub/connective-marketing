# T15: The scheduler

**Status:** parked 25 Dec 2026, do not build. It was: open, starts after two weeks of posting by hand
**Needs:** T29, T37
**Who:** Infinitary

## Files

New `src/adapters/providers/buffer/publisher.ts`, new `jobs/publish-queue.ts`, `jobs/index.ts`, `vercel.json`, `src/adapters/registry.ts`, tests.

## Build

1. Read Buffer's current API pages first. If new accounts can't get a key, or a channel we need is missing, stop and write that in this ticket.
2. A `PublisherAdapter` named `buffer`. `idempotencyKey` is the draft id.
3. The job takes `approved` drafts with `approved_by` set and nothing else. Check again right before sending, and run the guardrails again on the exact text.
4. Spread posts over the next 14 days, at most one a day on each channel, from a small table of times in one file.
5. Set the platform's AI label when `ai_label_required` is true. If the scheduler can't set it, hand the post to Leon instead.
6. X replies are never queued.
7. A post that went out is written to the history, as T29 does by hand.
8. A `PUBLISHING_PAUSED` setting stops everything at once. It starts as `true`.

## Done when

- A draft that isn't approved is refused. An approved one gets a scheduler id.
- Two runs schedule each post once.
- With the pause on, nothing is sent.
- A text changed after approval is refused.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
