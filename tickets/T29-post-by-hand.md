# T29: Copy, post, mark as posted

**Status:** parked 25 Dec 2026, do not build. It was: open
**Needs:** T13
**Who:** Infinitary

For the first two weeks Leon posts by hand. He needs a list to copy from, and the system needs to know what went out.

## Files

`app/approvals/` (a "Ready to post" part), new `app/api/approvals/posted/route.ts`, new `lib/approvals/posted.ts`, tests.

## Build

1. List `approved` drafts by channel, each with a Copy button and an Open button to that channel's own site.
2. "Posted" asks for the post's link, then: draft becomes `posted` with `posted_at` and `posted_url`; a `HistoryPost` is added with `source: "published"`; the take becomes `used`.
3. Refuse a link that isn't `https` or is on another platform's site.
4. "Posted" is only offered on an approved draft. This page never posts anything itself.

## Done when

- A posted draft appears in the history, and drafting the same thought again is refused with its link.
- A draft that isn't approved can't be marked as posted.
- Marking twice changes nothing.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
