# T08: Weekly job, find the week's best takes

**Status:** parked 25 Dec 2026, do not build. It was: open
**Needs:** T06
**Who:** Infinitary

Ranks the week's quotes and sends Leon a short list. Already on the schedule: Sunday, 8 PM Singapore time. The rules are in [skills/judge/SKILL.md](../skills/judge/SKILL.md).

## Files

New `lib/pipeline/judge.ts`, `jobs/judge-week.ts`, `jobs/index.ts`, `prompts/heat-check.md`, tests.

## Build

1. **Gather** `fresh` takes with no `judged_on`, newest first, at most 40.
2. **Free checks first**, no model: client names, guardrails, each identity's "never says" list, the repeat check. A take that fails gets `judge_pass: false` with the reason and never reaches the model.
3. **One model call** with `tier: "judge"`, holding the takes, positioning.md, the profile and the active identities' bibles. The reply gives `id`, `heat` 0 to 10, `pass`, `reason`, `identities` and `pillar` for each. Check it: every id must be one that was sent, once. Anything else is thrown away and noted.
4. **Positioning:** only lines marked Agreed or Said in positioning.md can fail a take. A clash with a Notes or Guess line is written in the reason and doesn't fail it.
5. **Short list:** the hottest passes, `SHORTLIST_SIZE = 8`. If there are fewer, fill up with older passes Leon hasn't answered, then past top posts as planned re-runs. Say where each came from.
6. **Send** one Keep, Kill, Edit message per take, and set `shortlisted_on`.
7. At most two model calls a week, counting the retry.

Whether the judging model is the Anthropic API or Claude Duet is still Leon's choice (STACK.md). The adapter hides it, so build and test on the stand-in.

## Done when

- A take holding a "never says" phrase fails with that reason, and no model saw it.
- A made-up id in the model's reply changes nothing.
- A week with three good takes still sends eight, each labelled with its source.
- Running it twice on one Sunday sends nothing twice.

Rules for every item: [TODO.md](../TODO.md#rules-for-every-item).
