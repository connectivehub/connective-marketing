# Chapter 4: The limiting step

**v0.1, draft, 2026-12-22.** The first full chapter of the [State of AI skeleton](state-of-ai.md), written so Leon can judge the format. He hasn't approved it. The other nine aren't written. Notes for Leon are at the end and don't go in the report.

## The question

Where does work pile up once AI makes one part fast?

## Our answer, December 2026

**AI doesn't remove the slow step. It moves it, usually to the person who checks.**

If your team produces ten times the work, someone has ten times the checking. That someone is usually your most senior person, and their week didn't get longer. So decide who checks, and what they can safely skip, before you make drafting any faster. It isn't a one-off job either. Clear one slow step and the next one shows up.

## What changed since last quarter

Nothing yet. This is the first edition.

## One job, step by step

Take a fee proposal at a design firm. The hours are made up to show the sum. Yours will differ, so time your own.

| Step | Who | By hand | With AI drafting |
| --- | --- | --- | --- |
| Read the brief, ask what's missing | Team | 1 hour | 1 hour |
| Write the scope, programme and wording | Team | 4 hours | 1 hour |
| Work out the fee | Team | 1 hour | 1 hour |
| Check it before it goes out | Director | 1 hour | 1 hour |
| **Whole job** | | **7 hours** | **4 hours** |

Drafting got four times faster. The whole job didn't even get twice as fast.

Now run it for a week. The team has 30 hours for proposals and the director has 8 hours to check.

| Setup | Ready to check | Sent |
| --- | --- | --- |
| By hand | 5 | 5 |
| AI drafts 4 times faster | 10 | 8 |
| AI drafts 10 times faster | 12.5 | 8 |
| 10 times faster, and only half need the full check | 12.5 | 12.5 |

The third row is the one to remember. The firm paid for more speed and sent nothing extra. The last row uses the same AI and changes the checking: half the proposals get the director's full hour, and the routine half get 15 minutes.

This assumes the enquiries are there. If they aren't, nothing piles up and your team has free hours. An hour saved is worth money only once you decide what it's for.

**Interactive model:** change the drafting speed, the checking time, the director's hours and the share that needs a full check. Page: "The limiting step".

## The proof

Software teams adopted AI early, and their tools time-stamp every step. They show what happens to an office job when the making gets fast.

| Same teams, highest AI use against lowest | Change |
| --- | --- |
| Average size of each piece of work | +154% |
| Pieces of work finished | +98% |
| Time spent in review | +91% |
| Tasks completed | +21% |
| Bugs per developer | +9% |

