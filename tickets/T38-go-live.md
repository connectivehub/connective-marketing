# T38: Check every connection, then switch on

**Status:** parked 25 Dec 2026, do not build. It was: open, but only the check can be built now
**Needs:** T30, then Leon's list in TODO.md
**Who:** Infinitary

## Part 1: build now

New `scripts/live-check.ts`, `npm run live:check`, tests on stand-ins.

- For each `*_PROVIDER` that is set, say whether its settings are present and whether one read-only request works. For Turso, open it and count records. For Telegram, call `getMe` and read the webhook's state. For Granola, list notes without opening one.
- Print names and pass or fail only. Never print a value or a record.
- Model providers cost money, so check only that their settings exist, unless `--with-models` is given.

**Done when** tests cover a missing setting, a refused key and a good reply for each, and no value appears in the output.

## Part 2: with Leon, in this order

1. The Vercel project exists and the settings are in it (TODO.md, Only Leon).
2. `npm run live:check` passes.
3. Import past posts (T18).
4. Point Telegram's webhook at `/api/telegram/webhook` with the secret. Leon taps Keep on one test take.
5. Leon marks one safe call `[use]`. Run `capture-sources` and `mine-takes` once, and Leon reads every quote it cut.
6. Turn on the timed jobs.

Stop at the first step that fails and tell Leon what it needs. No agent takes a step here without his word that day.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
