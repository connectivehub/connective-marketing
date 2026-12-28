# connective-marketing

The marketing system for Connective Labs. Research becomes one approved report a quarter, the report feeds one batch a week of posts, videos and articles, and Leon answers each batch with one word.

This is the public half: how we work, and what's been approved. Sources, drafts and reasons are in a private repo, connectivehub/company-os.

**Agents:** start at [AGENTS.md](AGENTS.md).

**People:** [how it works](ARCHITECTURE.md), [what's built](ROADMAP.md), [the tools](STACK.md), [what was decided](DECISIONS.md).

As of 28 December 2026, nothing has been posted yet. Only the Connective Labs Instagram is connected in Buffer (draft Reels may load before Leon's go; nothing schedules without it).

## Run it

Node 22 or newer, then `npm ci`. Building a video also needs Chromium and ffmpeg. The checks are `npm run typecheck` and `npm test`.

- `npm run week -- check <folder>` checks a week and shows its batch. All the commands are in [SPEC.md](SPEC.md#commands).
- `npm run grade:cli` scores a draft: see [grade-content](docs/GRADE-CONTENT.md).
- `npm run score:cli` shows how X's ranking would weigh a post: see [score-x](docs/SCORE-X.md).

## Rules that never bend

They are in [ARCHITECTURE.md](ARCHITECTURE.md#5-rules-that-never-bend).
