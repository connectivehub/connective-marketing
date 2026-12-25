# T20: Leon answers the news in one tap

**Status:** parked 25 Dec 2026, do not build. It was: half: Telegram can show options and read a tap; the answer is thrown away
**Needs:** T05, T28, T34
**Who:** Infinitary

## Files

`lib/pipeline/news.ts`, `lib/approvals/telegram-webhook.ts`, new `prompts/news-interview.md`, tests.

## Build

1. For each prompt, write 3 or 4 short opinions he could hold, from his profile and current positions. They must disagree with each other.
2. Send them as buttons with the question and the link.
3. He taps one, types his own, or sends a voice note. A tap asks once, "Send it as is, or type it your way?"
4. Save his answer as a take: `source_type: "news_answer"`, status `kept`, since he has already picked it. It then follows the same road as any other take.
5. Options he didn't pick are never saved as takes or posted.
6. A prompt nobody answers in three days becomes `skipped`.

## Done when

- Only his chosen or typed words reach the take list.
- A second tap on the same prompt changes nothing.
- An answer goes through the repeat and client-name checks before drafting.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
