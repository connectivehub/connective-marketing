# Research

Turns many sources into one Connective view on one question, with the evidence that holds it up. Use it for a chapter of the quarterly report. Use [the short form](#the-short-form) for a news week or any small topic.

**Inputs:** one question, the source list, Leon's opinions, what we've already said.
**Outputs:** an evidence page with a view at the top, ready for [the report writer](../produce/leon/platforms/report.md). Notes on what was read.
**Model:** a cheap one to fetch and sort. The best one you have for steps 5 and 6.

Everything this makes is private until Leon approves the piece it ends up in. Work in the private folder, never in this repo.

## Where the files are

Paths start at the private folder: `Connective Labs Overview/HQ - Marketing/Marketing Initiatives/Marketing System/` in the private repo connectivehub/company-os. Its `START-HERE.md` comes first.

| File | What it holds |
| --- | --- |
| `work/library/sources.md` | **The list of sources to follow,** where Singapore's figures come from, and when each source was last read |
| `work/library/reading/` | One note for each piece worth keeping |
| `work/library/x/` | What came back from [reading X](x.md), one file each time |
| `work/library/ideas.md` | Ideas that haven't found a home, and where each came from |
| `work/<edition>/research/` | One evidence page for each chapter. `START-HERE.md` says which edition is current |
| `work/library/topics/` | The evidence page for any topic that isn't a chapter |
| `work/INDEX.md` | Everything above and everything made from it, by topic. Look here before you start |
| `opinions/` | What Leon thinks, in his words |
| `decisions.md` | What he has chosen and turned down |
| `past.jsonl` | Everything already posted, and what he said on X and LinkedIn |

**Can't open the private repo?** You can still do steps 1, 3 and 4 with public sources. Mark steps 2 and 6 "not done: no private folder", and hand it over. Don't guess what Leon thinks.

## Steps

| # | Do | Write down | Finished when |
| --- | --- | --- | --- |
| 1 | **Frame it.** One question that someone running a 30-person firm here would ask, and the decision it helps with. Check `decisions.md`, `past.jsonl` and the edition's outline, which has the question each chapter answers | The question, the reader, the decision | It hasn't been answered already, and Leon hasn't turned it down |
| 2 | **Leon first.** Look in `opinions/` and his own posts in `past.jsonl` for what he has said on it. The newest wins | His words with dates, or "not voiced" | You know whether we start from his view or from nothing |
| 3 | **Read widely.** Everything new from `work/library/sources.md` since its "Last read" date, then a search for the question itself. Look for people who disagree with each other | A [source note](templates.md#source-note) for each piece that moves the question. Today's date in "Last read", only for the sources you opened | Three pieces that don't lean on each other, and one that disagrees with them |
| 4 | **Find the facts.** Singapore first: the ministry, the regulator, the trade's own body. Read the two or three main studies in full. Then search on purpose for what's against us, and count one thing ourselves, such as nine price pages read and tallied | [Claims](templates.md#claim), each marked [Source or Summary](#earning-a-source-mark) | Each figure we'd print is marked Source, the strongest case against us is written down, and our own count says how it was made |
| 5 | **Work out our view.** Close the notes. Answer the question for a small firm in Singapore, from Leon's view and the facts. Then ask what every source left out for a firm that size, because that's usually our part. Last, search once for someone who disagrees with what you wrote | [The view](templates.md#the-view) | It takes a side, somebody could argue with it, and it isn't any one source in new words |
| 6 | **Check it** against the list below | Yes or no on each line, at the foot of the evidence page | All yes, or [handed on unfinished](#when-a-check-stays-no) |
| 7 | **Hand it on** to whoever writes the chapter or post, which may be you. Leon comments on the draft. He doesn't approve lists of takes | At the foot of the evidence page: up to five positions he hasn't voiced. They go to him with the draft. They stay out of the report | The page is on `main`, and it says whether it's ready to draft from |
| 8 | **Close it.** Move leftover ideas to `work/library/ideas.md`, run `python3 work/index.py`, and [push the round](../../AGENTS.md#end-every-round-by-pushing) | | Someone else could pick it up from the files alone |

## The short form

For a news week, or a small topic for the report. About 15 web calls and one page.

- Step 3: three pieces in all, one of them disagreeing. Skip the "everything new" reading.
- Step 4: three to six figures, and one small count of our own.
- Use [the short template](templates.md#the-short-view). All eight checks still apply.

A full chapter takes about 30 to 40 web calls.

## Earning a Source mark

A tool that reads a page and answers questions about it can get a number wrong, so what it tells you is **Summary**. To turn a figure into **Source**:

1. Download the page or the PDF itself (`curl -L`, then `pdftotext` for a PDF), or open it in a browser.
2. Find the figure, and copy the sentence around it into the claim's row.
3. Note the page and the date on it. A stored copy counts, with the copy's own date.

**The page won't open?** Look for the same study on its author's or publisher's own site. Still nothing? The figure stays Summary, and it isn't printed.

**Your session can't download anything?** Try one page before you start step 4. If it's refused, don't hunt for copies: leave every figure Summary, copy the sentence your tool quoted, and put "needs a session that can download" in the status line.

## When a check stays no

Checks 1, 6 and 8 are absolute: stop until they're yes. For the others, try once more, then hand the page on with its status line saying what's missing, such as **"View done. Four figures need opening."** An honest gap is fine. A yes that isn't true is the one real failure.

## Words, ideas and facts

- **Ideas** are worked through until they're our own view, in our own words, with our own examples.
- **Never carried over:** a sentence, the structure of someone's piece, or a name they coined for something.
- **Figures, study findings and quotes** always link to the source we opened. A quote is exact.
- **What a source sells** goes in one clause where it's first named.
- **Paid and private writing** never goes in this repo. No point of ours rests on it.
- **A post on X** shows what somebody said. It never proves a fact.

## X

Reading X is a job of its own, so whichever AI is good at it can do it: [x.md](x.md) has what goes in, what comes back and how to check it. [STACK.md](../../STACK.md#who-does-what-today) says who does it today, and `work/library/sources.md` has the people to read. When nobody can, [use the other way](x.md#nobody-can-open-x). A topic never waits for X.

## Checks before drafting

1. Does the view agree with what Leon has said? If he hasn't said it, is it marked? (step 2)
2. Do at least two sources that don't lean on each other support the part of the view that's ours, and not only a nearby point? Is there something of ours too? (step 3)
3. Is every figure we'd print marked Source, with the page, its date and the day we opened it? (step 4)
4. Is the best case against us written fairly? (step 4)
5. Would a firm of 30 people do something different on Monday because of it? (step 5)
6. Is it free of anyone's sentences, structure and coined names? (step 5)
7. Is it new? Search the web once for the view in plain words and open the two or three closest results, because titles don't show it. Look in `past.jsonl`. Write down the search. If one already says it, find another angle and search again. (step 5)
8. Does it pass [the reader test](../judge/SKILL.md#the-reader-test), and does it avoid what Leon has turned down? (step 1)

## Adding a source

Add a row to `work/library/sources.md`: who, where, what they're good for, what they sell or stand to gain, how to open it. Read one piece and write a note before you call it followed. News feeds that a machine can read also go in [config/feeds.json](../../config/feeds.json).
