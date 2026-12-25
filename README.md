# connective-marketing

The marketing system for Connective Labs. One approved report a quarter becomes one batch of posts a week, and Leon answers each batch with one word.

**Agents:** start at [AGENTS.md](AGENTS.md).

**People:** [how it works](ARCHITECTURE.md), [what's built](ROADMAP.md), [the tools](STACK.md), [what was decided](DECISIONS.md).

Nothing has been posted, and no account is connected yet.

## Run it

Node 22 or newer, then `npm ci`. The checks are `npm run typecheck` and `npm test`.

- `npm run week -- check <folder>` checks a week and shows its batch. All the commands are in [SPEC.md](SPEC.md#commands).
- `npm run grade:cli` scores a draft: see [grade-content](docs/GRADE-CONTENT.md).
- `npm run score:cli` shows how X's ranking would weigh a post: see [score-x](docs/SCORE-X.md).

## Rules that never bend

They are in [ARCHITECTURE.md](ARCHITECTURE.md#5-rules-that-never-bend).
