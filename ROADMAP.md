# Roadmap: what's built and what isn't

Checked piece by piece against the code on 22 December 2026, at `d2bafe4`, plus Capy's first piece (#41). What to build next is in [TODO.md](TODO.md).

**In one line:** the parts work on their own, in tests, with made-up data. Nothing joins them into a week, nothing is saved, and no real account is connected.

| | Pieces |
| --- | --- |
| **Done** | 11 |
| **Half done** | 9 |
| **Missing** | 13 |

**Proof:** `npm test` ran 970 tests: 959 passed, 5 were skipped, and 6 carousel tests couldn't run on that computer because it has no Chromium. They pass in the checks on GitHub, which install it. No test has ever called a real service.

## Done

| Piece | Proof | Ticket |
| --- | --- | --- |
| App, timed job routes and their secret | `tests/job-route.test.ts`, `tests/cron-auth.test.ts` | [T01](tickets/T01-scaffold.md) |
| One socket for every outside tool, with stand-ins | `tests/adapters/` | [T01b](tickets/T01b-adapters.md) |
| Record shapes | `tests/schemas.test.ts` | [T02](tickets/T02-notion-databases-and-types.md) |
| Skill files, character bibles and their loader | `tests/skills/loader.test.ts` | [T03](tickets/T03-skill-files.md) |
| Guardrails: client names, banned words, lengths, TK Ong's limits | `tests/guardrails.test.ts`, `tests/guardrails/` | [T07](tickets/T07-guardrails-library.md) |
| Draft grader, as a command and for agents | `tests/grade/`, 50 scored sample posts | [guide](docs/GRADE-CONTENT.md) |
| Carousel slides as pictures, on a computer | `tests/carousel/` | [T09](tickets/T09-carousel-html-template-and-render-script.md) |
| Approvals page for drafts | `tests/approvals-api.test.ts`, `tests/approvals-page.test.ts` | [T14](tickets/T14-approvals-page-and-approval-api.md) |
| Repeat check against past posts | `tests/history/repeat-check.test.ts` | [T19](tickets/T19-repeat-check.md) |
| Read-only status for other agents | `tests/status-api.test.ts` | [T21](tickets/T21-status-api.md) |
| Everyday and judging models behind one call | `tests/adapters/llm-providers.test.ts` | [Wave 3A brief](docs/handoff/WAVE-3A-BRIEF.md) |

## Half done

| Piece | Works in tests | Missing | Ticket |
| --- | --- | --- | --- |
| Reading calls | Granola and Notion readers | It reads every call, and no job runs it | [T26](tickets/T26-only-calls-leon-marks.md), [T04](tickets/T04-capture-sources-job.md) |
| Cutting quotes and drafting | Exact quotes, drafts, grading | It drafts before Leon picks, and no job runs it | [T25](tickets/T25-draft-only-what-leon-kept.md), [T06](tickets/T06-mine-takes-job.md), [T13](tickets/T13-produce-drafts-job.md) |
| Picking takes | Keep and Kill in Telegram | Edit, and takes on the page | [T28](tickets/T28-edit-and-pick.md) |
| Telegram bot | Buttons, approvals, voice notes on stand-ins | A real bot | [T22](tickets/T22-telegram-approvals.md) |
| Past posts | Import from our own layout | Reading LinkedIn, X and Meta exports | [T18](tickets/T18-history-import.md) |
| Monday report | The sums and the layout | The job, and results by pillar | [T17](tickets/T17-weekly-report-job.md) |
| Carousels | Drawing slides | Writing them, and drawing on Vercel | [T35](tickets/T35-storyboards.md) |
| Voice | ElevenLabs adapter | Anything that uses it | [T11](tickets/T11-elevenlabs-voice-job.md) |
| Opinion library | Made-up sample set and answer key, piece 1 of 7 | The library itself. Capy is on it | [T31](tickets/T31-opinion-map.md) |

## Missing

| Piece | Why it matters | Ticket |
| --- | --- | --- |
| A store that lasts | A restart clears everything and shows made-up records | [T23](tickets/T23-a-store-that-lasts.md) |
| Pillars and positions on records | Nothing can be sorted or counted by pillar | [T24](tickets/T24-pillars-and-positions.md) |
| A way to run jobs, with alerts | Six are on the schedule and all answer "not built" | [T27](tickets/T27-job-runner.md) |
| Weekly judging | Nobody ranks the takes | [T08](tickets/T08-judge-week-job.md) |
| Posting by hand, and marking it | The system can't learn what went out | [T29](tickets/T29-post-by-hand.md) |
| Results | Nothing to learn from | [T16](tickets/T16-stats-pull-job.md) |
| Joining the opinion library up | His opinions sit in calls | [T32](tickets/T32-join-the-opinion-library.md) |
| News, and his answers to it | No outside prompts for opinions | [T33](tickets/T33-rss-reader.md), [T05](tickets/T05-news-sweep-job.md), [T20](tickets/T20-news-interview.md) |
| Voice notes to text | Only a stand-in writes them down | [T34](tickets/T34-voice-notes-to-text.md) |
| Rehearsal and go-live checks | No proof the line joins up | [T30](tickets/T30-rehearse-a-week.md), [T38](tickets/T38-go-live.md) |
| Photos and a place for files | Needed before a scheduler can post pictures | [T10](tickets/T10-stock-photo-picker-with-credit.md), [T37](tickets/T37-keep-pictures-and-video.md) |
| Scheduler and GroundLevel issue | After two weeks by hand | [T15](tickets/T15-publish-queue-job.md), [T36](tickets/T36-groundlevel-issue.md) |
| Video, and turning on the other identities | Tactics, for later | [T12](tickets/T12-heygen-avatar-job.md), [T39](tickets/T39-turn-on-an-identity.md) |

## The order, and when each part is over

| Part | Over when |
| --- | --- |
| 1. Make it remember and run | A record saved today is there tomorrow, and a job run is logged |
| 2. Join the weekly line | `npm run rehearse:week` passes, then two real weeks of Leon's LinkedIn and X posts go out by hand with no repeats |
| 3. Opinions and news | Leon has kept or dropped every proposed position, and one news answer a week becomes a post |
| 4. After two weeks by hand | The Monday report arrives with real numbers, and 14 days of approved posts are waiting |
| 5. Tactics at the edges | Each one is judged after eight weeks and dropped if it stays flat |

The first house note waits for none of this. Leon and Claude Duet can finish it by hand.
