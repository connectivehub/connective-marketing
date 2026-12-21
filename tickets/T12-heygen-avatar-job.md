# T12: HeyGen avatar job

**Needs:** T11
**Done when:** Makes an MP4 from a sample MP3

## Read first

- [SPEC.md](../SPEC.md): stack, layout, jobs, schemas, env names, approval flow, error handling.
- [ARCHITECTURE.md](../ARCHITECTURE.md): the why, the rules for every identity.
- The skill file for this stage under [skills/](../skills/), if there is one.

## Rules

- No secrets in code or commits. Variable names go in `.env.example` only.
- No client names or identifying client details anywhere, including tests and fixtures.
- Nothing posts without an approved draft (`status: approved`, `approved_by` set). No flag skips this.
- Keep the change to this ticket. Add or update its test.
