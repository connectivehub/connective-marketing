# To-dos

**v0.3, 27 December 2026.** The list is short because most of the old one isn't needed any more ([why](DECISIONS.md)).

## Agents

Take the first open line whose **Needs** are met. Say so by pushing a branch named `take/<word>`, using the word in bold. Follow the limits in [AGENTS.md](AGENTS.md). Tests run on stand-ins and never touch the network.

| | Item | Needs | Finished when |
| --- | --- | --- | --- |
| [ ] | **rehearse**: release the first real week with `"rehearsal": true` | Leon's go on it, and his sitting below | Every post shows in Buffer as a draft with the right words and video. Correct `lib/week/buffer.ts` if a field differs from Buffer's pages |
| [ ] | **refill**: let one go cover a week with more than ten posts on a channel. Release the whole week, and send the rest as slots free up | Nothing. Tests run on the stand-in | A week with 20 X posts goes out on one go, never more than ten waiting on a channel, and never a post twice |
| [ ] | **first-reel**: build the example storyboard, following [the brief](skills/produce/infographic-reels/build.md), and stop there | Nothing. It's made-up content and won't be posted | Every line under "It's done when" is ticked, and the storyboard writer has answered the reader's questions |
| [ ] | **formats**: start a page on X. The one on infographic Reels is written, and gets our own numbers once ten are out | A session that can see how posts did | Each page passes [its own check](skills/research/formats.md#the-page) |
| [ ] | **instagram**: check a Reel draft carries the AI label | The Instagram account | Buffer shows the label on the draft |
| [ ] | **results**: add last week's numbers to the past posts, and put three lines at the top of each batch message | Two weeks posted | A missing number reads as missing, not 0 |

**No line open to you?** Research always is. `START-HERE.md` in the private half lists what needs nobody.

**After every approved report:** plan 13 weeks from its chapters. Any week without a chapter is a news slot, so ten chapters leave three and nine leave four. [SPEC.md](SPEC.md#the-quarters-plan) says where the plan goes.

## Waiting for Leon's word

Not decided, so don't build on any of them. The full list, with dates, is in `START-HERE.md` in [the private half](AGENTS.md#two-repos).

- The report. Nine of ten chapters are drafted, he's commenting on them, and none is approved to publish. Researching a topic for the next edition can go ahead, and drafting its chapters can't: [the steps](skills/research/SKILL.md).
- Any more drama clips. The script was turned down on 28 December, and new rules come first.
- TK Ong's look. He stays a drawn cartoon until Leon says otherwise.

## Only Leon

**Once, about ten minutes, on the PC.** Both are needed before the first post can go out.

1. In [Buffer](https://publish.buffer.com), connect your LinkedIn. X goes with whoever [writes it](STACK.md#who-does-what-today).
2. In [Buffer's API settings](https://publish.buffer.com/settings/api), create a key. Paste it in this repo's [Actions secrets](https://github.com/connectivehub/connective-marketing/settings/secrets/actions/new) under the name `BUFFER_API_KEY`. Never paste it in a chat.

**When you like the first drama enough to show it:** open SG SME Stories on Instagram as a business or creator account, and connect it in Buffer. Its bio: "By Connective Labs". Nothing else waits for this.

**Then:** yes to the report each quarter, and "go" each week.
