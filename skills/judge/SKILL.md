# Judge

Decides which takes are worth Leon's time. Job: `judge-week` (Sunday 20:00 SGT). One Opus session a week, together with final video scripts.

**Inputs:** last week's fresh takes; [positioning.md](../../positioning.md); the history archive; [profile/leon.md](../../profile/leon.md); the character bibles under [produce/](../produce/).
**Outputs:** heat score 0 to 10, pass or fail, one-line reason; a shortlist sent to Leon.
**Model:** Opus. Prompt: [prompts/heat-check.md](../../prompts/heat-check.md).

## Checks, in order

1. **Heat check:** passes only with a real Singapore detail plus a stance someone could disagree with.
2. **Profile check:** fails anything that clashes with `profile/leon.md` (values, no-go topics, voice). While the profile is empty, use Leon's draft column in the bible and flag it.
3. **Repeat check:** compare against the history archive and used takes. Same point as a past post → fail with a link to that post, unless Leon marks it a planned re-run with a new angle.
4. **Positioning check:** fail takes that pull against a line marked Agreed or Said in positioning.md. A clash with a Guess line is a flag for Leon, not a fail.
5. **Follow check:** would a towkay follow him for this? Each take must be useful, relatable or divisive (the identity's "Why follow" section). If none, fail it.
6. **Topic mix check (TK Ong):** the weekly mix is about 5 useful or relatable, 1 divisive, at most 1 on tools or AI. Flag any week where more than 1 in 5 of his posts mentions AI, or where a post names AI in its first line. He should talk about the thing without talking about the thing.
7. **Bible check:** a draft that breaks a "never says" line or argues against a hard opinion of its identity is sent back.

## The reader test

Run it on every line before it goes anywhere public. This repo is public, so merging counts.

**Ask three times:** would Leon be fine with a client reading it, a competitor reading it, and a journalist quoting it alone with his name on it? One no, or one "not sure", and it's private.

| Group | What it means |
| --- | --- |
| **Public** | Useful to a reader and safe for the company |
| **Reword** | Good point, risky words. Keep the bite and change only what exposes us |
| **Private** | Never leaves the private folder: prices and margins, how work is won, people and companies we deal with, methods a rival could copy, plans, and doubts about our own work |

Then give each public line a **heat level**:

| Heat | Meaning | What to do |
| --- | --- | --- |
| **Mild** | Useful, and nobody argues | Use it to teach |
| **Hot** | Annoys people who sell AI badly | Use it, with the proof, a public fact and the likeliest attack written beside it |
| **Too hot** | Could reach a client, a partner, a public body or a court | Keep it private |

**Safe isn't bland.** If a line has lost its bite, it needs a sharper target, not a softer word. The target is how AI is sold and then abandoned, never a person. Name only giant companies, from Leon's own use or a public fact.

## Legal note: policy posts from an anonymous account (Singapore)

Not legal advice; ask a lawyer before the first policy post.

- **POFMA (Protection from Online Falsehoods and Manipulation Act):** a false statement of fact about a public matter can draw a correction or takedown direction. Keep policy posts to opinion and checkable facts, with the source in the draft notes.
- **FICA (Foreign Interference (Countermeasures) Act):** covers hostile information campaigns and can apply to accounts whose authorship is hidden. Keep TK Ong to business practice, not politics, and keep a clear record that Connective Labs runs the page.
- **Election periods:** pause any policy or government-related posts from TK Ong during an election period, because election advertising rules apply.
- **No astroturfing:** Leon's and Connective Labs' accounts never like, share, quote or reply to TK Ong's policy posts, and no other account is used to boost them. Platforms treat that as coordinated inauthentic behaviour.

A policy draft that breaks any of these fails, whatever its heat.

## Divisive takes

To sharpen a take that's too safe, use [divisive-takes/SKILL.md](divisive-takes/SKILL.md): it turns an identity's blind spot into a take that splits the audience, with hard guardrails.

## Shortlist size

Rank passing takes by heat and show Leon the spiciest first. If fewer pass than the week needs, top up from other sources (unused older takes, past top posts for a planned re-run, interview answers, news-interview answers) and label each with its source. He approves every one.

## Where Leon decides

In Telegram (Keep, Kill, Edit buttons) or on the approvals page. Both write the same fields. In Telegram only allowed accounts count (Leon's own chat ID when no list is set), and only Leon approves a draft.

## After Leon decides

- Keep → status `kept`, goes to produce.
- Kill → status `killed` with his reason. The reason becomes a suggested line for `profile/leon.md`, added only when Leon confirms.
- A take replaced by a newer view → `retired`.
