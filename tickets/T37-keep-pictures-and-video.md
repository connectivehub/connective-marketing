# T37: A place for pictures and video

**Status:** parked 25 Dec 2026, do not build. It was: open
**Needs:** T23, and the storage choice in STACK.md
**Who:** Infinitary

A scheduler fetches pictures from a plain web address, so files need one.

## Files

New `src/adapters/providers/<tool>/asset-store.ts`, `src/adapters/registry.ts`, `.env.example`, `STACK.md`, tests.

## Build

- The chosen tool behind `AssetStoreAdapter`: `put` and `getPublicUrl`. Same path twice replaces, never duplicates.
- Addresses can't be guessed. Only approved drafts' files get one that works without signing in.
- Save an `Asset` record for each file, with its credit and whether AI made it. Rename `drive_file_id` to `file_id`, since the tool may not be Drive.

## Done when

- `runAssetStoreContract` passes with stubbed `fetch`.
- A file from a draft that isn't approved has no open address.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
