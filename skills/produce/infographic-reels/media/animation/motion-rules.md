# Motion rules

How much should be moving, and how often. Settle both before you build, along with the storyboard. This is the one full copy, and the production pages link here.

**They make a video exciting to watch. They don't make it worth watching.** That's [the story's job](../../SKILL.md), and it comes first.

## The rules

| Rule | In each scene | And at least one every |
| --- | --- | --- |
| **Key moves.** One thing acts, another answers, and you can read what came of it | 3 or more | 0.75 s |
| **Kinds of move.** Drop, flip, draw, heat. Never the same kind twice in a scene | 4 or more | 0.6 s |
| **Something on every word** | 2 things or more on each word, 2.5 on average | |
| **Parts working together** | 12 or more | |
| **Real 3D** | Half the video or more | |

A key move is a small story: *the coin flips, the lamp goes green, so it's approved*. A tile that only fades in isn't one.

Small answers count toward "something on every word": a shadow landing, a line warming, a neighbour nodding. They need no name of their own.

## Two paces

| | `quick` | `steady` |
| --- | --- | --- |
| **For** | People who scroll fast and watch twice | Owners who watch once, at arm's length |
| A key move at least every | 0.75 s | 1.3 s |
| A new kind of move at least every | 0.6 s | 0.85 s |
| A new word every | 0.33 s | 0.42 s |
| Rest after a scene's last word | 0.4 s | 0.7 s |
| Each thing you name stays up for | 0.4 to 0.8 s | 1.1 s or more |
| Things on each word | 2 or more | **the same** |
| How fast a thing moves | 0.3 to 0.5 s | **the same** |

**Slow the rests, never the moves.** A coin that flips in 0.4 s feels solid. At 0.6 s it feels like treacle. What a viewer needs is time after the flip to see what it shows.

**Where the numbers come from:** one animated scene set, timed both ways on 2 January 2027. It went from 14.7 to 21.1 seconds, about 1.4 times as long, with the same moves. Key moves fell from 1.5 a second to 1. Each thing named went from one or two stills to three, in a sheet taken every 0.4 s. It was checked by still frames. No owner has watched it yet, so treat `steady` as a starting point.

**Use `steady` for business owners** unless the storyboard says otherwise. With a voice, the voice sets the words, at [about 2.5 a second](../../build.md#the-voice).

## When not to use them

- **The turn.** Everything stops for half a second before it, whatever the count says.
- **A figure someone has to read.** Let it stand still.
- **A quiet, sad or serious beat.** Two things moving well beat twelve.

If the rules and a clear picture pull apart, the clear picture wins. Write down which rule you broke and why.

## Count before you build

Write the moves in `motion.json` beside the storyboard, [like this one](../../../../../video/example/motion.json), then:

```bash
node scripts/reel.ts motion <piece>/motion.json
```

It needs nothing installed. `wordStarts` in [`lib/reels/motion.ts`](../../../../../lib/reels/motion.ts) gives the word times for a pace when there's no voice yet.

When the video is made, `npm run reel -- render` also compares it with stills drawn one by one, and fails if a piece of an old frame is stuck on screen.

The count goes by what you wrote down, so it can't tell whether a move reads. Look at [the sheet](../../build.md#look-at-it) for that.
