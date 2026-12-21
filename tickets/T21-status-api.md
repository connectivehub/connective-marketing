# T21: Read-only status API

**Needs:** T2, T14
**Done when:** Its acceptance test passes

## Acceptance test

status API: No key or a wrong key gets 401; a valid key gets data; no route accepts POST, PUT or DELETE; responses hold no blocklisted client name

## Read first

- [SPEC.md](../SPEC.md): stack, layout, jobs, schemas, env names, approval flow, error handling.
- [ARCHITECTURE.md](../ARCHITECTURE.md): the why, the rules for every identity.
- The skill file for this stage under [skills/](../skills/), if there is one.

## Rules

- No secrets in code or commits. Variable names go in `.env.example` only.
- No client names or identifying client details anywhere, including tests and fixtures.
- Nothing posts without an approved draft (`status: approved`, `approved_by` set). No flag skips this.
- Keep the change to this ticket. Add or update its test.
