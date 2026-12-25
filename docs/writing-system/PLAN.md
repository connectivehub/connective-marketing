# Writing system: the plan

One tree that lets any AI write like Leon in each place he writes. Asked for by Leon on 25 Dec 2026. This page is the shape. The branches get built after Leon has judged the first snippets.

## How it runs

An AI opens three small files and no more: the **core**, the **place** it's writing for, and the **job** it's doing. The core has it name the **purpose** (teach, resonate, instigate, vent, joke, hook or answer) before it chooses a shape. It also gets three to five real samples in Leon's own hand from the private folder, because models copy a style better from examples than from a description of it ([study, 2025](https://arxiv.org/html/2509.14543v1)). The same study found that extra examples past a few add little, and that casual writing is the hardest to copy.

## The tree

```
skills/
  router.md                     one table: which place, which job
  craft/                        jobs, shared by every identity
    brief/                      his view, the facts, the guesses, kept apart. Stops before drafting
    hooks/                      ten openings, then pick one
    argument/                   point first, the problem, what supports it
    edit/                       cut, and leave a good paragraph alone
    blind-pick/                 two unnamed drafts, he picks
    learn-from-edits/           his change becomes a rule, once he says yes
  produce/leon/
    language.md                 the core voice: purpose, do, don't, how sure each rule is
    platforms/                  one file for each place, read by the drafting job too
      report.md  blog.md  linkedin.md  x.md  messages.md  speech.md
      scripts.md                short drama script, infographic script (to do)
    methods/                    AI performance review, Friday test, resignation test (to do)
```

The core and the six platform files are in place since 25 Dec 2026. `craft/` is next. **Samples stay private:** Leon's raw samples, Nate's files and all evidence live in the project folder, not in this repo. The writer is handed them with the brief. Without them it can still draft from the rules, and says so.

## Nate's kit: adopt, adapt, leave

| Part of the kit | Verdict | Where it goes, and why |
| --- | --- | --- |
| Brief before any draft | Adopt | `craft/brief`. We had nothing here |
| Rules as when, do, why, except, evidence | Adopt | `language.md` and `platforms/`. Ours were flat lists with no exceptions |
| His yes before a rule counts | Adopt | `craft/learn-from-edits` |
| Picking between unnamed drafts | Adopt | `craft/blind-pick` |
| Holding back whole stories for testing | Adopt | The private folder, never here |
| Leaving a good paragraph alone | Adopt | `craft/edit` |
| One writer for each real job | Adapt | One for each place, since that's how Leon splits it |
| How to read an archive | Adapt | Folded into `linguistic-profile`, so there's one method |
| The script that builds and blinds tests | Adapt | Only the blind test. The rest duplicates the repo |
| SME owner as the default reader | Leave | The report has a different reader |
| The made-up example profile | Leave | It isn't Leon |
| Training a model | Leave for later | It needs many rough-to-finished pairs, and we have few |


## What we borrow from other writers

Structure only, never their voice or their words.

| Who | Borrow | Leave |
| --- | --- | --- |
| Alex Hormozi ([content](https://www.acquisition.com/training/leads5), [ads](https://www.acquisition.com/training/leads8)) | Hook, keep, reward. Turn a benefit into a moment you can see. Judge a piece by how often it pays the reader back. Cut anything it makes sense without | Stacked promises, urgency, labels like "gym owners" shouted in line one |
| Aakash Gupta ([LinkedIn guide](https://www.news.aakashg.com/p/ultimate-guide-linkedin), free part) | Write 10 to 20 openings for each post. Keep a file of openings that worked. One very good post beats five | Ready-made hook formulas. They make everyone sound the same |
| Paul Graham ([Write Like You Talk](https://paulgraham.com/talk.html)) | Would he say it this way to a friend? If not, say it aloud and use that | Nothing. It suits him |
| Barbara Minto ([interview](https://www.mckinsey.com/alumni/news-and-insights/global-news/alumni-news/barbara-minto-mece-i-invented-it-so-i-get-to-say-how-to-pronounce-it)) | For the report: each point sums up what sits under it | Consulting stiffness |
| Larry McEnerney ([talk](https://singjupost.com/the-craft-of-writing-effectively-larry-mcenerney-transcript/)) | For the report: open on a problem the reader has, not on background | Academic framing |
| Ben Thompson ([interview](https://stratechery.com/2026/an-interview-with-ben-thompson-by-john-collison-on-the-cheeky-pint-podcast/)) | Named ideas that come back again and again, which is what the three report methods are | His length |

## What changed our minds about the voice

1. **On X he's drier and less sure than we wrote.** He says "i think", laughs at himself and asks real questions. See `platforms/x.md`.
2. **The neat pair is out of the report.** The old guide had it as a core habit. In the first nine snippets he took the joined-up sentence instead.
3. **His edits run one way:** out go formal, vague and pleading lines, and in come shorter and more specific ones.
4. **He picks by purpose, not only by place.** In round two he took both lines in seven of 13 pairs, and mostly said when he'd use each. So purpose sits between place and shape.
5. **In messages he copies the other person.** No fixed style for greetings or smileys can be right.

## Next

1. Done: Leon judged nine pairs on 25 Dec 2026, and his picks are in the rules.
2. Done: round two, 13 pairs, same day. It added purpose, and took "we think" out of the report.
3. Round three, the last one: three short pieces, two versions each. After that there are no more rounds. We learn from what Leon drops or edits in the weekly batch he approves anyway.
4. Build the branches, one place at a time, starting with `craft/` and the report methods.
5. Test on new topics with unnamed drafts.
