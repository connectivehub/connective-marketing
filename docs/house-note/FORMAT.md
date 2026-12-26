# House note format

**v0.1, draft, 2026-12-22.**

**Status:** agreed by Leon. Its readers are people who study AI properly for SME change. Items marked *proposed* aren't settled.

The house note is **The Connective Take: AI for Singapore SMEs** (working title), once a quarter. It says what Connective thinks, dated, so a reader can act on it, check it, or take it upstairs as backing. If this page and [positioning.md](../../positioning.md) ever differ on who we're for, positioning.md wins.

## Who it's for

[positioning.md](../../positioning.md) holds the full profiles. This is what each reader needs from the page.

| Reader | What they need from the note |
| --- | --- |
| **Leaders of design-led firms.** In software all day, but not a tech company | Whether a tool is worth it for their studio, and what it costs to keep |
| **SME advisors and consultants** | Something safe to forward, with a question to ask the owner |
| **AI leads in larger companies** | A dated view they can take upstairs |
| **Policy and public research teams** | How the evidence was reached, and its limits |
| **Not for** | Most traditional owners, who get the owner's page below, and anyone who wants model rankings |

**The test for every page:** could an advisor defend it to an owner, and could a researcher check it?

### The owner's page

One page in plain words for traditional owners, drawn from each note. It has three things to do, no charts and no model talk. It's made to be sent on WhatsApp by someone the owner already trusts. Sample wording is on the sample pages.

## Pages, in order

*The order of the pages is being reworked. The look, the sources and the rules below still hold.*

About 20 A4 pages. A reader can stop after page 2 and still have the point.

| # | Page | What it's for | Length | Chart | Numbers from |
| --- | --- | --- | --- | --- | --- |
| 1 | Cover | One striking fact about firms like theirs | 1 | 100 shophouses, lit by share using AI | IMDA |
| 2 | The view on one page | The whole answer, plus a rating for each tool and what it rests on | 1 | Rating bars, from Use now to Wait | Leon's marked opinions |
| 3 | What changed | Ratings that moved since last quarter, and why | 1 | Before and after ratings | Last edition and the live page |
| 4 | Where firms stand | How many use AI, how deeply, and what stops them | 2 | SMEs against larger firms, then stage, industry and barriers | IMDA and the Ministry of Manpower, never mixed in one chart |
| 5 | Research notes | The body. 12 notes, one position each | 11 to 12 | One chart in each note | Public source, named in the note |
| 6 | The real cost | One job over 12 months: build, upkeep, usage, staff time | 1 | Cost bars | To come |
| 7 | Where it's going | Five dated calls we can be marked on | 1 | Timeline, then a scorecard from edition 2 | Our own calls |
| 8 | This quarter | Five steps to print and pin up | 1 | None | The notes above |
| 9 | How we know | Sources, credits, what we got wrong, and one short "About this report" | 1 | None | Source list |

## One research note, one page

Every note has the same seven parts, so all the notes read as one report and each can also travel alone.

1. **The claim** as the headline, in plain words.
2. **Our view** in a few plain sentences, in bold.
3. **One chart** that proves the claim, after the words that lead up to it.
4. **The source and date** directly under the chart.
5. **What this means** for each reader: a design-led firm, an advisor, policy and research.
6. **Where we could be wrong:** the best evidence against us, kept short.
7. **What would change our view,** and when we look again.

## Voice

The rules are in [language.md](../../skills/produce/leon/language.md) and [platforms/report.md](../../skills/produce/leon/platforms/report.md).

## Look

How to pick, draw and check exhibits: [craft/charts](../../skills/craft/charts/SKILL.md). Draw them with `scripts/render-exhibit.ts`, never by hand.

- **Brand:** navy, cream and orange, with the original logo file. Never redraw the logo. Headings in Instrument Sans, text in Inter Tight.
- **Headlines state the finding**, not the topic. "Small firms are moving. Larger ones are still three times ahead", not "AI adoption in Singapore".
- **A chart only where it proves a sentence.** Bars first. No 3D, no pie with more than three slices, no chart with two scales.
- **Values sit on the bars.** Every chart has its source and date under it.
- **No figure, no bar.** A missing number is shown as a labelled placeholder in drafts and cut before release.
- **Professional, not borrowed.** It should feel like a bank's or a consulting firm's research, in our own design.

**Every page:** A4, a source under each figure, and permission to share with credit. A client's story or figures go in only with that client's written permission.

## Keeping it current (*proposed*)

The note gives advice, not a ranking of models, so a new model doesn't make it out of date. Never print "best model" in it.

| What | Checked | Lives in |
| --- | --- | --- |
| Beliefs, such as "fix one job first" | Yearly | The note |
| Tool ratings | Quarterly, or when something big happens | The note, corrected online at once |
| New models, prices and scores | Weekly | The live page only |

The live page adds an opinion beside the [Model index](https://www.connective-labs.com/models), which already refreshes the scores. Each entry answers four questions: what came out, does it change our view, what should an owner do, and which note it touches.

**Example.** OpenAI released GPT-6.3 Astra on 11 December 2026 at the same price as the version before ([OpenAI](https://openai.com/index/introducing-gpt-6-3-astra/), [9to5Mac](https://9to5mac.com/2026/12/11/openai-gpt-6-3-astra-announcement/)).

- **No change to a rating:** one line on the live page. The note isn't touched.
- **A rating changes:** the online note shows the new rating and its date, GroundLevel explains it that month, and the next edition prints it.
- **Old copies:** every PDF page points to the live page.

## Who gets what (*proposed*)

| Piece | Price | Why |
| --- | --- | --- |
| One-page view and live page | Open on the website | Owners, Google and AI assistants can read and quote it |
| Single research notes and the owner's page | Free to pass on | An advisor can forward the right one to each person |
| Full PDF | An email address | Joining GroundLevel is a separate, unticked box |

## Before it goes out

1. Leon has marked every opinion used. Only kept or sharpened ones go in.
2. Every fact has a public source, opened and dated in the week of release.
3. No client, project, person or private figure. Every line passes [the reader test](../../skills/judge/SKILL.md#the-reader-test).
4. Ideas from other writers are credited by name.
5. No chapter carries a disclaimer or a run of caveats. One short "About this report" at the back of the edition says who Connective is, what it does and how the views are formed.
6. Leon signs off the whole note.
