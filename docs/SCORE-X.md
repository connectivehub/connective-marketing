# score-x

Scores an X post or thread the way X's own home mixer weighs one: **Σ weight × chance**, with the parts and what to change. It only scores: it never writes, schedules or publishes a post. It runs on your own computer, is not deployed, and calls no model and no network when scoring.

How it differs from [grade-content](GRADE-CONTENT.md): grade-content checks a draft against our own rules and passes or fails it, while score-x only estimates how X's ranking would weigh it.

The scoring code is in `lib/score-x/`; the three entry points in `mcp/score-x/` are thin wrappers around it and return the same JSON for the same post.

## Run it

From the repository root, after `npm ci`:

```bash
# Command line: a file, or JSON on stdin
npm run --silent score:cli -- private/draft.json     # {"text": "..."} or {"posts": ["...", "..."]}
npm run --silent score:cli -- --weights

# MCP over stdio. Keep --silent, or npm's banner lands in the protocol stream.
npm run --silent score:mcp:stdio

# MCP over Streamable HTTP at http://127.0.0.1:3940/mcp
npm run score:mcp:http -- --port 3940
```

The command exits `0` when it scored and `2` on invalid input or usage.

The HTTP server follows the same rules on who may call it as [grade-content's](GRADE-CONTENT.md#run-it), with `SCORE_MCP_TOKEN` as its token.

## Tools

| Tool | Input | Result |
| --- | --- | --- |
| `score_post` | `text`, or `posts` (a thread of up to 50, in order), and `hasMedia` | the score and what made it |
| `score_weights` | nothing | X's weights, where they came from, and our guesses at the chances |

A result holds `score` on a 0 to 100 dial, the `weightedSum` behind it, one row per action with X's weight, our estimated chance and the contribution, the `features` read from the words, and up to three `fixes`, each with the draft it produces.

## What is real and what is guessed

**The weights are X's.** `lib/score-x/weights.ts` is generated from **xai-org/x-algorithm**, `home-mixer/params/param.rs`, at commit `706805e`, Apache 2.0: see [the notice](../lib/score-x/NOTICE.md). `npm run score:sync-weights` rewrites it from upstream when X changes a weight. X's file holds more weights than the 16 kept here, for dwell time and video among them.

**The chances are ours.** X publishes no chance that a given draft is liked, replied to or reported, so every one is an assumption worked out from the text, written down in `CHANCE_MODEL` in `lib/score-x/score.ts` and `irritation` in `lib/score-x/features.ts`. Every result says they are estimates.

## How a link, hashtags and asking for likes move it

| Change | Score | Why |
| --- | --- | --- |
| Adding a link | Up a little | X weighs opening a link and publishes no penalty for carrying one. The words in the address are not read as words in the post |
| Stuffing hashtags | Down sharply | No published weight mentions hashtags. We guess they raise the complaints X weighs heavily against a post |
| Asking for likes | Down | A like weighs little (0.708). We guess the ask also raises those complaints (-31.2 to -234) |

## What it cannot know

- who will see the post, or how the follower graph and past engagement move it
- how the account itself is weighed, or what X's reports and mutes say about it
- video and image retention, dwell time, or anything the text does not show
- timing, competition for the slot, or which candidates it is ranked against
- whether a claim is true

So read the score as "which of these things is this draft good at", not as a forecast. Each fix is rescored before it is offered.

The same post gets the same score every time: no model, no network, no clock, no randomness.
