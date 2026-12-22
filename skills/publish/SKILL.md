# Publish

Puts approved posts in the scheduler. Jobs: `render-assets` (on approval), `publish-queue` (after render).

**Inputs:** approved Draft plus its assets.
**Outputs:** scheduled post with `scheduler_post_id`; assets saved in the file store.
**Model:** none.

Batch approval can come from Telegram (Approve all, per-draft Reject) or the approvals page.

## Steps

1. Render: slide PNGs 1080 x 1350 from [templates/carousel/](../../templates/carousel/); voice MP3 (ElevenLabs); avatar MP4 (HeyGen, Leon's pages only); stock photo with credit (Unsplash or Pexels).
2. Run guardrails. Block the post if any fails: a blocklisted client name appears; an AI-generated asset has no AI label; the text breaks the bible's never-says list.
3. Queue in the scheduler (Buffer by default). Keep two weeks of approved posts queued.

## Rules

- Refuse any draft without `status: approved` and `approved_by`. No flag skips this.
- Turn on Instagram, Facebook and Threads AI labels for realistic AI video or voice. Facebook Pages showing AI people need the "AI-generated Page" label.
- Hashtags: 5 at most. Put keywords in the caption.
- Each account gets its own version, not straight copies, because repost-heavy accounts aren't recommended.
- X replies are never queued. Leon sends them himself.
