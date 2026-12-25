# Gates: the rules as checks

Each rule Leon has given is one row here, so a piece is checked the way code is. [voice.json](voice.json) and [edge.json](edge.json) hold the general rules. Company rules and the test cases are kept in the private folder.

## One row

| Field | Meaning |
| --- | --- |
| `id` | Never reused. A dropped rule keeps its number |
| `gate` | `voice`, `edge` or `company` |
| `kind` | `code` if a script can decide it. Otherwise `judge`: a model that didn't write the piece answers, and quotes the line it means |
| `level` | `block` stops the piece. `warn` is shown and doesn't stop it |
| `applies` | Place, purpose and heat. `any` means all |
| `question` | One yes or no question. **Yes always means pass.** For a judge, unsure is a no |
| `check` | For code rules: what to look for |
| `pass_example`, `fail_example` | Made up, so nobody mistakes them for his lines |
| `source`, `date` | Where the rule came from |

## Kinds of `check`

`absent` (a pattern that mustn't appear), `max_count`, `starts_lower`, `short_run` (short sentences in a row), `max_words`, `max_sentence_words`, `max_paragraph_sentences`, `wordlist`, `guardrail` (one that already exists in `lib/guardrails`), `field_in`, `field_present`, `field_max_sentences`, `batch_max` (across the week), and `not_a_seed` (the piece can't be one saved line and nothing else).

A **seed** is a good line that isn't a post yet. Use it as an opening, or as a point inside a longer piece.

## Adding a rule

1. **Block or warn?** It blocks only if he turned something down outright, or if it's about truth, safety or the company. A preference between two good lines is a warning.
2. **One question.** If it holds an "and" that could fail by itself, split it.
3. **Add the line that caused it** to the private test cases, with the rule that should catch it.
4. **Run every approved line again.** If the new rule blocks one, the rule is wrong.
