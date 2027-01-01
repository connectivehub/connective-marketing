# Build spec

**v0.3, 27 December 2026.** The files of a week, the commands that act on them, and how Leon's go is enforced. Why it's shaped this way is in [ARCHITECTURE.md](ARCHITECTURE.md).

## Two places

| Place | Holds |
| --- | --- |
| The private folder, named in `PRIVATE_DIR` | `work/`, where [everything made is filed](AGENTS.md#where-the-work-goes), `past.jsonl`, private `gates/`, and `words.txt`, the names and phrases that must never appear. It's the Marketing System folder in [the private half](AGENTS.md#two-repos), or a working copy of it |
| `posts/` in this repo | Only what Leon approved, one folder for each week |

## A week

`<PRIVATE_DIR>/work/<edition>/pieces/w<NN>/`. An edition is named like `2027-q1`. The week's own files sit in it, and each post has a folder named after its `id`, so its words, clips and video stay together.

| File | Written by | What it is |
| --- | --- | --- |
| `week.json` | The writer | The list of posts and where each one goes |
| `<id>/post.txt` | The writer | The exact words of one post, and nothing else |
| `<id>/drama.json` | The writer | The story, the brief and the scenes, if the week has a drama ([the method](skills/produce/drama/SKILL.md), [an example](skills/produce/drama/drama-example.json)) |
| `<id>/clips/*.mp4` | The clip maker, saved by the runner | The clips as they came |
| `<id>/seen.json` | A session that looked at the frames | A yes or no for each beat of each clip |
| `<id>/<id>.mp4` | `build` | The finished video. Two posts can share one: both name the same file |
| `judge.json` | A fresh session that didn't write the posts | Yes, no or unsure for each question, with the line that decided it |
| `report.json` | `check` | Every rule's result for every post |
| `batch.json` | `build` | The frozen batch, with a fingerprint |
| `dropped.json` | Whoever drops a post before the batch is shown | The dropped posts' entries, moved out of `week.json`, each with a `why`. Their folders stay. A post he drops at his go is recorded in `approval.json` instead |
| `approval.json` | The [runner](STACK.md#who-does-what-today), after Leon's go | What he said, and which posts it covers |

### week.json

```jsonc
{
  "id": "2027-q1/w01",
  "made": "2027-01-04",            // the day it was started, for the index
  "source": "chapter 4",
  "pieces": [{
    "id": "argument",
    "channel": "linkedin",         // linkedin | x | instagram | tiktok
    "purpose": "instigate",        // from Leon's voice file
    "point": "…",                  // what it says, in one plain sentence
    "topics": ["checking"],        // for the index of the work. Never published
    "example": "…",                // the one case it leans on, if any. Used once, ever
    "text": "argument/post.txt",
    "day": "tue", "time": "08:30", // Singapore time, in the week it goes out
    "video": { "kind": "infographic", "file": "argument/argument.mp4", "props": {} }, // or "drama"
    "claims": [{ "text": "91%", "source": "https://…", "checked_on": "2026-12-25" }],
    "illustrative": false,         // true when the numbers are made up, and the post says so
    "story": false,                // a scripted story
    "ai_label": false,             // realistic AI video or voice
    "sensitive": false,            // policy
    "hook": { "test": "h001", "variant": "a", "kind": "…", "line": "…" }, // only on the two sides of a hook test
    "hot": { "proof": "…", "reply": "…" } // only on a hot post
  }]
}
```

What a video needs in `props` is typed at the top of [Infographic.tsx](video/src/Infographic.tsx) and [Drama.tsx](video/src/Drama.tsx). A Reel drawn by [reel.py](video/reel/reel.py) has `script`, the path of its own `reel.py`, and `props.words`, every word it shows, from the `words` command at the top of that file. That route is [retired for new Reels](skills/produce/infographic-reels/build.md#tools), which name a `storyboard` instead: the path of its `storyboard.json`, with `scenes.tsx` beside it, and `"props": {}`. Paths in `week.json` start from the week's folder, so a drama's clip is `who-picks-up/clips/1.mp4`. Posts are numbered in the order they're listed. That's the number Leon uses in "go, drop 3".

### approval.json

```json
{ "fingerprint": "…", "said": "go, drop 3", "at": "2027-01-04T20:15:00+08:00", "dropped": ["take"], "reasons": {}, "sensitive": [], "start": "2027-01-11" }
```

- `fingerprint` is copied from the batch he was shown.
- `sensitive` lists any sensitive post he said yes to by its number or name. A bare "go" doesn't cover one.
- `start` is the Monday of the next week with nothing in it.
- `"rehearsal": true` sends the posts to Buffer as drafts, which never post themselves.

Only the runner writes this file, and only from a message Leon sent it himself. A note from another agent that he agreed isn't one.

### past.jsonl

One row for each post, only ever added to. A later row with the same `id` updates the earlier one. `release` adds the week's rows. The shape is `PastRow` in [past.ts](lib/week/past.ts).

A side of [a hook test](skills/produce/infographic-reels/testing.md) keeps its `hook` on its row, and its numbers go in `results`.

It matches on words, not on meaning. The writer reads `week -- past` before writing, which catches the same idea in different words.

### The quarter's plan

`<PRIVATE_DIR>/work/<edition>/pieces/plan.md`, written once Leon has said yes to the report. One row a week: the Monday, the chapter or "news", the GroundLevel article if it's that week, the videos, and anything it waits for. Take the chapters in the report's order, and move one back if a figure in it still has to be rechecked.

**Make week 1 as soon as he says yes. Post it from the day the report is published, not before,** because the posts send people to it. (Set by Claude, 27 December. Leon can overrule it.)

### Pieces sent by hand

A GroundLevel article, the one-pager and a talk don't fit `week.json`, and the commands don't see them. Each gets a folder in the week's folder, such as `w02/groundlevel-<business>/`, with its words in one markdown file of the same name, under [the header](AGENTS.md#where-the-work-goes), and the sources at the foot.

1. A session that didn't write it reads it against [the eight gates](skills/craft/gates/README.md), by eye, and writes yes or no for each one in `checks.md` beside it, with the line that decided it.
2. It's shown to Leon whole, in the same message as the batch, under its own name. **His go covers it only if his message names it,** such as "go, and the article".
3. Write what he said, the time and the file's `sha256sum` in `checks.md`. If the file changes after that, he sees it again.
4. Somebody signed in posts the article. The one-pager goes to Leon as a file he can forward. Copy exactly what went out to `work/<edition>/published/<day>-<name>/`, with the link, and add a row to `past.jsonl` for each.

## Commands

| Command | Does | Refuses when |
| --- | --- | --- |
| `npm run week -- past` | Prints what was said in the last 90 days, every example used, and what Leon turned down | |
| `npm run week -- hooks` | Prints each [hook test](skills/produce/infographic-reels/testing.md), which side won, and how each kind of hook has done | |
| `npm run week -- judge <week>` | Prints the questions for the judge: all of them for a post whose words changed, and only the new ones for a post judged before a rule was added. Add new answers to the ones already in `judge.json` | |
| `npm run week -- check <week>` | Runs [the eight gates](skills/craft/gates/README.md), saves `report.json`, and prints the batch as Leon will see it | Any rule fails, or the judge hasn't answered |
| `npm run week -- cases` | Tests the checklist on lines Leon approved and turned down | One comes out wrong |
| `npm run week -- silent`, `prompt` or `frames <week>` | For a drama: its scenes without the story, the brief for the clip maker, and frames of the film that came back | `prompt` refuses until the code checks pass, and `silent` until the scenes are written |
| `npm run week -- build <week>` | Makes the videos and writes `batch.json` | The check fails, or nobody has reviewed the film, or it isn't as good as our best |
| `npm run week -- show <week>` | Prints the message for Leon, and changes nothing | |
| `npm run week -- release <week> posts/<edition>/w<NN>` | Copies what he approved to this repo. An edition here has the same name as in the private folder | Anything in the next section |
| `npm run week -- send posts/<edition>/w<NN>` | Puts a release in Buffer. GitHub Actions runs it | The same |

The scripts that time a Reel script, preview a caption, rank collected Reels and clean pasted text run straight with `node`: [how](skills/produce/short-video.md#check-the-words-before-you-build).

## How his go is enforced

**`release` runs in private,** and writes nothing if:

1. there is no `approval.json`, or it doesn't record what he said;
2. any word, video, channel, day or time differs from the batch he approved;
3. it names a post that isn't in the batch;
4. a sensitive post isn't dropped and isn't named in `sensitive`;
5. a check no longer passes, or the private word list is empty;
6. a post's time has already gone by;
7. the week was already released.

A release holds the approved words, videos and times, and no trace of the posts he dropped.

**`send` runs in GitHub Actions,** and sends nothing if a word or video differs from the release, a time has gone by, or a channel would hold more than ten scheduled posts, which is Buffer's free limit.

A channel that isn't connected is skipped and reported, and the other posts still go. A post already in `sent.json`, or already scheduled in Buffer with the same words, isn't sent twice, so a run that broke halfway can run again.

**Keep a video where `build` left it, or in git.** Some storage adds a note to a video when it's saved, such as who or what made it. Every frame stays the same, but the file's hash changes, so `release` refuses it.

**What this can't catch:** anyone who can push to this repo could write a false release. The guard protects against mistakes, not against someone with Leon's access.

## GitHub Actions

- `ci.yml` checks the code on every push.
- `post.yml` runs `send` when a `release.json` reaches `main`, and commits `sent.json`. After a break, run it by hand with the folder's name.

`BUFFER_API_KEY` is the only secret.

## Record shapes

`lib/week/types.ts` holds the shapes on this page. `lib/schemas/types.ts` holds the ones that the grader, the opinion library and the repeat check share.

## Errors

- A run that can be repeated is safe to repeat.
- A failed call to Buffer stops the run and says which posts went and which didn't. Nothing retries by itself.
- Logs never print a key.
