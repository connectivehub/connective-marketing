# The opinion map

Every quote Leon gives stays as a **take**. The takes that mean the same thing
become one **position**: what he thinks now about one subject, with the quotes
behind it. Nothing here uses real calls; the sample set is invented.

## Import

```sh
npm run opinions:import -- private/takes.json     # a JSON list of TakeBankEntry records
npm run opinions:embed-fixtures                  # not needed for real takes: the app embeds as they arrive
```

Bad entries are refused one at a time with their id and the reason, and a take
that names a client on the guardrail blocklist is refused without the name being
repeated. Importing the same file twice changes nothing.

## Search

```sh
npm run opinions:search -- "should I pay for this tool"
npm run opinions:search -- "what did he say about Notion" --pillar market --status current
```

Filters (`--pillar`, `--topic`, `--tool`, `--status`, `--from`, `--to`) come
first; then positions rank on meaning together with shared words, so an exact
tool name still counts. Each hit lists the takes behind it with their dates and
`source_ref`.

## Map

```sh
npm run opinions:map                  # writes private/opinions-map.md
npm run opinions:map -- desktop/map.md
```

A Markdown page: pillar, then position, then the quotes behind it, and a **Needs
Leon** section holding pairs that may disagree, newest first. That section only
asks: it never changes a position, and only Leon confirms what he now thinks.

## Score

```sh
npm run eval:opinions
```

One number out of 100, from the sample set only, so it needs no database:

| Part | Weight | Measured |
| --- | --- | --- |
| Search | 50 | questions whose position is in the top 3 |
| Grouping | 35 | pairwise F1 against the answer key |
| Changed minds | 15 | share of contradicting pairs that reach the review list, 0 if it holds more than 30 |

It also prints the word-overlap baseline and the holdout, and exits non-zero
below the finish line: 80 or more, at least 15 above the baseline, holdout no
more than 8 below main.

## Leaving

```sh
npm run opinions:export -- private/opinion-export
```

Takes, positions and their links as plain JSON any tool can read, and the same
files go back in with `importOpinionExport`. `/private/` is ignored by git.
