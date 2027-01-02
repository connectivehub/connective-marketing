# Produce

Writes the week's posts, one for each place they go.

**Inputs:** the chapter or news item, the story if there is one, and the identity's files.
**Outputs:** the text files, `week.json` and the drama's `drama.json`, laid out as in [SPEC.md](../../SPEC.md#a-week). For any short video, start with [short-video.md](short-video.md) (pre-publish commands and IG QA live there). For an infographic Reel, go on to [its folder](infographic-reels/SKILL.md) and [build.md](infographic-reels/build.md). A drama follows [its own folder](drama/SKILL.md) instead.

## Propagate

One idea becomes a version for each place it fits, written to that identity's bible and platform. Never paste the same words in two places. Read `npm run week -- past` first, so nothing repeats, and `work/library/formats/<format>.md` in the private folder for what works there. No page yet? [Make one](../research/formats.md).

## Pick the identity, then open its folder

| Identity | Folder | Accounts | Format |
| --- | --- | --- | --- |
| Leon | [leon/](leon/) | LinkedIn, X (Premium) | Written opinion posts; X replies drafted for him to send |
| Connective Labs | [connective-labs/](connective-labs/) | Instagram, Facebook, YouTube Shorts | Talking-head clips in Leon's labelled voice clone, talk footage |
| TK Ong (Kopi and Cashflow, working name) | [tk-ong/](tk-ong/) | Instagram, Threads, Facebook, X | Carousels, short Reels, text tips |

Each folder holds `bible.md` (who they are), `language.md` (how they talk), plus voice, look and format files. Read the bible and the language profile before writing anything. New profiles follow [linguistic-profile/SKILL.md](linguistic-profile/SKILL.md).

## New identity

Copy [character-bible.md](character-bible.md) into a new folder and follow the playbook in [ARCHITECTURE.md](../../ARCHITECTURE.md#7-playbook-spin-up-a-new-identity). Its first posts go in a weekly batch like any others.

## Rules

- **A drawn or animated video follows [the motion and pace rules](short-video.md#how-much-moves-and-how-fast),** at the `steady` pace for business owners. Settle them with the storyboard.
- Keep Leon's meaning. Shaping is fine; inventing a claim is not.
- Any call to action built from his point is shown in the batch, never added after.
- Mark `ai_label: true` on any draft with realistic AI voice or video.
- A carousel is posted as swipeable images, on every platform. Never turn one into a timed video or Reel, not even to get automatic music. When a tool can't do what was asked on images (music, scheduling, upload), say so and let Leon choose before changing the format. Carousels skip YouTube Shorts: post them where image carousels go (Instagram, TikTok and each identity's other accounts), and send Shorts nothing in their place.
