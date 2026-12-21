# T22: Telegram approvals bot

**Needs:** T14, T20
**Done when:** Its acceptance test passes

## Acceptance test

telegram: A Keep tap sets the take to kept; a message from any other chat ID changes nothing; a voice note is saved as text in the Take Bank

## Notes

Reuse one of Leon's existing bots (TODO: confirm which). Webhook at `app/api/telegram/`, checked with `TELEGRAM_WEBHOOK_SECRET`. Buttons: Keep, Kill (asks a reason), Edit; news options as buttons; Approve all and per-draft Reject. Voice notes are transcribed and saved in Leon's words.

## Read first

- [SPEC.md](../SPEC.md): stack, layout, jobs, schemas, env names, approval flow, error handling.
- [ARCHITECTURE.md](../ARCHITECTURE.md): the why, the rules for every identity.
- The skill file for this stage under [skills/](../skills/), if there is one.

## Rules

- No secrets in code or commits. Variable names go in `.env.example` only.
- No client names or identifying client details anywhere, including tests and fixtures.
- Nothing posts without an approved draft (`status: approved`, `approved_by` set). No flag skips this.
- Keep the change to this ticket. Add or update its test.
