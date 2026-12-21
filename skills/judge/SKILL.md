# Judge

Decides which takes are worth Leon's time. Job: `judge-week` (Sunday 20:00 SGT). One Opus session a week, together with final video scripts.

**Inputs:** fresh takes; [profile/leon.md](../../profile/leon.md); the character bibles under [produce/](../produce/).
**Outputs:** heat score 0 to 10, pass or fail, one-line reason; a shortlist in the Notion approvals view.
**Model:** Opus. Prompt: [prompts/heat-check.md](../../prompts/heat-check.md).

## Checks, in order

1. **Heat check:** passes only with a real Singapore detail plus a stance someone could disagree with.
2. **Profile check:** fails anything that clashes with `profile/leon.md` (values, no-go topics, voice). While the profile is empty, use Leon's draft column in the bible and flag it.
3. **Bible check:** a draft that breaks a "never says" line or argues against a hard opinion of its identity is sent back.

## After Leon decides

- Keep → status `kept`, goes to produce.
- Kill → status `killed` with his reason. The reason becomes a suggested line for `profile/leon.md`, added only when Leon confirms.
- A take replaced by a newer view → `retired`.
