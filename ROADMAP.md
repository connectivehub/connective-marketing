# Roadmap: what's built and what isn't

**v0.3, 27 December 2026.** What to do next is in [TODO.md](TODO.md).

**In one line:** a week can be written, checked, built, approved and released. Sending works on a stand-in for Buffer and has never touched the real one.

| Piece | State | Proof |
| --- | --- | --- |
| Leon's voice, one file for each place | done, and it keeps learning from the weekly batch | `skills/produce/leon/` |
| Guardrails, the draft grader, the X scorer | done | `tests/guardrails/`, `tests/grade/`, `tests/score-x/` |
| The checklist: eight gates, a judge, a report for each post | done, and tested on lines Leon approved and turned down | [How it works](skills/craft/gates/README.md), `tests/week/rules.test.ts` |
| A week's files and frozen batch | done | `tests/week/check.test.ts` |
| Past posts, and the check against them | done. It matches on words, and the writer reads the list for meaning | `tests/week/past.test.ts` |
| Releasing and sending only what Leon approved | done, on a stand-in | `tests/week/send.test.ts` |
| Infographic video | done, built once for the trial week | `video/src/Infographic.tsx` |
| Infographic Reels, 9:16 | the first five were turned down on 28 December, and none was posted. The drawing code works. How to write one now has [rules, a check that runs, and a build brief](skills/produce/infographic-reels/SKILL.md). One has been built with them, and Leon hasn't approved it | `lib/reels/check.ts` |
| Drama video: clips, captions, end card | done | `video/src/Drama.tsx` |
| Films from a brief | The method and its checks are new on 28 December, after two shot-by-shot scripts were turned down. No film has been made with it yet. A talking-to-camera clip hasn't been tried | [The drama folder](skills/produce/drama/SKILL.md) |
| Buffer, for real | waits on [Leon's ten minutes](TODO.md#only-leon) | |
| Research: steps, templates, checks, and the list of sources | done. An AI that knew nothing about us took one topic to a view with them, twice. Its session couldn't download pages, so turning a figure into Source hasn't been tried yet | [skills/research](skills/research/SKILL.md) |
| Report exhibits | done | `scripts/render-exhibit.ts`, `tests/exhibits/` |
| Report to PDF and website | done, and live since 29 December 2026 | `scripts/build-report.ts`, `tests/report/` |
| The report | first edition [live](https://www.connective-labs.com/research/the-connective-take-2027-q1) since 29 December 2026, with nine chapters. Chapter 8 is on hold | [How it's laid out](docs/house-note/FORMAT.md) |
| The paths and their pace | agreed on 27 December. Research for each format has its steps and no pages yet. More than ten X posts a week waits on **refill** | [The paths](ARCHITECTURE.md#the-paths) |
| Hook tests: two openings of one video, and which held | built, on made-up data. No test has run | `lib/week/hooks.ts`, `tests/week/hooks.test.ts` |
| Finding small accounts' breakout posts | first run done on 1 January 2027, with Klint. Cuts, first frames and weak siblings weren't read | [skills/research/outliers.md](skills/research/outliers.md) |
| Opinion library | done on made-up data, not in the line | `npm run eval:opinions` |
| Carousel slides | done, not used by a week yet | `tests/carousel/` |
| Instagram script, caption, swipe and clean-up scripts | done, not used on a real piece yet | `tests/ig-tools/` |
| The server: jobs, bot, database, connectors | removed on 25 December | [The last version with it](https://github.com/connectivehub/connective-marketing/tree/7fee726f39b5e4cebaf6100aa218d927f4f8089f) |

## When each stage is over

| Stage | Over when |
| --- | --- |
| Trial | One week goes from files to Buffer drafts, and Leon has seen it as one message |
| Live | Four weeks go out on four goes, with no wrong post |
| Worth keeping | After eight weeks, readers have mentioned a post. If none has mentioned a drama, the dramas stop |
