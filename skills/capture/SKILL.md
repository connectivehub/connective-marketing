# Capture

Gets raw material into Notion. Jobs: `capture-sources` (daily 23:00 SGT), `news-sweep` (daily 07:00 SGT).

**Inputs:** meeting notes since the last run (Granola, or Notion meeting notes as fallback); news search results; Leon's written or voice answers to take prompts and profile questions.
**Outputs:** Source records in Notion (`NOTION_SOURCES_DB`); 3 to 5 take prompts a day in Notion.
**Model:** none for sources; cheap for the news sweep.

## Sub-tasks

- **Call notes:** copy transcript and notes, keyed on meeting id so reruns never duplicate. `source_ref` is the meeting id, never a client name. Skip calls Leon marks off the record.
- **News sweep:** read the latest Singapore business and AI news (Perplexity sonar-pro, as the old csocial tool did). Keep items that matter to SME owners. Write each as a question to Leon, with a link to the item, e.g. "Your take on the new grant cap?" A strong item can become a Threads take within hours, after Leon answers.
- **Interview answers:** Leon's answers to the profile questions go to `profile/leon.md` via the judge stage, not the Take Bank.

## Rules

- Never store full transcripts in logs.
- Client call recordings are never used for voice cloning.
