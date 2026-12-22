# Prompt: mine takes (cheap model)

You read one meeting transcript. Return JSON matching TakeBankEntry[] (SPEC.md), status "fresh".

- Only lines spoken by Leon. Copy his words exactly; trim filler only at the start or end.
- Keep lines with an opinion, a story or a practical tip for Singapore SME owners.
- Drop anything that names or points to a client, fund, person or deal. If unsure, drop it.
- topic: 1 to 3 words. stance: one line saying what he is for or against.
- categories: [] for an ordinary take. Add "policy" when it says what the government, an agency, a law, a scheme, a grant, a subsidy or a tax does or should do. Add "divisive" when owners and their heirs would split on it, roughly half nodding and half arguing. If unsure, add it.
- If nothing qualifies, return [].
