# score-x

Scores an X post or thread the way X's own home mixer weighs one: **Σ weight ×
chance**, with the parts and the top fixes.

```sh
npm run --silent score:cli -- private/draft.json     # {"text": "..."} or {"posts": ["...", "..."]}
npm run --silent score:mcp:stdio                     # MCP over stdio: score_post, score_weights
```

`score_post` takes `text`, `posts` (a thread, in order) and `hasMedia`. It
returns the score on a 0–100 dial, the weighted sum behind it, one row per
action with X's weight, our estimated chance and the contribution, the features
that fed those chances, and up to three fixes with the draft each one produces.

## Where the weights come from

`lib/score-x/weights.ts` is generated from **xai-org/x-algorithm**,
`home-mixer/params/param.rs`, at commit `706805e`, Apache 2.0 — see
`lib/score-x/NOTICE.md`. `npm run score:sync-weights` rewrites it from upstream
when X changes a weight.

## What it cannot know

The weights are X's; **the chances are ours**. X publishes no chance that a
given draft is liked, replied to or reported, so every one here is an assumption
worked out from the text, written down in `CHANCE_MODEL` in
`lib/score-x/score.ts`, and labelled an estimate in every answer.

It has no idea:

- who will see the post, or how the follower graph and past engagement move it
- how the account itself is weighed, or what X's reports and mutes say about it
- video and image retention, dwell time, or anything the text does not show
- timing, competition for the slot, or which candidates it is ranked against
- whether a claim is true

So read the score as "which of these things is this draft good at", not as a
forecast. The fixes are the honest part: each one is rescored before it is
offered, and the number moves for a reason the parts can name.

## Determinism

Same draft, same score, every time: no model, no network, no clock, no
randomness. Nothing is posted anywhere.
