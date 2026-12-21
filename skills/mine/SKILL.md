# Mine

Cuts Leon's exact words out of sources into the Take Bank. Job: `mine-takes` (daily 23:30 SGT).

**Inputs:** new Source records; Leon's answers to news prompts.
**Outputs:** TakeBankEntry rows, status `fresh` (schema in SPEC.md).
**Model:** cheap. Prompt: [prompts/mine-takes.md](../../prompts/mine-takes.md).

## Steps

1. Find lines spoken by Leon that hold an opinion, a story or a practical tip for SME owners.
2. Copy the words exactly. Trim filler only at the start or end; never rewrite the middle.
3. Tag topic and stance (one line: what he's for or against).
4. If a new take contradicts an older one, link it with `replaces`; the judge stage retires the old one.

## Rules

- Test: every entry's words appear word for word in its source, spoken by Leon.
- Strip anything that names or points to a client, fund, person or deal.
