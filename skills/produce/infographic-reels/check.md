# The check: is it still a slice of the report?

Two halves. A script answers what can be counted. Somebody who didn't write the Reel answers the rest. Both run on the storyboard, before anything is built.

## What a script can answer

```
node scripts/reel.ts <piece>/storyboard.json
node scripts/reel.ts questions
```

It needs Node 22.18 or later, and nothing installed. The limits are at the top of [check.ts](../../../lib/reels/check.ts), and the format is written out there too.

| Rule | Turned down when | Why |
| --- | --- | --- |
| `open_question` | The answer comes before 40% of the way in | A finding at second 0 leaves nothing to stay for |
| `term_late` | A term or a definition shows up before second 3 | It reads as a lesson |
| `opening` | One picture for the first three seconds | That's when people leave |
| `hook_line` | More than 18 words, or later than second 2 | Curiosity matters more than length, and it still has to start at once |
| `layouts` | Fewer than three ways of framing it, or one that fills over half | A page with moving parts is still a page |
| `pace` | Nothing new for 3 seconds, or 5 while the picture keeps moving | |
| `sound` | It's silent | Instagram [says](platforms.md#what-the-platforms-say) it shows muted Reels to fewer people |
| `speech` | More words than fit in the time | |
| `few_words` | Over 12 words on screen at once | Instagram says the same of Reels that are mostly text |
| `ending` | More than a second of logo card, or no last picture | |
| `own_opening` | The hook holds the page's own first figure | |
| `point`, `rivals`, `figures`, `beats` | The card, the rival hooks, the sources or the timing have holes | |
| `length` | Outside 15 to 60 seconds. A warning only | The studies disagree |

## What only a reader can answer

A fresh AI session or a person, who hasn't seen the report. **Give them the first three seconds alone, and take questions 1 and 2 before showing the rest.** Yes means pass, unsure is a no, and each answer quotes the beat that decided it.

1. **The stranger.** After three seconds, can you say who this is about, and one thing you'd have to stay to find out?
2. **The thing.** Is the main picture an object, a place or a person, and not a chart, a label or a sentence?
3. **The cover-up.** With every word hidden, can you still tell what happened?
4. **The turn.** Is there a moment when something you expected turns out otherwise? Which second?
5. **The payoff.** Does the end answer the question from the start, with nothing promised and left out?
6. **The send.** Name one person you'd send this to, and what you'd write with it.
7. **The manners.** Is it free of fear, of blame for owners or staff, of a sales line, and of "it's not this, it's that"?

Then one for somebody who *has* the report open:

8. **The scissors.** Could this have been made by cutting the page into slides? Same order, same headline, same figure first, same chart? **Yes to that is a no here.**

Any no in 1, 2, 6 or 8 means a new hook or a new card. The others can be fixed in the storyboard.

## Tested on 28 December 2026

On real videos, from their first frames and timings. The cases are in the private half, `work/library/formats/infographic-reels-cases/`, and the script reads that file as it is.

| | Script | Reader's questions |
| --- | --- | --- |
| **The five Reels Leon turned down** | All five fail, on the same six rules each: answer at second 0, term first, one layout, too many words, silent, logo card. They were run without our paperwork rules, so those didn't decide it | All five fail 1, 6 and 8. Four fail 2. The one about a guest list has a real thing in it, and gave its answer away |
| **Five that did well** for other people, with 6,600 to 56,500 likes | All five pass on what was seen. **None was seen whole by whoever ran the test,** so the rules about the answer, the frames and the ending come back "not seen" for them | All five pass 1 and 2 |
| **Four weak ones** by the same three people, with 49 to 3,600 likes | Three fail. **One passes,** because its opening was fine and its subject was narrow | Question 6 catches that one |

**Read this with care.** Whoever wrote the rules also logged the videos and answered the questions, so it isn't an independent test. The rules were written with these videos in mind. The real test is the first ten of ours. Change a limit when our own numbers say so, run the cases again, and write down why in the commit.

**Voice, silence and logo cards are easy to fix without fixing the Reel.** Add a voice to a sliced page and drop its logo, and it still fails on the answer, the term and the layouts. Keep it that way when you change a rule.
