# T10: Stock photos with credit

**Status:** removed 25 Dec 2026 with the server. It was: done (#60)
**Needs:** nothing
**Who:** Capy or Infinitary (`capy-safe`)

## Files

New `src/adapters/providers/unsplash/image.ts` and `src/adapters/providers/pexels/image.ts`, `src/adapters/registry.ts` (only the `IMAGE_PROVIDER` part), `tests/adapters/`.

## Build

- Image adapters that answer `kind: "stock"` with one photo for a few words: upright, at least 1080 pixels wide, with the photographer's name in `credit`.
- Read each service's current rules first. Unsplash asks for a download notice and a link to the photographer; do what it asks.
- Any other `kind` is refused as `unsupported`.
- Return the picture as data, because the slide template refuses outside addresses.

## Done when

- `runImageContract` passes with stubbed `fetch` for both.
- No result comes back without a credit.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
