# connective-marketing

The marketing system for Connective Labs: one pipeline that turns Leon's own words from calls into posts for three identities, with Leon approving every batch before anything goes out.

**Agents:** start at [AGENTS.md](AGENTS.md). **Building?** Read [TODO.md](TODO.md).

**People:** [the picture](docs/flow/content-flow.html), [what's built](ROADMAP.md), [the tools](STACK.md), [what was decided](DECISIONS.md).

Nothing is deployed, no accounts are connected, and nothing has been posted.

## Run it

Node 22 or newer. `npm ci`, then `npm run dev`. The checks are `npm run typecheck`, `npm test` and `npm run build`.

- `npx vitest run tests/pipeline` runs call notes through to drafts, on invented calls.
- `npm run grade:cli` scores a draft: see [grade-content](docs/GRADE-CONTENT.md).
- `npm run score:cli` shows how X's ranking would weigh a post: see [score-x](docs/SCORE-X.md).
- `npm run render:carousel` draws the sample slides.

## Identities

| Identity | Accounts | Format |
| --- | --- | --- |
| Leon | LinkedIn, X | Written posts in his own words; X replies drafted, he sends them |
| Connective Labs | Instagram, Facebook, YouTube Shorts | Clips in Leon's labelled voice clone |
| TK Ong, page Kopi and Cashflow (working names) | Instagram, Threads, Facebook, X | Carousels, Reels, tips; an openly cartoon character with a designed voice |

## Rules that never bend

- Leon approves every post. No setting skips approval.
- No client names or identifying client details anywhere, including tests.
- No fake people passed off as real. TK Ong is a fictional character, labelled as one in his bio; he never claims real qualifications, clients or results.
- Realistic AI voice or video carries the platform's AI label.
- No secrets in the repo.
- Opus only for the weekly heat check and final scripts; cheap models for everything else, apart from drafting when `SONNET_MODEL_NAME` names a model for it.