Source: [Faros AI, The AI Productivity Paradox](https://www.faros.ai/blog/ai-productivity-paradox-report-2025), July 2025. More than 10,000 developers in 1,255 teams. "Pieces of work" are merged pull requests.

Across whole companies, the same report found no significant link between using more AI and doing better.

Two more findings point the same way.

- **The saving leaks.** Nearly 40% of the time AI saves goes back into correcting, rewriting and checking its output. [Workday](https://newsroom.workday.com/2026-01-14-New-Workday-Research-Companies-Are-Leaving-AI-Gains-on-the-Table), January 2026, 3,200 staff who use AI.
- **Checking is a senior skill.** 133 patent lawyers took part in a three-month trial. Then everyone corrected a draft without AI. Seniors who'd had AI did better than seniors who hadn't. Juniors, on average, showed no gain. [NBER working paper 35720](https://nber.org/papers/w35720), 2026.

## What to check, and how hard

Check everything at first. You're teaching the system what good looks like. Once the same mistakes stop coming back, sort the work by what a mistake would cost.

| How hard | What goes here, for a design firm | Why |
| --- | --- | --- |
| **Check every one** | Fees and anything with a price. What's in scope and what isn't. Promised dates. Anything a professional signs or submits | A mistake costs money, a client or a licence |
| **Check a few** | Past project write-ups, team profiles, internal minutes. Start with one in five, picked at random. One bad one, and you're back to checking all of them | A mistake is embarrassing and easy to fix |
| **Let it go** | First ideas, internal notes, filing that follows fixed rules | Someone will notice, and redoing it is cheap |

## What this means for you

- **If you run a design-led firm:** your directors are the slow step. Buy back their hours before you buy more drafting speed.
- **If you advise SMEs:** ask who checks before you suggest a tool. If nobody can name the person, the project isn't ready.
- **If you work on policy or research:** count what gets sent out, not what gets drafted. Counting tools or drafts will overstate the gain.

## Ask your leaders

**If drafting became instant, who would be drowning by Friday?**

## Best case against us

- **The time saved is real.** In a [UK government trial](https://www.gov.uk/government/publications/microsoft-365-copilot-experiment-cross-government-findings-report/microsoft-365-copilot-experiment-cross-government-findings-report-html) with 20,000 staff, people said they saved 26 minutes a day. We agree. A separate [UK department](https://assets.publishing.service.gov.uk/media/68adbe409e1cebdd2c96a19d/dbt-microsoft-365-copilot-evaluation.pdf) looked for that time in its productivity and didn't find robust evidence of it.
- **AI can check too.** It can already catch wrong sums, missing sections and broken rules. If it gets good at judging whether a fee is right for this client, our answer weakens.
- **Many small firms have no pile.** With three enquiries a week, the director copes. For them the limit is finding work, and faster proposals won't fix that.

**What would change our mind:** real jobs, timed before and after, where checking fell as fast as drafting and mistakes didn't rise.

## Do this yourself

- **Try it on a small job first.** One curious person, one real job, a few weeks. You'll find out what AI can't do before you pay anyone.
- **Time that job.** Write down the hours for each step before you change anything. Without that, you'll never know if AI helped.
- **Name the checker, and protect their hours.** Nothing reaches them half done. Every draft arrives with its sources and with the unsure parts marked.
- **Don't outrun them.** If they can check eight, don't make twenty.
- **Decide what a mistake would cost.** Only you know which ones lose a client.

## Get help when

- **More than one person depends on it.** One person's AI is a helper. When ten people's AI touches the same files, someone has to set the rules.
- **The work sits in different places.** Email, files, chat and your server don't talk to each other. Joining them up around the way your team already works is a proper build.
- **The rules are stuck in one person's head.** They know a wrong fee when they see it, but nobody has turned that into checks.
- **Nobody has time to look after it.** AI, prices and your jobs all change. Someone has to fix what breaks, and look every month at where the pile has moved.

When you compare prices, count your own hours too. Doing it yourself costs the time to build it and the time to learn how.

If you send a few proposals a week and the director copes, you don't need help with this. Time the job, and leave the money in the bank.

## How we know

- **Fact:** the figures under The proof, each from the source named.
- **Our view:** that checking is the usual new slow step for design firms, and the three levels of checking.
- **Limits:** we found no Singapore figures on checking time. Faros AI sells tools that measure software teams, and its figures show a link, not a cause. Workday sells business software, and it surveyed companies with US$100 million or more in revenue. The patent trial tested a Google tool, and Google staff were among the authors.
- **Our interest:** Connective sells AI services, including the kind that sort out checking.
- **Borrowed ideas:** the slow step setting the pace of the whole job is Eliyahu Goldratt's, from *The Goal* (1984). The point that a saved hour isn't money until it's used is also made by Nate B. Jones (newsletter, 4 November 2026).

## Look again

31 March 2027. Sooner if we've timed five real jobs and checking isn't the slow step in most of them.

---

## Notes for Leon, not for the report

- **The one gap:** a real job, timed before and after AI. It would replace the made-up hours. Any job works, as long as nothing points to the client.
- **Your words behind it:** "when the deliverables have 10x, the checking also 10x as well" (call, 17 Dec 2026). Checking as "calibration work" that can later run by itself (same call). "Everyone has way more work to do and no work is being done" (call, 14 Jul 2026). The hard last 20% being senior judgement (workshop, 18 Sep 2026).
- **The close is a trial of your point about Connective's service:** the first list is trying things out, which a firm can do alone. The second is joining systems up, sharing it across a team and looking after it, which is what Connective is paid for. It names no company, so an advisor can still forward it. The line saying Connective sells AI services stays in, because a chapter may travel without the rest of the report. Leon asked for positions that benefit the service on 22 Dec 2026. He hasn't agreed this close, and the other chapters don't have it.
- **My additions, for you to keep or cut:** the "one in five" sample, the 15-minute routine check, what goes in each checking level, the look-again trigger, and the four reasons to get help.
- **Not read in full:** the patent study. The figures come from its abstract and the authors' own summary.
- **Takes used:** 5, 7, 8 and 23 from the skeleton. None is quoted word for word.
