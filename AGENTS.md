# Start here

Every agent reads this page first. It says where each fact lives and how work gets picked up. The repo is the one home: Claude Docs, Notion pages and chats link here and don't repeat what is here. What is on `main` is current.

## Asked to "read the to-dos" or to build

Open [TODO.md](TODO.md) and follow it. It is short on purpose.

## Asked to make a week of posts

Follow [ARCHITECTURE.md](ARCHITECTURE.md#4-a-week), with the files in [SPEC.md](SPEC.md#a-week).

## Asked to write, judge or grade content

Open [skills/router.md](skills/router.md) and open only the stage it names.

## Where things live

| Question | Home |
| --- | --- |
| Who we're for and what marketing must achieve | [positioning.md](positioning.md) |
| What Leon believes, and how he talks | [profile/leon.md](profile/leon.md) |
| How content flows, the rhythm and the pillars | [ARCHITECTURE.md](ARCHITECTURE.md) |
| Which tool does which job today, and what would make us switch | [STACK.md](STACK.md) |
| What was chosen, when, and what replaced it | [DECISIONS.md](DECISIONS.md) |
| What is built, half built or missing | [ROADMAP.md](ROADMAP.md) |
| What to build next, and what waits on Leon | [TODO.md](TODO.md) |
| The files of a week, the commands, and how approval is enforced | [SPEC.md](SPEC.md) |
| Posts Leon has approved | [posts/](posts/) |
| What every post has to pass | [skills/craft/gates/README.md](skills/craft/gates/README.md) |
| How to write a spec for Muse | [skills/produce/muse/SKILL.md](skills/produce/muse/SKILL.md) |
| The first design, parked | [tickets/](tickets/) |
| Setting names (never values) | [.env.example](.env.example) |
| How the quarterly house note is laid out | [docs/house-note/FORMAT.md](docs/house-note/FORMAT.md) |
| The report's outline, positions and fact checks (v0.1) | [docs/house-note/v0.1/](docs/house-note/v0.1/) |
| One topic worked from start to end | [docs/samples/end-to-end/](docs/samples/end-to-end/) |
| How to write for each identity | [skills/](skills/) |
| How Leon sounds in the report, the blog, LinkedIn and X | [skills/produce/leon/language.md](skills/produce/leon/language.md), then one file in `skills/produce/leon/platforms/` |
| How a draft is scored | [docs/GRADE-CONTENT.md](docs/GRADE-CONTENT.md) |
| How X's ranking would weigh a post | [docs/SCORE-X.md](docs/SCORE-X.md) |

## Keeping it one home

- **A fact has one file.** Anywhere else, link to it. If you find a copy, replace the copy with a link.
- **A tool changed?** Edit its row in STACK.md and add a line to DECISIONS.md.
- **Two pages disagree?** The home in the table above wins. Fix the other page in the same pull request.
- **You disagree with a choice?** Propose it as a pull request to the page that holds it. Don't start a second page.
- **Keepers:** Kenji keeps STACK.md. Leon settles positioning.md and profile/leon.md, so never edit those two unless he asks.

## Limits for every agent

- Draft only. Nothing is scheduled without Leon's go on that exact batch. Only `week -- release` writes to `posts/`, and only the Post action sends it. Never post, send, or reply to anyone.
- No live calls from a test. Only the Post action talks to Buffer.
- Spend nothing. No paid model, service or compute without Leon's word.
- Every line passes [the reader test](skills/judge/SKILL.md#the-reader-test) before it goes in this repo, which is public. If you're not sure, leave it out and say so.
- Drafts, briefs, scripts and reasons never go in this repo. They live in the private folder. If you can open Connective's private repo, there's a copy in its Marketing System folder, and START-HERE.md there says what's decided and what's open.
- No client names or details that point to one, in code, tests, samples, pull requests or logs. No secrets either: names go in `.env.example`, values never.
- A scripted story or a character never claims to be real. [The rule](ARCHITECTURE.md#5-rules-that-never-bend).

## Drafts are graded before they are handed back

Every draft a worker writes is graded with grade-content before it is reported done. The procedure, the tool calls and the exit codes are in [.agents/skills/grade-content/SKILL.md](.agents/skills/grade-content/SKILL.md). Follow it for `/goal` and `/swarm` jobs alike.

For a grading job, do not change code under `lib/` or `mcp/` for one: documentation and skill files only, unless the job says otherwise.
