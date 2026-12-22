# T24: Pillars, positions and the fields the flow needs

**Status:** done (#56)
**Needs:** nothing
**Who:** Infinitary

Later items all read these shapes, so they land first. Adding fields only; nothing existing changes meaning.

## Files

`lib/schemas/types.ts`, `lib/store/records.ts`, `lib/store/seed.ts`, `tests/schemas.test.ts`. Remove `lib/schemas/notion-databases.ts`, `lib/schemas/dry-run.ts`, `scripts/notion-setup.ts` and the `notion:dry-run` script.

## Build

1. `PILLARS = ["market", "organisation", "upkeep", "shop"] as const`, with a `PILLAR_NAMES` table for the wording people see. The wording is a draft, so nothing else may spell it out.
2. New optional fields:
   - `TakeBankEntry`: `pillar`, `position_id`, `edited_words` (Leon's own rewrite; `words` stays the exact quote), `rerun_of` (a HistoryPost id), `judged_on`, `judge_pass`, `judge_reason`, `shortlisted_on`.
   - `Draft`: `pillar`, `position_id`, `posted_at`, `posted_url`.
   - `StatsRecord` and `HistoryPost`: `pillar`.
3. Move `SourceRecord` into `types.ts` and give it an optional `mined_at`, set once a call has been read for takes. Without it, a call with no good quotes is read again every night.
4. New record shapes:
   - `Position`: `id`, `pillar`, `topic`, `tool?`, `view`, `owner_version?`, `sources` (list of `url`, `title`, `checked_on`), `prediction?`, `status` (`proposed`, `current`, `changed`, `retired`), `first_held`, `last_said`, `recheck_on?`, `result` (`open`, `held`, `missed`, `too_early`), `replaces?`.
   - `Anchor`: `id`, `kind` (`house_note`, `issue`, `talk`, `checklist`, `lessons`), `title`, `pillar?`, `edition?`, `published_on?`, `next_check_on?`, `url?`.
5. `RecordStore` gains `positions`, `anchors`, `prompts` (the existing `NewsPrompt`) and `reports` (`id`, `week_of`, `body`, `made_at`).

`Position` uses the same names as Capy's [opinion library](../docs/handoff/CAPY-OPINION-MAP.md), so T32 can join them. Don't touch `lib/opinions/`.

## Done when

- A test builds one of each new record, and an old take without the new fields still type-checks.
- The invented seed holds at least one take in each pillar and one `current` position.
- Nothing imports the Notion database file. The Notion **notes reader** in `src/adapters/providers/notion/` stays.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
