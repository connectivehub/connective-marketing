# Capture

Gets raw material into Notion. Jobs: `capture-sources` (daily 23:00 SGT), `news-sweep` (daily 07:00 SGT).

**Inputs:** meeting notes since the last run (Granola, or Notion meeting notes as fallback); news search results; Leon's written or voice answers to take prompts and profile questions.
**Outputs:** Source records in Notion (`NOTION_SOURCES_DB`); 3 to 5 take prompts a day in Notion.
**Model:** none for sources; cheap for the news sweep.

## Sub-tasks

- **Call notes:** copy transcript and notes, keyed on meeting id so reruns never duplicate. `source_ref` is the meeting id, never a client name. Skip calls Leon marks off the record: put "off the record" (or "off record") in the call’s title.
- **News sweep:** read the latest Singapore business and AI news (Perplexity sonar-pro, as the old csocial tool did). Keep items that matter to SME owners. Write each as a question to Leon, with a link to the item, e.g. "Your take on the new grant cap?" A strong item can become a Threads take within hours, after Leon answers.
- **News mini-interview:** for each strong news item, offer Leon 3 to 4 short, provocative takes he could plausibly hold (from his profile and past takes), most likely to spark debate first. He picks one, edits it, or writes his own, in Telegram (buttons, text or a voice note) or Notion. Only his chosen or edited words go to the Take Bank, tagged `news_answer`. Never post an option he didn't pick. Then it propagates through produce like any take.
- **History import:** import past posts from every account (LinkedIn and Meta exports, X archive, TikTok, YouTube Shorts, GroundLevel Substack) into `NOTION_HISTORY_DB` once, then add each post when it publishes. Keep a short summary and topic for matching.
- **Interview answers:** Leon's answers to the profile questions go to `profile/leon.md` via the judge stage, not the Take Bank.

## Rules

- Never store full transcripts in logs.
- Client call recordings are never used for voice cloning.
