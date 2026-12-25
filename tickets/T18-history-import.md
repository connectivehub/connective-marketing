# T18: Bring in past posts

**Status:** parked 25 Dec 2026, do not build. It was: half: the importer works on our own CSV and JSON layout, not on the files LinkedIn, X or Meta give
**Needs:** T23
**Who:** Capy or Infinitary (`capy-safe`)

The repeat check only works if it knows what was already posted. The core is in `lib/history/import.ts` and tested. What's missing is reading the real export files.

## Files

New `lib/history/formats/` with `linkedin.ts`, `x.ts`, `meta.ts`, `substack.ts`; new `scripts/history-import.ts`; `package.json`; `tests/history/`.

## Build

1. Each format turns one platform's export into rows for `importHistory`. Look up the platform's current export layout in its own help pages first, and say in the pull request which page you used.
2. Exports have no `summary` or `topic`. Use the first 200 characters for `summary` and leave `topic` as `unsorted`. Don't call a model.
3. `npm run history:import -- <file> --from linkedin --identity leon`, with `--dry-run` to print counts and save nothing.
4. Skip reposts with no words of their own, and say how many were skipped.
5. The command never prints a post's text.

Fixtures are made up, five posts each. Real exports stay in `/private/` and are never committed or shown to Capy.

## Done when

- Each fixture imports, and importing it twice adds nothing.
- An export with columns nobody expected stops with a message naming the missing column.
- A draft repeating an imported post is refused with that post's link.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
