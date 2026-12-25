# Judge

Decides what goes in the week's batch, so Leon only sees posts worth his one read.

**Inputs:** the week's drafts and takes; [positioning.md](../../positioning.md); the past posts (`npm run week -- past`); [profile/leon.md](../../profile/leon.md); the character bibles under [produce/](../produce/).
**Outputs:** pass or fail with a one-line reason. A fail is fixed or dropped before Leon sees the batch.
**Model:** Opus. Prompt: [prompts/heat-check.md](../../prompts/heat-check.md).

## Checks, in order

1. **Heat check:** passes only with a real Singapore detail plus a stance someone could disagree with.
2. **Profile check:** fails anything that clashes with `profile/leon.md` (values, no-go topics, voice). While the profile is empty, use Leon's draft column in the bible and flag it.
3. **Repeat check:** the same point rests for 90 days on the same channel unless it has a new example, an example is used once, and a line Leon turned down never comes back. The check compares words, so read the list for the same idea said differently.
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
- **FICA (Foreign Interference (Countermeasures) Act):** covers hostile information campaigns and can apply to accounts whose authorship is hidden. Keep TK Ong to business practice, not politics, and keep "By Connective Labs" in the page's bio.
- **Election periods:** pause any policy or government-related posts from TK Ong during an election period, because election advertising rules apply.
- **No astroturfing:** Leon's and Connective Labs' accounts never like, share, quote or reply to TK Ong's policy posts, and no other account is used to boost them. Platforms treat that as coordinated inauthentic behaviour.

A policy draft that breaks any of these fails, whatever its heat.

## Divisive takes

To sharpen a take that's too safe, use [divisive-takes/SKILL.md](divisive-takes/SKILL.md): it turns an identity's blind spot into a take that splits the audience, with hard guardrails.

## What Leon sees

Only posts that passed. A hot post is marked, with its proof and reply ready. A policy post is marked `sensitive`, and goes out only if he says yes to it by number. If he drops a post with a reason, the reason becomes a suggested line for `profile/leon.md`, added when he confirms it.
