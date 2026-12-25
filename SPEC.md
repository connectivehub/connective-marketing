# Build spec

**v0.2, 2026-12-25.** The files of a week, the commands that act on them, and how Leon's go is enforced. Why it's shaped this way is in [ARCHITECTURE.md](ARCHITECTURE.md).

## A week

One folder for each week: `weeks/<edition>/w<NN>/`. Nothing about a week lives anywhere else.

| File | Written by | What it is |
| --- | --- | --- |
| `week.json` | The writer | The list of posts and where each one goes |
| `<n>-<id>.txt` | The writer | The exact words of one post, and nothing else |
| `drama.md` | The writer | The Muse spec, if the week has a drama ([the format](skills/produce/muse/SKILL.md)) |
| `clips/*.mp4` | Muse, saved by Claude Duet | The clips as they came |
| `out/*.mp4` | `week:build` | The finished videos |
| `batch.json` | `week:build` | The frozen batch, with a fingerprint |
| `approval.json` | Claude Duet, after Leon's go | What he said, and which posts it covers |
| `sent.json` | `week:schedule` | What Buffer accepted |

### week.json

```jsonc
{
  "id": "2027-q1/w01",
  "source": "docs/house-note/v0.1/chapter-4-limiting-step.md", // the chapter, or the news story
  "pieces": [{
    "id": "argument",
    "channel": "linkedin",        // linkedin | x | instagram
    "purpose": "instigate",       // from Leon's voice file
    "text": "1-argument.txt",
    "day": "tue", "time": "08:30", // Singapore time, in the week he approves it for
    "video": { "kind": "infographic", "file": "out/hours.mp4", "props": {} }, // optional
    "claims": [{ "text": "91%", "source": "https://…", "checked_on": "2026-12-25" }],
    "illustrative": false,        // true when the numbers are made up, and the post says so
    "fiction": false,             // for agents. Never shown to readers
    "ai_label": false,            // realistic AI video or voice
    "sensitive": false            // policy, or meant to split readers
  }]
}
```

Posts are numbered in the order they're listed. That's the number Leon uses in "go, drop 3".

### approval.json

```json
{ "fingerprint": "…", "said": "go, drop 3", "at": "2027-01-04T20:15:00+08:00", "dropped": ["take"], "sensitive": [], "start": "2027-01-11" }
```

- `fingerprint` is copied from the batch he was shown.
- `sensitive` lists any sensitive post he said yes to by name. A bare "go" doesn't cover one.
- `start` is the Monday of the next week with nothing in it.

Only Claude Duet writes this file, and only from Leon's own message.

## Commands

| Command | Does | Refuses when |
| --- | --- | --- |
| `npm run week -- check <folder>` | Reads every post and prints the batch as Leon will see it | A guardrail or the grader fails, a number has no source, a source was checked over 21 days ago, or a video says something it shouldn't |
| `npm run week -- build <folder>` | Makes the videos and writes `batch.json` | The check fails, or a clip is missing |
| `npm run week -- draft <folder>` | Puts the batch in Buffer as drafts. For the rehearsal only. A draft never posts itself | The files changed since the batch was frozen |
| `npm run week -- schedule <folder>` | Schedules what Leon approved | Anything in the next section |

`npm run week -- show <folder>` prints the message for Leon and changes nothing.

## How his go is enforced

`week:schedule` looks at everything before it sends anything. It refuses the whole week if:

1. there is no `approval.json`;
2. any word, video, channel, day or time differs from the batch he approved;
3. the approval names a post that isn't in the batch;
4. a sensitive post isn't dropped and isn't named in `sensitive`;
5. the check no longer passes;
6. a post's time has already gone by;
7. a channel would hold more than ten scheduled posts, which is Buffer's free limit.

A channel that isn't connected is skipped and reported, and the other posts still go. A post already in `sent.json`, or already in Buffer with the same words, isn't sent twice, so a run that broke halfway can run again.

**What this can't catch:** anyone who can push to this repo could write a false approval. The guard protects against mistakes, not against someone with Leon's access.

## GitHub Actions

`.github/workflows/week.yml` runs on a push to `main`:

- a week's posts, spec or clips changed: check, build, and commit `out/` and `batch.json`;
- `approval.json` changed: schedule, and commit `sent.json`.

`BUFFER_API_KEY` is the only secret. The private list of client names isn't there, so Claude Duet runs `week:check` with it before pushing.

## Record shapes

`lib/schemas/types.ts` holds the shapes that the grader, the opinion library and the repeat check share. `lib/week/types.ts` holds the ones on this page.

## Errors

- A run that can be repeated is safe to repeat.
- A failed call to Buffer stops the run and says which posts went and which didn't. Nothing retries by itself.
- Logs never print a key or a call transcript.
