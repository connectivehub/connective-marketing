# T35: Storyboards and carousels

**Status:** parked 25 Dec 2026, do not build. It was: half: the slide renderer works on a computer; nothing writes the slides
**Needs:** T13, T10
**Who:** Infinitary

The step between a pillar and Instagram: one take becomes six slides.

## Files

New `lib/pipeline/storyboard.ts`, new `prompts/storyboard.md`, `lib/carousel/`, new `src/adapters/providers/html-chromium/image.ts`, `app/approvals/`, tests.

## Build

1. From a kept take, write six slides in the shape `Draft.slides` already has: hook, three or four points, one thing to do, and an ending that asks the reader to send it to someone. Save it as `format: "carousel"`.
2. Check every word against the grader and guardrails, slides included.
3. Leon sees the slides as pictures before he approves. A slide whose text doesn't fit goes back for shorter words, once.
4. Drawing on Vercel needs a smaller browser than Playwright brings. Use `playwright-core` with `@sparticuz/chromium` there, and keep today's way on a computer and in tests.
5. Only for identities in `ACTIVE_IDENTITIES`.

## Done when

- One made-up take gives six 1080 x 1350 pictures and a caption, waiting for approval.
- A slide naming a blocklisted client stops the draft.
- The Vercel way gives pictures of the same size as the computer way.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
