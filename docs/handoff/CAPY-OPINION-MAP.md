# Capy goal: Leon's opinion map

**For:** Capy AI, as one Captain goal. **Models:** `particle-1` only, $0 spend. **Data:** made-up samples only.

This page is everything the goal needs. It is separate from the other work in this repo: every new file sits in its own folder, so it can run beside other tickets without conflicts.

## What to build

Leon says the same opinion many ways, on many calls. Build a small library that keeps each quote, groups quotes that mean the same thing into one **position**, and finds the right position when someone asks in different words.

- A **take** is one exact quote from Leon. The format exists: `TakeBankEntry` in [lib/schemas/types.ts](../../lib/schemas/types.ts).
- A **position** is what he thinks now about one subject, with the takes behind it.

## Finish line

One number from one command:

```
npm run eval:opinions
```

| Part of the score | Weight | How it is measured on the sample set |
| --- | --- | --- |
| Search | 50 | Share of questions whose correct position is in the top 3 |
| Grouping | 35 | Pairwise F1: do two takes land together exactly when the answer key says so |
| Changed minds | 15 | Share of the contradicting pairs in the key that reach the review list, scored 0 if the list holds more than 30 pairs |

**Done when all of these hold on `main`:**

1. The score is **80 or more** out of 100, and at least **15 points above the baseline**, which is plain word overlap with the existing `textSimilarity`.
2. The holdout score is no more than **8 points** below the main score.
3. `npm run typecheck`, `npm test` and `npm run build` pass, and no test touches the network.
4. Two runs give the same score.
5. All seven pieces below are merged, each through its own pull request.

If the score stalls below 80 after three honest attempts, stop and report the best score, what was tried and what you think is holding it back. Do not lower the bar or change the sample set.

## Hard limits

- **Never use real data.** No real call, transcript, client, or quote of Leon's. Do not ask for any, and do not connect to Granola, Notion, Gmail, Drive or any other account. Real opinions are imported later, somewhere else.
- **$0.** If a step needs a paid model, paid compute or billed machine time, stop and raise it.
- **No outside service at run time.** The language model that measures meaning runs on the machine itself.
- **Stay in your lane.** New code goes in `lib/opinions/`, `scripts/opinions/` and `tests/opinions/`. The only shared files you may touch are `package.json`, `package-lock.json`, `.gitignore` and `docs/OPINIONS.md`. Do not edit `lib/schemas/`, `lib/pipeline/`, `lib/store/`, `positioning.md` or `profile/leon.md`.
- **No publishing.** Nothing here posts, sends or schedules.
- Follow [AGENTS.md](../../AGENTS.md).

## Pieces

One pull request each, in this order. Pieces 2 and 3 can run side by side, and so can 5 and 6. Everything else waits for the one before it.

### 1. Sample set and answer key

Write it first and freeze it. **After this merges, no later piece may edit these files.**

In `tests/opinions/fixtures/`:

- `takes.json`: 120 made-up takes in the `TakeBankEntry` shape, with `source_ref` values like `sample-call-01`. Short spoken lines about running a small Singapore business and choosing tools. At least 12 in Chinese or mixed English and Chinese.
- `key.json`: which position each take belongs to. 24 positions, with 3 to 7 takes each, plus 10 takes that belong to none. It also lists 10 pairs where a later take contradicts an earlier one on the same subject.
- `questions.json`: 48 questions, 2 per position, worded the way a shop owner would ask.
- `split.json`: 30% of positions and their takes and questions marked `holdout`, chosen by a fixed rule.

A test checks the counts, that ids are unique, that each take matches `TakeBankEntry`, and that **no two takes in the same position score 0.6 or more on `textSimilarity`**. The takes must mean the same thing in different words, or word overlap would win and the test would prove nothing.

The shape, for one position:

```json
[
  { "id": "take-s001", "words": "If the tool saves nobody an hour, why am I paying for it?", "speaker": "Leon", "date": "2026-11-03", "source_ref": "sample-call-01", "source_type": "call", "topic": "software cost", "stance": "Against tools that save no time.", "heat": 6, "status": "fresh", "identities": ["leon"] },
  { "id": "take-s002", "words": "Show me the hours back first, then we talk about the monthly fee.", "speaker": "Leon", "date": "2026-11-19", "source_ref": "sample-call-04", "source_type": "call", "topic": "subscriptions", "stance": "Time saved comes before price.", "heat": 5, "status": "fresh", "identities": ["leon", "tk_ong"] }
]
```

If `TakeBankEntry` on `main` has gained a field such as `categories`, include it.

### 2. Store

`lib/opinions/types.ts` and `lib/opinions/store.ts`.

