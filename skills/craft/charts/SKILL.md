# Charts for the report

Use this for every exhibit in a report chapter. Leon, 26 December: graphics need to be "more logically coherent and clearer (find best practices)", then "find a proper graphics library for displaying info like mckinsey style or BCG or big banks".

## Draw it with the tool

Never draw an exhibit by hand. Write a small JSON file and run it. [Vega-Lite](https://vega.github.io/vega-lite/) makes the plot, and `lib/exhibits/exhibit.ts` adds the frame, the colours and the checks.

```bash
npx tsx scripts/render-exhibit.ts skills/craft/charts/examples/quadrant.json out
```

It refuses a title that isn't a finding, a missing source, a stack of more than four parts and a waterfall that doesn't add up.

**Why Vega-Lite.** It's free (BSD-3), makes a clean SVG with no browser, and an exhibit is a plain file that an agent can write and a test can read. ECharts is as capable, but better for live dashboards. think-cell, which says every top 10 consulting firm uses it, is paid and lives in PowerPoint.

## Pick the shape from the question

| The question | Shape | `kind` |
|---|---|---|
| What is this made of, and how did that change? | Stacked columns, with a change arrow or a limit line | `columns` |
| Which is biggest? | Sorted bars, one highlighted | `bars` |
| How did we get from A to B? | Waterfall | `waterfall` |
| Which of these should we do, keep or drop? | Quadrant | `quadrant` |

**A quadrant needs two things that pull apart,** such as hours saved and cost of a mistake, and 4 to 12 real things to place in it. If one thing decides, sort bars instead. If everything lands in one or two corners, the second axis isn't doing any work. Leon: "quadrants whenever needed".

## What every exhibit has, top to bottom

Taken from exhibits by McKinsey, BCG and Morgan Stanley, looked at on 26 December. [7][8][9]

1. A thin dark rule and the exhibit number.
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
