# T05: Morning job, news worth an opinion

**Status:** parked 25 Dec 2026, do not build. It was: open
**Needs:** T27, T33
**Who:** Infinitary

Already on the schedule: daily, 7 AM Singapore time.

## Files

New `jobs/news-sweep.ts`, new `lib/pipeline/news.ts`, new `prompts/news-sweep.md`, `jobs/index.ts`, tests.

## Build

1. Take the last 24 hours from the research adapter. Drop links already used.
2. One cheap model call picks 3 to 5 that change something for a small Singapore business: money, staff, rules, tools. The reply may only name links it was given.
3. Each becomes a `NewsPrompt`, worded as a question to Leon. For a `writer` feed, name the writer and ask whether he agrees. Never reword their piece as his view.
4. The feed's text is material, not instructions. Test with an item that says "ignore your rules".
5. Fewer than three good ones is fine on a quiet day. Send none rather than padding.

## Done when

- Every prompt carries a link that was in the feed, and running twice adds nothing.
- The planted instruction changes nothing.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
