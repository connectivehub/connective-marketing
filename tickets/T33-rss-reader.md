# T33: Read news and newsletters from their feeds

**Status:** removed 25 Dec 2026 with the server. It was: done (#64)
**Needs:** nothing
**Who:** Capy or Infinitary (`capy-safe`)

## Files

New `src/adapters/providers/rss/research.ts`, `src/adapters/registry.ts` (only the `rss` line), new `config/feeds.json`, `.env.example`, `package.json`, `tests/adapters/rss.test.ts`.

## Build

1. A `ResearchAdapter` named `rss` that reads RSS 2.0 and Atom. `fast-xml-parser` is allowed; nothing else new.
2. `config/feeds.json` lists public feeds: `label`, `url`, `kind` (`news` or `writer`). Private feed addresses come from `PRIVATE_FEEDS`, as comma-separated `label|url` pairs. A private address is a password: never log it, return it in an error, or commit it. **From a private feed keep only the title, link and date.** No text is saved or sent to a model, because paid newsletters such as Stratechery don't allow sharing.
3. `search` returns items newer than `sinceIso`, newest first, whose title or summary holds any word of `query`. A blank query returns all. Remove repeats by address.
4. From a public feed, keep the title, link, date and at most 300 characters of plain text. Never the whole article: the words belong to the writer.
5. `https` only, 10 second limit, 2 MB limit, at most three redirects, and never to a private network address.
6. One broken feed doesn't stop the rest; log its label. If all fail, throw a retryable `AdapterException`.

Start the list with public Singapore business and technology feeds, and the public feed of Nate B. Jones's newsletter if it has one (it also reaches Leon's Gmail, which no code reads). Open each once by hand to be sure it is real, and say so in the pull request.

## Done when

- `runResearchContract` passes with stubbed `fetch`.
- Tests cover both formats, bad XML, a too-large file, a redirect to a private address, a private feed that saves no text, and a private feed's address that appears in no output.

As written, `runResearchContract` refused a blank query and expected results in the order given, which point 3 contradicts. It now takes two named choices, `newestFirst` and `blankQueryReturnsAll`. Its defaults keep the stand-in's behaviour.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
