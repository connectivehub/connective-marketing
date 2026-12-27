# Linguistic profile

How to build a language profile for any identity, so drafts sound like that voice and not like an AI or a caricature. Every identity folder holds a `language.md` made with this method. Read it before writing for that identity.

**Inputs:** a corpus of the voice: posts the person wrote, transcripts of them speaking, and for a composite character, transcripts of the people it is drawn from.
**Outputs:** `skills/produce/<identity>/language.md`.
**Model:** The best you have to build or revise a profile (rarely); cheap models only read it.

## The method (from forensic linguistics and sociolinguistics)

Forensic authorship analysis treats each person's way of speaking as an idiolect: a stable, measurable set of habits. Analysts look for features that are frequent, consistent across topics, and unconscious, because those are what make a voice recognisable. Topic words matter least; small habits matter most.

Profile these layers, in this order:

1. **Function words and connectors:** the little words a person repeats without noticing (for example "right?", "and so", "actually", "already"). These identify a voice more reliably than vocabulary.
2. **Vocabulary:** words they reach for, words they never use, register (formal, casual), loanwords.
3. **Syntax:** sentence length and its spread, fronting (topic first), dropped words, questions, fragments.
4. **Discourse structure:** how a turn or post opens, builds and closes; lists; repetition; where the point lands.
5. **Figurative habits:** what their metaphors are made of (objects, places, people), and how often.
6. **Stance markers:** how they hedge, boost, agree, disagree, show doubt.
7. **Code-switching:** when they switch language or variety, and what the switch does (warmth, emphasis, a joke, an insider signal).
8. **Never-list:** features absent from the corpus. Absence is as identifying as presence.

## Singapore English: two varieties, one speaker

Research on Singapore English describes speakers moving between Standard Singapore English (close to international English) and Singapore Colloquial English (Singlish), choosing by audience and mood. A real Singaporean writing a public post mostly uses the standard variety and drops in colloquial features for warmth or punch. A caricature does the opposite: every sentence colloquial, particles everywhere.

Particles carry specific meanings. Use one only where its meaning fits:

| Particle | What it does | Example |
| --- | --- | --- |
| lah | Asserts, closes an argument, softens a command | "Just ask first lah." |
| lor | Resigned, "that's how it is" | "No backup, so wait lor." |
| leh | Tentative push, mild complaint or appeal | "This one quite expensive leh." |
| meh | Sceptical question, "really?" | "Free got good one meh?" |
| hor | Seeks agreement, "right?" | "You check first hor." |
| ah | Marks a topic or a question | "The quotation ah, read slowly." |

Common colloquial grammar: "can" and "cannot" as full answers; "already" for something done; "one" to turn a phrase into a noun ("the free one"); "got" for "there is"; topic first ("This kind of system, who maintains?"); dropped "is" ("Price so high").

## Steps to build a profile

1. Collect at least 2,000 words of the voice, across topics. For a composite, collect from several people and keep only features shared by more than one.
2. Count the connectors, openers and closers. Note the top ten.
3. Measure sentence length: typical, shortest, longest.
4. List vocabulary they use and words that never appear.
5. Note code-switching and particles: how often, where, what for.
6. Write `language.md` with: summary, features by layer, short real examples, a pacing pattern, a never-list, and a check-list a drafter can run.
7. Test: write three drafts, mix them with three real samples, and see if Leon can tell them apart. Revise what gives the drafts away.

## Rules

- A composite copies patterns, never one person's sentences or signature phrases. No names, no lines traceable to a client.
- Quote a real person only from their own published or recorded words, and only for the profile of that same person.
- Write the positive voice ("this is how they talk"), not only a list of bans.

## Further reading

- Wright, idiolect in forensic authorship analysis (Nottingham Trent University): https://irep.ntu.ac.uk/id/eprint/31377/1/PubSub8891_Wright.pdf
- Grant and Nini, the idea of progress in forensic authorship analysis (Cambridge Elements): https://www.cambridge.org/core/services/aop-cambridge-core/content/view/6A4F7668B4831CCD7DBF74DECA3EBA06/9781108971324AR.pdf/the-idea-of-progress-in-forensic-authorship-analysis.pdf
- idiolect R package (authorship methods): https://cran.r-project.org/web/packages/idiolect/vignettes/idiolect.html
- "Technically wrong leh" (English Today) on Singlish particles: https://www.cambridge.org/core/journals/english-today/article/technically-wrong-leh/3CCD1103E4D1F166A866EC584E718B93
- Disentangling Singlish discourse particles: https://arxiv.org/abs/2409.20366
