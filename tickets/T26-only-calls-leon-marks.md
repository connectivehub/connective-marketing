# T26: Read only the calls Leon marks

**Status:** removed 25 Dec 2026 with the server. It was: done (#62)
**Needs:** nothing
**Who:** Infinitary

Today every call is read unless its title says "off the record". Leon's calls hold client details, some under NDA, so the default has to flip: nothing is read unless he marks it.

## Files

`src/adapters/source.ts`, `src/adapters/providers/shared/notes.ts`, the Granola, Notion and fake source adapters, `lib/sources/`, `skills/capture/SKILL.md`, their tests.

## Build

1. A call is usable when its title holds `[use]`, in any letter case. "Off the record" still wins over it.
2. `SourceDoc` gains `usable: boolean`, set by each adapter from the title. Take the tag out of any title that is saved.
3. Granola's list reply carries titles, so check the title **before** asking for the transcript. An unmarked call's transcript is never downloaded. If the list reply turns out to have no title, read the note without its transcript first.
4. Rename `excludeOffRecord` to `onlyUsable` and use it everywhere calls enter.
5. The capture step refuses to start when the source is a real one and `GUARDRAIL_CLIENT_BLOCKLIST` is blank. Its message says which setting is missing.

## Done when

- An unmarked call is not saved, not read for takes, and its transcript is never requested (assert on the stubbed `fetch` calls).
- A call marked both ways is left out.
- A real source with a blank blocklist stops before any request.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
