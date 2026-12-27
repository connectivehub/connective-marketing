# Publish

Releases the batch Leon said go to. The commands and every refusal are in [SPEC.md](../../SPEC.md#how-his-go-is-enforced).

## Steps

1. Show him the batch in one message, wherever he and the runner talk: `npm run week -- show <folder>`, whole, with the videos.
2. When he says go, write `approval.json` from his own message, then run `release` and push only that week's folder in `posts/`. "go, drop 3" drops the third post. A bare go never covers a `sensitive` post.
3. Read `sent.json` when GitHub Actions is done, and check it matches what he approved. Tell him only if something went wrong.
4. Make the next week.

If he asks for a change instead, change it, build again and show the new batch. The old go doesn't carry over.

## Rules

- Nothing is scheduled any other way.
- Realistic AI video or voice carries the platform's AI label. Facebook Pages showing AI people need the "AI-generated Page" label.
- Hashtags: 5 at most. Put keywords in the caption.
- Replies on X are never scheduled. Leon sends them himself.
