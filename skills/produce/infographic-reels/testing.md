# Test one hook against another

The same video, posted twice with a different first three seconds. The one that holds people longer wins, and a kind of hook that keeps winning becomes how we write.

## One test

| | Rule |
| --- | --- |
| **What differs** | Only the first 3 seconds: the opening picture, the first line, or both. Everything after is the same, and the same ending pays off both |
| **a** | The hook we use today: [say what an owner would say](hooks.md#start-here-say-what-an-owner-would-say), until a test replaces it |
| **b** | One change from [the outlier research](../../research/outliers.md) or from our own numbers |
| **Where** | One channel for both. TikTok first, because it shows a small account's videos to strangers |
| **When** | Both in one week, at the same time of day, two days apart. Swap which goes first from one test to the next |
| **Captions** | Each starts with its own hook line, so they aren't the same words |
| **How often** | One test a week, which is two of the week's videos |

Instagram gets one of the two, not both, so followers don't see the same video twice. Once the Instagram account can post [Trial Reels](https://about.fb.com/news/2024/12/trial-reels-try-content-non-followers-first/), which only people who don't follow us see, run tests there too. One outside [guide](https://superprofile.bio/guides/instagram-trial-reels) says that takes 200 followers.

## Write it down

Each side is its own post in [week.json](../../../SPEC.md#a-week), with its own folder and storyboard. The second storyboard is a copy of the first with the opening changed.

```json
"hook": { "test": "h001", "variant": "a", "kind": "owner question, still picture", "line": "You had the cheaper price." }
```

`check` refuses a test that isn't two sides, on one channel, at one time, with different first lines and captions. Leon sees both in the batch and his go covers both. Nothing else is asked of him.

## Read it

Seven days after the second one posts, add a row to `past.jsonl` for each side, with the same id and:

```json
"results": { "reach": 310, "avg_watch": 6.2, "seconds": 33, "views": 340, "shares": 2, "saves": 1 }
```

Buffer reports reach, average time watched, views, shares and saves. `seconds` is the video's length. Then run `npm run week -- hooks`.

| | |
| --- | --- |
| **Held** | Average seconds watched over the video's length. This decides |
| **A pair counts** | Both sides reached 100 people or more |
| **A winner** | It held at least a tenth longer than the other. Closer than that is no call |
| **Take it up** | The kind has won 3 pairs and more than it lost. Make it the new **a**, and add it to [hooks.md](hooks.md) |
| **Drop it** | It has lost 3 pairs and more than it won |

Views, shares and saves are written down beside it and don't decide. If one side of a pair reached under a third of the other, say so: TikTok may have shown a near-copy less, and the pair is weak evidence.

**This is a lead and not proof.** At a few hundred people a post, luck moves the numbers a lot. That is why one pair never changes a rule. The bars of 100, a tenth and 3 are first guesses. Change them here and in [`lib/week/hooks.ts`](../../../lib/week/hooks.ts) together.

## Our own hits count too

A post of ours that reached 10 times our usual views on its channel gets [the same breakdown](../../research/outliers.md#the-breakdown).
