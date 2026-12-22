---
name: grade-content
description: Grade every marketing draft with the grade-content MCP tool or CLI, fix hard fails and ranked fixes until the draft passes, and stay draft-only with no live vendor calls. Use for any /goal or /swarm job that writes a post.
---

# Grade content

Grade-content scores a draft before a person reads it. In this job it runs deterministic Layer 1 only: no model, no network call, no publishing. Read [docs/GRADE-CONTENT.md](../../../docs/GRADE-CONTENT.md) if a field or code is unclear.

## Setup

- The grader runs from the repository root after `npm ci` (Node 22 or later, dev dependencies included).
- Leave `LLM_PROVIDER` unset. Do not pass `--layer2` and do not set `layer2: true`.

## 1. Grade every draft

Use the MCP tool first:

- Start the server with command `npm`, args `run --silent grade:mcp:stdio`.
- Call `grade_batch` with `{ "items": [draft, ...] }` (1 to 200 drafts). Each draft needs `text`, `platform` and `identity`. Add `postDate`, `history`, `links` and `bio` when the draft has them.

If the MCP tool is not available, use the CLI instead: write the drafts to `draft.json` as an array or `{ "items": [...] }`, then run `npm run --silent grade:cli -- draft.json`.

### TK Ong drafts

Every `tk_ong` draft is a pilot draft. Set these fields on the draft itself, for MCP and CLI alike. The `--rubric` flag would put every other identity in the batch on the pilot rubric too.

- `rubric`: `"tk-ong-pilot-1"`. The `default` rubric does not hold policy or divisive posts.
- `bio`: the page bio the job gives. If it gives none, use the "Bio promise (draft)" in [bible.md](../../../skills/produce/tk-ong/bible.md) followed by `TK Ong is a fictional character.`
- `isPolicyPost`: `true` when the post gives a view or a claim on a government or agency rule, scheme, tax, levy, grant or subsidy, or the job calls it a policy post. The grader knows only a few policy words, so do not wait for it to notice. Paying CPF on time, or a shop's own "no deposit, no order", is not policy.
- `isDivisive`: `true` when the take is meant to split readers: the job calls it divisive, or it comes from the bible's "Blind spots" or [divisive-takes](../../../skills/judge/divisive-takes/SKILL.md). The grader cannot tell from the wording.

## 2. Read the exit code (CLI)

- `0`: every draft passed Layer 1. The `/goal` check passes.
- `1`: at least one draft has a hard fail. The `/goal` check fails.
- `2`: invalid input, usage or configuration. Fix the input and grade again. Do not report a pass.

The MCP result carries the same JSON. Read `layer1.passed`, `layer1.score`, `layer1.hardFails` and `layer1.fixes`.

## 3. Treat hard fails as blocking

A draft with any entry in `layer1.hardFails` has `layer1.score` 0 and `passed` false. It is blocking. Fix every hard fail before anything else. Never score it, rank it or ship it as a near-pass.

Do not edit your way past these two TK Ong hard fails:

- `blocked_category`: the pilot holds policy and divisive posts until Leon approves that category. If the job asked for that topic or take, fix the other hard fails, report the draft as held and leave it out of section 4. Its exit code stays `1`. Never drop a flag or swap words to get past the block. If the policy or divisive content was your own addition, take it out, set the flags to match the new text and grade again. A shop rule flagged only for the word "policy" is a false positive: word it "My policy is ..." or "my rule" ([which wording passes](../../../docs/GRADE-CONTENT.md#layer-1)).
- `tk_ong_bio` on a bio the job gave: report it. Do not reword the page bio to pass.

## 4. Iterate on ranked fixes, deterministically

Repeat until `layer1.passed` is true and `layer1.score` reaches the threshold the job names:

1. Take `layer1.fixes` in the order returned, sorted by `priority` (1 clears a hard fail, 2 is a large gain, 3 a small one). Ties keep the order returned.
2. Apply each fix to the draft text, one at a time, in that order. Do not add new claims, sources, names or numbers to satisfy a fix.
3. Grade the revised draft again with the same call as step 1.

Stop after three rounds that do not raise the score. Report the draft as not passing, with its last result.

If the job names no threshold, a draft passes when `layer1.passed` is true and no priority 1 fix remains.

## 5. Stay draft-only

- Write drafts only to the files the job names, never to a publishing queue.
- Make no live vendor calls: no model provider, social platform, Notion, Drive, scheduler or email. Layer 1 makes none, so do not add a call.
- Do not publish, schedule, post, send or reply, even when a draft passes.
- Never edit `positioning.md` or `profile/leon.md`.

## Report

Give the exit code or `layer1.passed`, the final `layer1.score`, and any hard fail that remains. Name the files graded. For TK Ong drafts, also give the rubric, the flags set on each draft, and whether the bio came from the job or the bible. List held drafts apart from failed ones.
