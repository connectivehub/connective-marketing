# Charts for the report

Use this for every exhibit in a report chapter. On 27 December Leon said that he was "reading smoothly and then i read the graph and i get totally confused as to what its trying to explain", and asked for charts that "show the important, not just display the data". So a chart has one job: to be understood in five seconds by somebody in the middle of a paragraph.

## First, does it need a chart?

1. **Write the point as a sentence.** If the sentence does the job, keep the sentence and drop the chart. Two numbers are a sentence.
2. **A list of verdicts, jobs or examples is a table,** and the table goes in the text.
3. **Draw it only when seeing the gap beats reading it:** a pile past a limit, one part that never moved, four squares in a hundred.

**One picture for each idea, across the whole report.** List what every exhibit says in a sentence. If two sentences could swap places, one exhibit goes. Leon, 27 December: the graphics "mostly represent AI cuts some work but not all work. and it repeats and repeats in different ways". One exhibit a chapter is usually plenty, and none is fine.

**Consultants draw how a firm works, and not only numbers.** Who asks whom, where work stops, what each record says, what to do by which date. Look there first. Deloitte draws the same team before and after, and Accenture sorts work on a two-by-two. [14][15]

## Then make it explain itself

1. **Lead in.** The sentence before it says what to look at: "Follow the orange block. It's the drive." [11]
2. **Draw the comparison itself,** and not only the numbers behind it. If the point is "it won't last as long as a lease", draw the lease. [12]
3. **One thing in orange,** and it's the thing in the title. Readers take away whatever stands out the most, even when the caption says something else. [12]
4. **Say it on the chart.** One plain line under the row that matters. Readers prefer charts with more words on them to charts with fewer. [13]
5. **Use things people can count or feel:** a square for each proposal, a hundred squares for a hundred firms, a strip of time.
6. **Go on from it.** The sentence after it says what it means for the firm in the chapter.

**The five-second test.** Show only the chart to somebody who hasn't read the chapter. Ask what it says. If they describe the chart and not the point, redraw it or drop it. Do this with a reader who has no context, a fresh agent if nobody is around, and ask what they had to read twice.

**The order people read in.** Title first, then whatever stands out most, then down and to the right. [16] So the title says the point, the one orange thing proves it, and the last line says what follows. In a two-by-two, what matters sits **top right** and both arrows rise towards it. Never highlight the top left: Leon has "almost never seen top left quadrant highlighted".

**Orange means trouble or the thing to act on.** Never put it on the right answer. A cold reader took an orange row for the wrong one. The right answer is navy.

## Draw it with the tool

