# Capture

Gets raw material in for this week's batch.

**Inputs:** the private folder, and the week's news.
**Outputs:** at most one story or line that's safe to use, and any news that changes what we think.

## Sub-tasks

- **His stories:** his own experience, in his own words, with nobody in it who could recognise themselves. If that isn't clear, leave it out. A week without a story is fine. A made-up one isn't.
- **News:** read the week's Singapore business and AI news ([feeds](../../config/feeds.json)). Use one of the quarter's three news slots only when an item changes a view we hold or proves one wrong.
- **History import:** import past posts from every account (LinkedIn and Meta exports, X archive, TikTok, YouTube Shorts, GroundLevel Substack) once, then add each post when it goes out. They go in the private `past.jsonl`.

## Rules

- Never store full transcripts in logs.
- Client call recordings are never used for voice cloning.
