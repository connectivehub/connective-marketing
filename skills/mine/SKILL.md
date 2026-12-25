# Mine

Finds Leon's exact words in his calls, and keeps the good ones. The weekly batch needs one at most.

**Inputs:** his recorded calls since the last batch.
**Outputs:** `TakeBankEntry` records, status `fresh` ([the shape](../../lib/schemas/types.ts)). They stay private, never in this repo.
**Model:** cheap. Prompt: [prompts/mine-takes.md](../../prompts/mine-takes.md).

## Steps

1. Find lines spoken by Leon that hold an opinion, a story or a practical tip for SME owners.
2. Copy the words exactly. Trim filler only at the start or end; never rewrite the middle.
3. Tag topic and stance (one line: what he's for or against).
4. If a new take contradicts an older one, link it with `replaces`; the judge stage retires the old one.

## Rules

- Test: every entry's words appear word for word in its source, spoken by Leon.
- Strip anything that names or points to a client, fund, person or deal.