Never draw an exhibit by hand. Write a small JSON file and run it. `lib/exhibits/story.ts` draws the first eleven shapes below. For the older four, [Vega-Lite](https://vega.github.io/vega-lite/) makes the plot and `lib/exhibits/exhibit.ts` adds the frame, the colours and the checks.

```bash
npx tsx scripts/render-exhibit.ts skills/craft/charts/examples/story/strip.json out
```

It refuses a title that isn't a finding, a missing source, a stack of more than four parts and a waterfall that doesn't add up.

**Why Vega-Lite.** It's free (BSD-3), makes a clean SVG with no browser, and an exhibit is a plain file that an agent can write and a test can read. ECharts is as capable, but better for live dashboards. think-cell, which says every top 10 consulting firm uses it, is paid and lives in PowerPoint.

## Pick the shape from the question

Start with these. They're in `lib/exhibits/story.ts`, with an example of each in [examples/story](examples/story), and they come out as an SVG, which opens anywhere, and as chart code for a Claude Doc, which you can ignore elsewhere.

| The question | Shape | `kind` |
|---|---|---|
| Which part moved, and which part didn't? | Strips of blocks, one row for each case | `strip` |
| How many people or firms, out of all of them? | A hundred squares | `hundred` |
| What can't get past the limit? | One square for each thing, and a wall | `count` |
| Does it last, reach or pay as much as something they know? | Bars against one named line | `against` |
| Who changed, and who didn't? | Two moments, one line each | `slope` |
| What should we do with each of these? | Four boxes on two rising arrows, the main one top right | `boxes` |
| How many get all the way? | Bars, each one part of the bar above | `funnel` |
| When does this end, and what do I do before then? | A calendar with two or three numbered steps | `plan` |
| Where does the work stop? | Work in, one person, work out | `desk` |
| Which of these records is right? | Each record with its date and its answer | `records` |
| Who does everybody depend on? | The same people drawn twice | `web` |

Use the older shapes only when none of those fits, because they ask more of the reader.

| The question | Shape | `kind` |
|---|---|---|
| What is this made of, across many cases? | Stacked columns | `columns` |
| Which is biggest? | Sorted bars, one highlighted | `bars` |
| How did we get from A to B? | Waterfall | `waterfall` |
| Where do 4 to 12 things sit on two scales? | Quadrant with dots | `quadrant` |

**A quadrant needs two things that pull apart,** such as hours saved and cost of a mistake, and 4 to 12 real things to place in it. If one thing decides, sort bars instead. If everything lands in one or two corners, the second axis isn't doing any work. Leon: "quadrants whenever needed".

## What every exhibit has, top to bottom

Taken from exhibits by McKinsey, BCG and Morgan Stanley, looked at on 26 December. [7][8][9]

1. A thin dark rule and the exhibit number. Number them through the whole report, not chapter by chapter.
2. The finding, in bold, in one sentence.
3. What is measured, and the unit, in grey.
4. Solid shapes with the numbers on them. No axis, no gridlines, no box.
5. Names beside the last column, not in a key.
6. At most one arrow, limit line or highlight, on the point of the title.
7. Rows of figures under the columns when the reader needs a second number.
8. A hairline, then the note and the source.

## Colours

Navy and blue are the person or thing the chapter follows. Greys are everyone and everything else. Orange is the problem, once an exhibit. They come from our brand's navy and orange, and `TONES` in the code holds them.

## Before you draw

1. **Write the sentence each exhibit proves.** No sentence, no exhibit. It goes straight after that sentence.
2. **Lay the exhibits side by side as a set.** Read only their titles, in order. They should tell the chapter's argument by themselves. If one doesn't move it on, cut it.
3. **Three clear exhibits beat four.** Two exhibits that each show one thing beat one that shows two.

## Rules

1. **The title says the finding,** in a short sentence. A small line under it says what is being looked at, such as "Time to fill one order, minutes". [1][2][3]
2. **One scale, one kind of thing.** Hours with hours, orders with orders. Percentages of different things don't share an axis, even though they all end in %. Put those in a sentence. **Our reading.**
3. **The same thing keeps its colour, name, unit and order in every exhibit.** If blue is the owner's time in the first, it's the owner's time in the last. [2][4][5]
4. **Grey for context, one strong colour for the point.** A lighter shade of the same colour can split it in two. Never more than five colours. [4][5]
5. **Label the thing itself.** Say the unit wherever a number stands alone. [1][3][6]
6. **Use the words the text uses.** If the text says "check", the exhibit doesn't say "review". [2]
7. **Numbers agree** between the text and every exhibit, rounding included.
8. **Bars start at zero.** Stacks have four parts at most. No 3D, no borders, faint gridlines or none. [1][3]
9. **Source underneath.** Made-up figures get one word, "Illustrative".

## On a phone

- The tool draws 456 units wide with no text under 16, which is 12 pixels on a phone 343 wide. Let it stop growing at 520 pixels on a large screen. [6]
- If it doesn't fit, change the layout or drop a label. Don't shrink the text. [6]

## Before you hand it over

1. Render every exhibit and look at it, full size and 343 pixels wide.
2. Cover the text. Can a stranger say what each one shows?
3. Read the titles in order. Is it one argument?
4. Check colours, names, units and numbers across the set.

## Sources

1 to 6 and 10 were read on 26 December 2026 through a reader that answers questions about the page. For 7 to 9 we looked at the exhibits themselves.

1. Government Analysis Function (UK), [Data visualisation: charts](https://analysisfunction.civilservice.gov.uk/policy-store/data-visualisation-charts)
2. Office for National Statistics (UK), [Principles](https://service-manual.ons.gov.uk/data-visualisation/guidance/principles)
3. Stephanie Evergreen, [Data viz checklist, 2024](https://stephanieevergreen.com/wp-content/uploads/2024/08/Data-Viz-Checklist-2024.pdf)
4. Office for National Statistics (UK), [Using colours in charts](https://service-manual.ons.gov.uk/data-visualisation/colours/using-colours-in-charts)
5. Datawrapper, [What to consider when choosing colours](https://www.datawrapper.de/blog/colors)
6. Datawrapper, [What to consider when using text](https://www.datawrapper.de/blog/text-in-data-visualizations)
7. McKinsey, [The future of generative AI in 15 charts](https://www.mckinsey.com/featured-insights/mckinsey-explainers/whats-the-future-of-generative-ai-an-early-view-in-15-charts)
8. BCG, [AI at Work: Strategy Matters More Than Tools, 2026](https://www.bcg.com/publications/2026/ai-at-work-why-strategy-matters-more-than-tools)
9. Morgan Stanley Research, [Mapping AI's Rate of Change, February 2026](https://prod-mssip.morganstanley.com/content/dam/msdotcom/en/assets/pdfs/Research_AI-Rate-of-Change.pdf)
10. Umbrex, [Design principles](https://umbrex.com/resources/the-busy-consultants-guide-to-quantitative-charts/design-principles-for-mckinsey-quantitative-charts/) and [chart choice](https://umbrex.com/resources/the-busy-consultants-guide-to-quantitative-charts/from-question-to-chart-a-practical-selection-guide/) for consulting charts
11. Storytelling with Data, [Is your point clear?](https://www.storytellingwithdata.com/blog/is-your-point-clear), read 26 December 2026
12. Kim, Setlur and Agrawala, [How readers integrate charts and captions](https://arxiv.org/pdf/2101.08235), a study of line charts, read 26 December 2026
13. Stokes and others, [Striking a balance](https://vis.csail.mit.edu/pubs/vis-text-balance), 302 people, read 26 December 2026
14. Deloitte, [Role fusion and organizational delayering](https://www.deloitte.com/us/en/what-we-do/capabilities/applied-artificial-intelligence/articles/role-fusion-organizational-delayering), read as text on 27 December 2026
15. Accenture, [Future of Work report](https://www.accenture.com/content/dam/accenture/final/accenture-com/document-fy27/q1/Accenture-Future-of-Work-Report.pdf), read as text on 27 December 2026
16. [Not always top-left](https://arxiv.org/pdf/2608.06845), 16 readers of dashboards: 42 of 64 readings began at the title. Read 27 December 2026
