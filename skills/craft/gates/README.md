# Gates: the rules as checks

Each rule Leon has given is one row here, so a piece is checked the way code is. [core.json](core.json), [voice.json](voice.json) and [edge.json](edge.json) hold the general rules. Company rules and most test cases are kept in the private folder.

## How a post gets through

| Gate | Asks | Rules |
| --- | --- | --- |
| 1. Complete | Is everything there, in the right shape for its place? | `core.json` |
| 2. Safe | No names, no private words, labels where they're needed? | `core.json` |
| 3. True | Does every figure have a source opened in the last 21 days? | `core.json` |
| 4. Voice | Does it sound like Leon? | `voice.json` |
| 5. Edge | Sharp at the right target? | `edge.json` |
| 6. Company | Would it hurt us, or help a competitor? | private |
| 7. Fresh | Has he said it, used it, or turned it down before? | `core.json` |
| 8. Locked | Is it exactly what he approved? | [release and send](../../../SPEC.md#how-his-go-is-enforced) |

1. **`npm run week -- check <week>`** runs every code rule first, because that costs nothing.
2. **`npm run week -- judge <week>`** prints the questions left. A fresh session that didn't write the posts answers them in `judge.json`, and quotes the line that decided each one. Its answers hold only for those exact words.
3. **`check` again** joins the two and saves `report.json`, with every rule's result for every post.
4. **A failed post is rewritten twice at most.** After that it's dropped, and the week goes on without it.
5. **`npm run week -- cases`** tests the checklist itself. Run it after any change to a rule. The public cases also run on every push.

## One row

| Field | Meaning |
| --- | --- |
| `id` | Never reused. A dropped rule keeps its number |
| `gate` | `complete`, `safe`, `true`, `voice`, `edge`, `company` or `fresh` |
| `kind` | `code` if a script can decide it. Otherwise `judge`: a model that didn't write the piece answers, and quotes the line it means |
| `level` | `block` stops the piece. `warn` is shown and doesn't stop it |
| `applies` | Place, purpose and heat. `any` means all. `video`, if it is there, limits the rule to one kind of video |
| `question` | One yes or no question. **Yes always means pass.** For a judge, unsure is a no |
| `check` | For code rules: what to look for |
| `pass_example`, `fail_example` | Made up, so nobody mistakes them for his lines |
| `source`, `date` | Where the rule came from |

## Kinds of `check`

`absent` (a pattern that mustn't appear), `max_count`, `starts_lower`, `short_run` (short sentences in a row), `max_words`, `max_sentence_words`, `max_paragraph_sentences`, `wordlist`, `guardrail` (one that already exists in `lib/guardrails`), `field_in`, `field_present`, `field_max_sentences`, `batch_max` (across the week), `not_a_seed` (the piece can't be one saved line and nothing else), and `function` (a named check in [lib/week/check.ts](../../../lib/week/check.ts)).

A **seed** is a good line that isn't a post yet. Use it as an opening, or as a point inside a longer piece.

## Adding a rule

1. **Block or warn?** It blocks only if he turned something down outright, or if it's about truth, safety or the company. A preference between two good lines is a warning.
2. **One question.** If it holds an "and" that could fail by itself, split it.
3. **Add the line that caused it** to the private test cases, with the rule that should catch it.
4. **Run every approved line again.** If the new rule blocks one, the rule is wrong.

## When he turns something down

All four, the same day. Miss one and the next writer brings it back.

1. **The piece.** Mark it turned down where it is, with why, as [the work folder's page](../../../AGENTS.md#where-the-work-goes) says. It doesn't move.
2. **`decisions.md`** in the private half: what, his words, the time.
3. **A rule and a test,** as above, in the private `gates/`. If a rule already covers it, add only the test. A reason too loose to check, such as "too soft", gets a warning and not a block, whatever line 1 above says. A piece in a format the tests don't name yet, such as an article, uses the nearest one, `blog`.
4. **`past.jsonl`:** a row with the piece's id, state `rejected`, its point, and his words as `reason`. For a post dropped at his go, `release` adds it.

He turned down one line, and not the piece? Fix the line and do 2 and 3.
