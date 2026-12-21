# Produce

Turns kept takes into drafts for each identity and platform. Job: `produce-drafts` (when Leon marks a take Keep).

**Inputs:** a kept TakeBankEntry and the identities it allows.
**Outputs:** one Draft per identity and platform, under each platform's length limit.
**Model:** cheap for posts and slide text; Opus for video scripts (in the weekly session).

## Propagate

One approved take becomes a version for every identity and channel it fits, each written to that identity's bible and platform. Leon gives no input here beyond the weekly batch approval. Check each draft against the history archive before saving.

## Pick the identity, then open its folder

| Identity | Folder | Accounts | Format |
| --- | --- | --- | --- |
| Leon | [leon/](leon/) | LinkedIn, X (Premium) | Written opinion posts; X replies drafted for him to send |
| Connective Labs | [connective-labs/](connective-labs/) | Instagram, Facebook, YouTube Shorts | Talking-head clips in Leon's labelled voice clone, talk footage |
| Uncle Raymond (Kopi and Cashflow, working name) | [uncle-raymond/](uncle-raymond/) | Instagram, Threads, Facebook, X | Carousels, short Reels, text tips |

Each folder holds `bible.md` (who they are), `language.md` (how they talk), plus voice, look and format files. Read the bible and the language profile before writing anything. New profiles follow [linguistic-profile/SKILL.md](linguistic-profile/SKILL.md).

## New identity

Copy [character-bible.md](character-bible.md) into a new folder and follow the playbook in ARCHITECTURE.md section 6. Run two weeks of drafts through Leon's approval before anything posts.

## Rules

- Keep Leon's meaning. Shaping is fine; inventing a claim is not.
- Any call to action built from his point gets a "keep or kill" note for Leon.
- Mark `ai_label_required: true` on any draft with realistic AI voice or video.
