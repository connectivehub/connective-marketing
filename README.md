# connective-marketing

The marketing system for Connective Labs. One approved report a quarter becomes one batch of posts a week, and Leon answers each batch with one word.

**Agents:** start at [AGENTS.md](AGENTS.md).

**People:** [how it works](ARCHITECTURE.md), [what's built](ROADMAP.md), [the tools](STACK.md), [what was decided](DECISIONS.md).

Nothing has been posted, and no account is connected yet.

## Run it

Node 22 or newer, then `npm ci`. The checks are `npm run typecheck` and `npm test`.

- `npm run week -- check weeks/trial/w01` checks a week and shows its batch.
- `npm run week -- build weeks/trial/w01` makes its videos. It needs a browser that Remotion can download.
- `npm run grade:cli` scores a draft: see [grade-content](docs/GRADE-CONTENT.md).
- `npm run score:cli` shows how X's ranking would weigh a post: see [score-x](docs/SCORE-X.md).

## Rules that never bend

They are in [ARCHITECTURE.md](ARCHITECTURE.md#5-rules-that-never-bend).
