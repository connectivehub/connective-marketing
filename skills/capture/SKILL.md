# Capture

Gets raw material in for this week's batch.

**Inputs:** Leon's recorded calls since the last batch (Granola), and the week's news.
**Outputs:** at most one story or line that's safe to use, and any news that changes what we think.

## Sub-tasks

- **His stories:** read his calls since the last batch. Take only his own words and his own experience. The [rules on stories](../../ARCHITECTURE.md#his-stories) decide what may be used, and if it isn't clearly safe, leave it out. Nothing from a call is saved in this repo except the words that go in a post.
- **News:** read the week's Singapore business and AI news ([feeds](../../config/feeds.json)). Use one of the quarter's three news slots only when an item changes a view we hold or proves one wrong.
- **History import:** import past posts from every account (LinkedIn and Meta exports, X archive, TikTok, YouTube Shorts, GroundLevel Substack) once, then add each post when it publishes. Keep a short summary and topic for matching.
## Rules

- Never store full transcripts in logs.
- Client call recordings are never used for voice cloning.
