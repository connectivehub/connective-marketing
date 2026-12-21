# T1: Scaffold: Next.js app, vercel.json crons, `lib/llm.ts`, CRON_SECRET check, .env.example

**Needs:** None
**Done when:** App builds; a test job route returns 200 with the secret, 401 without

## Read first

- [SPEC.md](../SPEC.md): stack, layout, jobs, schemas, env names, approval flow, error handling.
- [ARCHITECTURE.md](../ARCHITECTURE.md): the why, the rules for every identity.
- The skill file for this stage under [skills/](../skills/), if there is one.

## Rules

- No secrets in code or commits. Variable names go in `.env.example` only.
- No client names or identifying client details anywhere, including tests and fixtures.
- Nothing posts without an approved draft (`status: approved`, `approved_by` set). No flag skips this.
- Keep the change to this ticket. Add or update its test.
