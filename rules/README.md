# The checklist

Every post passes every rule here before Leon sees it, like code before it's merged. `npm run week -- check <folder>` runs it and saves `report.json`, with a result for each rule.

## Eight gates, in order

| Gate | Asks |
| --- | --- |
| 1 `complete` | Is every part there? |
| 2 `safe` | No client, contact detail, false claim about a story, or missing label? |
| 3 `true` | Is every figure sourced and checked lately? |
| 4 `voice` | Does it sound like Leon? |
| 5 `edge` | Is the heat right, with proof and a reply ready? |
| 6 `interest` | Would he be fine with a client, a competitor and a journalist reading it? |
| 7 `fresh` | Has he said it before, or turned it down? |
| 8 `locked` | Are these the exact words and video he approved? Checked at release, and again before sending |

One failure blocks the post. The writer gets two rewrites, and then the post is dropped from the week.

## Two kinds of rule

- **`code`** runs first and costs nothing. It's a pattern in the row, or a function under the same id in `lib/week/check.ts`.
- **`judge`** is a yes or no question. `npm run week -- judge <folder>` prints the questions for **a fresh session that didn't write the post**. It answers yes, no or unsure, and copies the line that decided it. Its answers go in `judge.json`. Unsure is a fail, and so is a quote that isn't in the post. If a word changes, the judge reads it again.

## A rule

```json
{ "id": "voice.em-dash", "gate": "voice", "kind": "code", "applies": { "channel": ["x"] }, "question": "Is it free of em dashes?", "pass": [], "fail": [], "source": "Leon's own picks", "date": "2026-12-25", "forbid": ["\u2014"] }
```

- **Yes always means it passes.** The id starts with its gate, and never changes.
- `applies` can limit it by `channel`, `purpose` or `heat`. Leave out what doesn't limit it.
- A code rule can use `forbid` and `require` (patterns, any case), `max_chars`, `max_paragraphs`, `max_sentences_per_paragraph` and `max_words_per_sentence`.
- Rules that show strategy, a client or a line he turned down go in the private folder's `rules/`, in the same format.

## Testing the checklist

`cases/` holds lines he approved, which must pass, and lines he turned down, which must fail on the right rule. The tests run the code rules on them. `npm run week -- cases` adds the private ones.

**When he turns something down for a new reason, add a rule and a case.** A note isn't enough.
