# To-dos

**v0.2, 2026-12-25.** The list is short because most of the old one isn't needed any more ([why](DECISIONS.md)).

## Agents

Take the first open line. Say so by pushing a branch named `take/<word>`, using the word in bold. Follow the limits in [AGENTS.md](AGENTS.md). Tests run on stand-ins and never touch the network.

| | Item | Needs | Finished when |
| --- | --- | --- | --- |
| [ ] | **rehearse**: send the trial week to Buffer as drafts | Leon's sitting, below | Every post shows in Buffer as a draft with the right words and video, then the drafts are deleted. Correct `lib/week/buffer.ts` if a field differs from Buffer's pages |
| [ ] | **instagram**: check a Reel draft carries the AI label | The Instagram account | Buffer shows the label on the draft |
| [ ] | **results**: put last week's numbers at the top of each batch message, first calls first | Two weeks posted | Three lines at most, and a missing number reads as missing, not 0 |

**After every approved report:** plan 13 weeks from its ten chapters, with three slots left open for news. [SPEC.md](SPEC.md#a-week) has the files.

## Only Leon

**Once, about ten minutes, on the PC.** Both are needed before the first post can go out.

1. In [Buffer](https://publish.buffer.com), connect your LinkedIn and your X.
2. In [Buffer's API settings](https://publish.buffer.com/settings/api), create a key. Paste it in this repo's [Actions secrets](https://github.com/connectivehub/connective-marketing/settings/secrets/actions/new) under the name `BUFFER_API_KEY`. Never paste it in a chat.

**When you like the first drama enough to show it:** open SG SME Stories on Instagram as a business or creator account, and connect it in Buffer. Its bio: "By Connective Labs". Nothing else waits for this.

**Then:** yes to the report each quarter, and "go" each week.
