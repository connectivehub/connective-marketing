# Find posts that beat their account, and take them apart

A big account's usual post tells us little. A small account's post that did 10 to 100 times its usual is a lead: something in it travelled without a following to push it. Leon asked for this on 1 January 2027. [The format research steps](formats.md) still apply, and this is how to find the posts and break one down. Later runs looked for [real Singapore uncles](singapore-uncles.md) and [Malaysian Chinese ones](malaysian-chinese-uncles.md).

**You send back:** up to ten breakdowns, and no more than three things to [test](../produce/infographic-reels/testing.md). Both go in the private folder, on the format's page under `work/library/formats/`. Patterns with no names also come here, marked untested until they have [worked for us](formats.md#the-page): Leon asked on 1 January 2027 for the research in this repo. [The first set](hook-findings.md).

## What counts

| | The bar | Why |
| --- | --- | --- |
| **Creator** | In our space: Singapore or Southeast Asian owners, running a small firm, or AI at work for people who aren't engineers. Under about 50,000 followers | Small accounts show what the post did by itself |
| **Usual views** | The median of that account's 12 or more posts around the same time, without the one being studied | One hit mustn't raise its own bar |
| **Outlier** | 10 times the usual or more, and at least 5,000 views | 10 times 40 views is noise |
| **The weak sibling** | One post by the same account, same kind of subject, at or under its usual | The difference between the two teaches more than either |

The figures 50,000, 12 and 5,000 are a first guess. Change them here when they let in the wrong posts.

## Finding them

1. **A search tool that reads public social data,** if one is connected. [STACK.md](../../STACK.md#tools) says which. Read its price for each call before the first one, and plan the searches on paper first.
2. **By hand, or with no tool:** open each account's public list of videos, which shows view counts, and write them down.

Either way, go in this order, so nothing is spent on posts that won't be used:

1. Find 20 to 30 small accounts that match, by searching the words owners would use.
2. List each one's recent posts with views. Work out the usual.
3. Keep only the outliers. `node scripts/ig-tools/swipe.ts reels.tsv --min 10` does it from a tab-separated file with `account`, `followers`, `median`, `views`, `hook` and `link`.
4. Only now fetch transcripts or video, for ten outliers and their weak siblings.

Never write a count that wasn't read. A missing number reads "not shown".

## What the first run taught

From the first search with a tool, on 1 January 2027.

- **Read the post's words before counting it.** Many of a small account's big posts are off its usual subject.
- **Silent and music-only videos have no transcript.** Speech-to-text may return nonsense or song words for them. Swap them out.
- **Work out the usual only for accounts with a post that already looks big.** Reading an account's list is the largest call.
- **A single-post read gives TikTok's on-screen sticker text.** Text burned into the video isn't reported.
- **Klint gives no video file,** so cuts and first frames can't be read from it. Write "not seen", and use speaking speed as the only pace figure.
- **Under 12 posts to compare with, say how many** beside the multiple.
- **Winners alone show what's common, not what works.** Read the weak sibling before calling a pattern, and test it either way.

### What one TikTok profile read returns

Checked with two reads on 1 January 2027 (`klint_get_account`, platform `tiktok` and a handle). The full replies are in the private repo under `work/library/klint/hooks/`.

- **The profile:** name, handle, link, bio, join date, whether it's verified, private or a business, followers, following, total likes and number of posts.
- **Its newest posts, 15 in the check:** link, date, caption, video or slideshow, length, sound, hashtags, mentions, language, comments, shares and saves. That is more than the 12 needed for the usual, from one call.
- **Views came only rounded,** and likes on some posts too. The exact view count was empty on all 15.
- **No transcript** in the reply, and no cost shown for the call.
- **A handle it can't read** comes back as unavailable, `not_found_or_private`.

### Save every run in full

Leon asked on 2 January 2027 for the detail, not summaries. Keep what each call returned in `work/library/klint/<run>/` in the private half, **as it arrives**: a result that is only on screen is lost when the session's memory is cut. Write the search words beside each result, because the reply doesn't carry them. Put the per-video detail that has no captions or transcripts on a page here, like [this one](outlier-50-detail.md).

## The breakdown

One page per outlier, filled from the video itself.

| Field | What goes in |
| --- | --- |
| Link, date, account, followers | |
| Views, usual views, times the usual | |
| Length | Seconds |
| Kind of hook | One from [hooks.md](../produce/infographic-reels/hooks.md#kinds-of-hook), or a new one, described |
| First frame | What you see before any sound |
| First line | Their words, for study only. They never go into a piece. In this repo, only first lines, in [the list Leon asked for](hook-findings.md#the-50); full transcripts stay private |
| On screen by second 3 | Every thing that appears, with its second |
| First change | The second the picture first changes |
| Beats | A table: from, to, what's said, what's shown, what changed |
| Pace | Cuts for each 10 seconds, and the longest single shot |
| Ending | How the last picture answers the first |
| Weak sibling | Link, times the usual, and the one biggest difference |
| Not seen | Sound you didn't hear, parts you couldn't open |

### Getting the pace from a file

With `ffmpeg` installed and the video saved to a scratch folder:

```
# a frame every half second for the first three
ffmpeg -i v.mp4 -vf "select='lt(t,3.1)*not(mod(n,15))',scale=270:-1,tile=7x1" -frames:v 1 -vsync vfr first3.png
# a frame every two seconds after that
ffmpeg -i v.mp4 -vf "fps=1/2,scale=270:-1,tile=6x5" -frames:v 1 all.png
# the second of each cut
ffmpeg -i v.mp4 -vf "select='gt(scene,0.25)',showinfo" -f null - 2>&1 | grep -o "pts_time:[0-9.]*"
```

The first line assumes 30 frames a second. A cut count misses changes inside one shot, so look at the frames too.

For a shot-by-shot read of one hard video there is [rea-video](https://github.com/JuneYaooo/rea-video), an open-source tool that takes a local file and needs Python and ffmpeg. Its tools-only mode is free and offline. Don't give it a paid model.

## Keep it fair

A pattern is fair to borrow. Their words, drawings, faces and names for things are theirs. Nobody's video is saved to either repo. Open public pages only, and never comment, follow or message.