- An `OpinionStore` interface, and one implementation on a local SQLite file through `@libsql/client` with a `file:` address. No account, server or key is needed, and none may be created. The finished library will run on Turso, which speaks the same SQL, so the address must be the only thing that changes. Nothing outside `store.ts` may know which database it is.
- `takes`: the `TakeBankEntry` fields as they are. Fields the store does not know are kept in a JSON column, never dropped.
- `positions`: `id`, `pillar` (`market`, `organisation`, `upkeep`, `shop` or empty), `topic`, `tool?`, `view`, `owner_version?`, `status` (`proposed`, `current`, `changed`, `retired`), `first_held`, `last_said`, `recheck_on?`, `replaces?`.
- `position_takes`: which takes sit behind which position, with a closeness score.
- `vectors`: one row per take or position, with the model name and size beside it, so a change of model is noticed.
- New positions are always `proposed`. Only Leon makes one `current`, and that step is not part of this goal.

Done when: saving twice adds nothing twice, unknown fields survive a round trip, and a fresh file sets itself up.

### 3. Meaning

`lib/opinions/embed/`, with one `Embedder` interface: a list of texts in, a list of number vectors out.

- `fake.ts`: fixed output with no download, for unit tests.
- `local.ts`: `@huggingface/transformers` running `Xenova/multilingual-e5-small` on the machine. That model expects `query: ` in front of questions and `passage: ` in front of takes. Load it only when it is asked for, so the app and the tests never download it.
- `scripts/opinions/embed-fixtures.ts`: makes vectors for the sample set and saves them to `tests/opinions/fixtures/vectors.json`, rounded to 5 decimals. The scoring reads this file, so tests need no download.

If the package will not install or the model will not run in your machine, stop and report the exact error. Do not switch to a paid service.

Done when: the vectors file covers every take and question, and unit tests pass offline.

### 4. Import and export

`lib/opinions/import.ts`, `lib/opinions/export.ts`, `npm run opinions:import -- <file.json>` and `npm run opinions:export -- <folder>`.

- Reads a JSON list in the `TakeBankEntry` shape, with optional `pillar` and `tool` on each entry.
- Bad entries are refused one by one, with the entry's id and the reason. The good ones still go in.
- Uses the existing `checkClientName` from `lib/guardrails` and refuses any take that names a client on the blocklist. The message gives the id and never the name.
- Importing the same file twice changes nothing.
- **Export** writes takes, positions and their links as plain JSON files that any other tool can read. Turso is free today and may not stay so, so leaving must be easy. Vectors are left out, since they can be made again.
- Add `/private/` to `.gitignore`. Real files will sit there and must never be committed.

Done when: tests cover a good file, a mixed file, a repeat import, a blocked name, and an export that imports into an empty file with nothing lost.

### 5. Grouping

`lib/opinions/group.ts`.

- Puts each new take under the closest position, or proposes a new one when nothing is close enough. The cut-off is one named constant.
- Fixed order and tie-breaks, so the same input always gives the same groups.
- Never merges two positions Leon has marked `current`.
- A **review list** of pairs on the same subject that may disagree, newest first, each with a plain reason. It only asks. It never changes a position.

Tune on the main split only. Look at the holdout once, at the end.

### 6. Search

`lib/opinions/search.ts` and `npm run opinions:search -- "should I pay for this tool"`.

- Filters first: pillar, topic, tool, status, dates.
- Then ranks by meaning together with shared words, so an exact tool name still counts.
- Returns positions with the takes behind them, each with its date and `source_ref`.

### 7. Score, map and guide

- `scripts/opinions/eval.ts` as `npm run eval:opinions`: prints the score, its three parts, the baseline and the holdout, and exits with an error below the finish line.
- `npm run opinions:map`: writes a Markdown page listing pillar, then position, then the quotes behind it, with a **Needs Leon** section for the review list. Output goes to `/private/` by default.
- `docs/OPINIONS.md`: how to import, search, map and score, in under a page.

## Playing fair

- No special cases for sample ids, sample words or sample questions.
- Do not edit the frozen files, the weights or the finish line.
- Report the score after every merged piece from piece 5 on, main and holdout both.

## After this goal

Not for Capy. Infinitary connects the finished library to the main run and to the Turso database, once Leon has signed in there. The real opinions are then imported on Leon's side, and only Leon confirms a position.

## Why real calls stay out

Leon's calls hold client details, some under NDA. Capy lists `particle-1` as a model without zero data retention, so anything sent to it may be kept. Made-up samples prove the same thing without that risk.

## Kickoff text for Leon

Paste this into a Captain:

```
/goal Build Leon's opinion map in connectivehub/connective-marketing. Follow docs/handoff/CAPY-OPINION-MAP.md on main exactly.
Metric: the score printed by `npm run eval:opinions`, from the word-overlap baseline to 80 or more, with every item under "Finish line" met.
Limits: particle-1 only, $0 spend, made-up sample data only, no outside accounts. One small pull request per piece, in the order given, merged only when CI is green.
Start with piece 1. Stop and ask me if anything would cost money or need real data.
```
