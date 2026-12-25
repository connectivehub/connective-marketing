# T28: Pick and edit takes, on the phone or the page

**Status:** parked 25 Dec 2026, do not build. It was: half: Keep and Kill work in Telegram; Edit answers "not available yet" and the page shows drafts only
**Needs:** T23
**Who:** Infinitary

## Files

`src/adapters/providers/telegram/approval.ts`, `lib/approvals/`, `app/approvals/`, new `app/api/approvals/takes/route.ts`, tests.

## Build

1. **Edit a take in Telegram.** The Edit button sends the take back and asks for a typed reply, the way a kill reason works today. His reply is saved as `edited_words` and the take becomes `kept`. `words` never changes.
2. **Takes on the page.** Above the drafts, list shortlisted takes, hottest first, with Keep, Kill (optional reason) and Edit. Each shows its pillar, heat, reason and where it came from.
3. **Edit a draft on the page** before approving. Saving grades it again. If it fails, show why and keep it a draft.
4. One set of rules: Telegram and the page call the same functions in `lib/approvals/`.
5. The page stays readable on a phone, and follows the style already in `app/approvals/styles.ts`. Icons over explanations.

## Done when

- An edit from either place gives the same saved record.
- Someone other than Leon can't approve, or edit a take.
- An edited draft that names a blocklisted client can't be approved.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
