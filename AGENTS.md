# Agent instructions

This repository is the Connective Labs marketing pipeline. Start every job at [skills/router.md](skills/router.md) and open only the stage it names.

## Drafts are graded before they are handed back

Every draft a worker writes is graded with grade-content before it is reported done. The procedure, the tool calls and the exit codes are in [.agents/skills/grade-content/SKILL.md](.agents/skills/grade-content/SKILL.md). Follow it for `/goal` and `/swarm` jobs alike.

## Hard limits for every worker

- Draft-only. Never publish, schedule, post, send, or reply to anyone.
- Zero live vendor calls. Do not call a model provider, a social platform, Notion, Drive or any other service from a job.
- Layer 2 stays off, and `LLM_PROVIDER` stays unset, unless the owner asks for it in the job's own words.
- Never edit `positioning.md` or `profile/leon.md`.
- Do not change code under `lib/` or `mcp/` for a grading job. Documentation and skill files only, unless the job says otherwise.
