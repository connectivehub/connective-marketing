# Roadmap: what's built and what isn't

**v0.2, 2026-12-25.** What to do next is in [TODO.md](TODO.md).

**In one line:** a week can be written, checked, built and frozen. Scheduling works on a stand-in for Buffer and has never touched the real one.

| Piece | State | Proof |
| --- | --- | --- |
| Leon's voice, one file for each place | done, still being tuned with him | `skills/produce/leon/` |
| Guardrails, the draft grader, the X scorer | done | `tests/guardrails/`, `tests/grade/`, `tests/score-x/` |
| A week's files, checks and frozen batch | done | `tests/week/check.test.ts` |
| Scheduling only what Leon approved | done, on a stand-in | `tests/week/send.test.ts` |
| Infographic and drama videos | done | GitHub Actions builds the trial week |
| Muse clips from a written spec | Muse says it can. No clip made yet | [The spec format](skills/produce/muse/SKILL.md) |
| One trial week, from chapter 4 | ready to look at | [weeks/trial/w01](weeks/trial/w01/) |
| Buffer, for real | waits on [Leon's ten minutes](TODO.md#only-leon) | |
| The report | one chapter of ten is written, and Leon hasn't approved it | [docs/house-note/v0.1](docs/house-note/v0.1/) |
| Opinion library | done on made-up data, not in the line | `npm run eval:opinions` |
| Carousel slides | done, not in the trial week | `tests/carousel/` |
| The server: jobs, bot, database, connectors | removed on 25 December | [The last version with it](https://github.com/connectivehub/connective-marketing/tree/7fee726f39b5e4cebaf6100aa218d927f4f8089f) |

## When each stage is over

| Stage | Over when |
| --- | --- |
| Trial | One week goes from files to Buffer drafts, and Leon has seen it as one message |
| Live | Four weeks go out on four goes, with no wrong post |
| Worth keeping | After eight weeks, an owner or advisor has mentioned a post. If none has mentioned a drama, the dramas stop |
