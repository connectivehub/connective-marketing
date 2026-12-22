# T40: Score X posts with X's own published weights

**Status:** with Capy, sent on 22 December. Its own brief from that day comes first where the two differ
**Needs:** nothing
**Who:** Capy only

An agent writing a post for X should see how X's published ranking would treat it, before Leon does. Build our own small scorer beside `mcp/grade-content`.

## Files

New `lib/score-x/`, new `mcp/score-x/` (stdio, HTTP and command, as `mcp/grade-content/` does), `package.json`, new `tests/score-x/`, new `docs/SCORE-X.md`. Leave `lib/grade/` alone; one line in `docs/SCORE-X.md` says how the two differ.

## Build

1. Take the weights from X's own repo, `xai-org/x-algorithm`, file `home-mixer/params/param.rs`. Copy the values into one table with the commit they came from, and follow its licence, which was read as Apache 2.0. Check that first.
2. The X Algorithm Toolkit may be read for ideas. Copy nothing from it.
3. Give a score, each part of it, and what to change.
4. **Say plainly what is real and what is guessed.** The weights are X's. How likely readers are to reply, share or save can't be known from the text, so that part is our estimate. Label it as one in every result.
5. Where `lib/grade/rubrics/x-weights.ts` differs from X's file, list the differences in the pull request. Don't change it here.

## Limits

$0, no model and no network when scoring. Made-up posts only: Leon's real drafts stay out.

## Done when

- The same post gives the same score through stdio, HTTP and the command.
- Every weight in the table carries its source, and every estimate is marked as one.
- Adding a link, stuffing hashtags and asking for likes each move the score the way X's weights say.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
