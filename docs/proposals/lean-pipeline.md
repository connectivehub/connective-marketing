# Proposal: a lean pipeline from brief to Buffer draft

**v0.1, proposal, 25 December 2026.** Nothing here is in force until Leon answers [the four questions](#what-leon-decides). It answers the plan he and Camille worked out that day. Once agreed, each part moves to its home (ARCHITECTURE, STACK, TODO, DECISIONS) and this page is deleted.

## In short

One folder per piece holds the words. GitHub Actions does the heavy work for free. Buffer holds the drafts. Leon is the only one who schedules.

```
Nova: brief.md  ->  Opus on Leon's PC: script.md  ->  checks, by GitHub Actions
      ->  infographic: built by GitHub Actions   |   drama: Muse clips, joined by GitHub Actions
      ->  copy in IONOS S3  ->  Buffer draft  ->  Leon schedules, or doesn't
```

At two or three videos a week this needs no server, no timed jobs, no database and no bot. Most of what the repo was going to build next can stop.

This repo is public, by Leon's choice (25 December), so [GitHub's standard machines are free](https://docs.github.com/en/billing/concepts/product-billing/github-actions) for it. They run Linux, which also gets round v2 not running on Windows.

## 1. What each piece is for

The goal agreed on 22 December stands: more first calls with owners who already trust us. Today's plan puts video first. The two pull apart in one place, so it's written down here.

- In 2025 every paying client came through an introduction ([positioning.md](../../positioning.md)). A drama account for strangers doesn't do that job directly.
- An infographic on Leon's LinkedIn does: an advisor can forward it, and an owner who already knows him sees it.

| Shape | Its job for first calls | What we count | Stop when |
| --- | --- | --- | --- |
| Infographic video | Something an advisor sends an owner | Forwards, comments and messages from owners or advisors | Eight pieces bring no message from either |
| Founder take | Shows what Leon would tell you across the table | The same | Leon stops enjoying it |
| Muse drama | An owner sees their own shop and remembers the name | Shares, and first calls that mention it | Eight dramas and no owner has mentioned one |

**Order:** infographic first, drama second. The infographic has fewer unknowns, so it proves the path.

## 2. Keep, simplify, drop

The repo has about 12,700 lines of code outside its tests. Roughly half is a server to run the week by itself: jobs, a bot, an approvals page, a record store, a status feed and connectors to outside services. None of it has ever touched a real account.

| | What | Why |
| --- | --- | --- |
| **Keep** | `positioning.md`, `profile/`, `skills/`, the house note | The part nobody else has. `skills/` is being reworked in its own task |
| **Keep** | Guardrails, `grade-content`, `score-x` | They cost nothing and check every script and caption |
| **Keep** | Carousel slides | Works today, and the free Buffer plan takes pictures too |
| **Keep** | Opinion library, as it is | It works on made-up data as one local file. Don't connect it to anything yet |
| **Simplify** | Approvals | Leon scheduling a Buffer draft is the approval. No Telegram bot, no page |
| **Simplify** | Results | One small table, filled in weekly, with first calls in the first column |
| **Simplify** | TODO, ROADMAP and 41 tickets | One short list. Old tickets stay readable, marked `parked` |
| **Drop** | `app/`, `jobs/`, `vercel.json`, `lib/store`, `lib/status`, `lib/approvals`, `lib/pipeline`, `lib/sources`, `lib/analytics` | They exist to run a week without anyone there |
| **Drop** | Connectors for Telegram, Granola, Notion, Groq, ElevenLabs, stock photos and news | Claude on Leon's PC reads and writes instead |

Before anything is removed: tag the last full version `server-v1`, so it can come back in one step. `lib/grade` and `lib/carousel` borrow a few shared types from `src/adapters`, so those types move first.

### Stop building now

| Ticket | Was | Now |
| --- | --- | --- |
| T25, T23, T27, T32, T04, T06, T28, T08, T13, T17, T30, T38 | Items 3 to 12 and 14 to 16: the server that runs the week | Parked |
| T29, T15 | Post by hand, then a scheduler | Replaced by [the Buffer draft command](#4-what-still-gets-built) |
| T16 | Collecting results | Replaced by the results table |
| T37 | A place for pictures and video | Replaced by [the S3 copy step](#4-what-still-gets-built) |
| T34, T18, T05, T20, T35, T36, T11, T12, T39 | Side items, next items and tactics | Parked |

So nothing on the old list needs an agent today, and Turso isn't needed yet.

## 3. The handoff

### Where things live

| Place | Holds | Never holds |
| --- | --- | --- |
| **This repo** | One folder per piece: brief, script, record. Rules, checks, positions | Video, keys, client names, Nate's pack, raw samples of Leon's writing, call transcripts |
| **A private folder on Leon's PC**, outside the repo | Nate's pack, Leon's writing samples, keys | Anything another agent needs to read |
| **GitHub Actions** | The work: checks, building, joining, copying to S3, making the draft. Keys sit in its secrets | Muse, which only runs in Leon's own app |
| **`media/` on the PC**, ignored by git | Raw Muse clips and music | The only copy: S3 holds the second |
| **IONOS S3**, private bucket | A copy of every file, named by its fingerprint | Public links |
| **Buffer** | Drafts and their finished files | Anything Leon hasn't seen being scheduled |

### One folder per piece

```
pieces/<year>-w<week>-<shape>-<slug>/
  brief.md      Nova writes it. One page
  script.md     the writer gives it back: words, scenes, caption for each channel
  piece.json    the record: state, checks, files, Buffer draft ids
```

`shape` is `infographic`, `drama`, `take` or `carousel`. The two folders already in [pieces/](../../pieces/) are the pattern.

**`brief.md` must have:** who it's for, the one thing they should think after, the position behind it (a link), facts that may be used with their sources, length, channels, what to avoid, and who it's meant to bring to a call.

**`script.md` must have:** the hook, each scene with its seconds, spoken words, on-screen words and what we see, a caption for each channel, and any claim that needs a source. For a drama, also the prompt for each clip and a fixed description of each character.

**`piece.json`:**

```json
{
  "id": "2026-w01-infographic-monday-excel",
  "shape": "infographic",
  "state": "stored",
  "ai_label": false,
  "fiction": false,
  "checks": {
    "guardrails": "pass",
    "grade": 86,
    "legal": { "by": "Lex", "result": "pass", "note": "" }
  },
  "files": [
    { "path": "media/2026-w01-infographic-monday-excel/out/v1.mp4",
      "sha256": "...", "size": 18400000, "source": "derived", "in_s3": true }
  ],
  "drafts": [
    { "channel": "leon-linkedin", "file": "...sha256...", "buffer_post_id": null }
  ]
}
```

`files` uses the same `sha256`, `size` and `source` as v2's own `assets.json`, so moving to v2 later is a copy, not a rewrite.

### Who moves it on

| State | Who | Done when |
| --- | --- | --- |
| `briefed` | Nova | Every part of `brief.md` is filled in |
| `scripted` | Claude Opus on Leon's PC, with the writing skills | `script.md` is complete and says nothing the brief's sources don't support |
| `cleared` | The checks, then Lex | Guardrails pass, grade is at or above the pass line, Lex has passed it |
| `made` | Infographic: Claude writes the scenes, Actions builds it. Drama: Claude or Nova gets the clips from Muse, Actions joins them. Both use Iris's template | One mp4, watched from start to end with sound, right shape and length |
| `stored` | Actions | The fingerprint in S3 matches the one in `piece.json` |
| `in_buffer` | Nova | Buffer shows it as a draft, and its id is in `piece.json` |
| `scheduled` or `dropped` | **Leon only** | He schedules it in Buffer, or says no in one line |
| `posted` | Nova | The link and the date are added. Results go in the table each week |

### Rules that keep it safe

1. **Drafts only.** Every call to Buffer sets `saveToDraft: true`. No agent schedules, publishes or edits a scheduled post.
2. **A changed script goes back to `cleared`.** A changed video goes back to `made`. Its old Buffer draft is replaced, not added to.
3. **Never two drafts of one thing.** An agent looks in `piece.json` and in Buffer's draft list before making one.
4. **One writer at a time.** Whoever's step it is owns the folder, and pushes before handing over.
5. **Something failed twice?** Set `"state": "stuck"` with one line saying why, and tell Nova. Don't try a paid route.
6. **AI and fiction are said out loud.** Realistic AI video gets the platform's AI label, and the drama account's bio says the stories are fictional and who makes them. Instagram hides unlabelled realistic AI from new people, and a label [costs no reach](https://techcrunch.com/2026/12/02/instagram-cracks-down-on-undisclosed-realistic-ai-generated-content/).
7. **No X connector for posting.** It would post straight away, with no draft for Leon to look at.

### What a public repo changes

- Keys, client names, call transcripts, the storage account number, Nate's pack and raw writing samples never go in. Keys sit in GitHub's secrets, which outside pull requests can't read.
- The draft step runs only when Nova or Leon starts it on `main`, never on a pull request.
- Finished videos go to S3, not into the repo.

## 4. What still gets built

Three small commands. Each works on a computer and as a GitHub Action, and is tested on stand-ins.

| Command | Does | Runs | Finished when |
| --- | --- | --- | --- |
| `npm run piece:check <id>` | Checks that the brief, script and record have every part, and runs guardrails and the grader on the script and captions | On every push that touches `pieces/` | A missing part, a client name or a low grade each stops it, with a plain reason |
| `npm run piece:make <id>` | Builds the infographic, or joins the drama's clips, adds captions and the end card, then copies every file to S3 under `objects/ab/<rest>` and reads it back | When started by hand | Running it twice uploads once. A damaged copy is caught. No file is over 100 MB |
| `npm run piece:draft <id>` | Uploads the finished file to Buffer and makes one draft per channel | When started by hand, on `main` | It has no way to schedule or publish. Twice gives one draft. Anything not `stored` is refused |

**The first two pieces don't wait for these.** Claude on the PC can do each step by hand, using Buffer's own connector for the draft. Build `piece:draft` first, because it's the one that protects Leon: Buffer's connector can also publish, and ours can't.

## 5. v2 and S3: the agreed route, and a shorter one

v2 does not store to S3, going by its own design log on 25 December. It keeps files in `.v2/objects/` on the computer, and `v2 push` sends them to v2.video. S3 is our own copy step either way.

| | As agreed: v2, then S3 | Shorter: folder, then S3 |
| --- | --- | --- |
| Where it runs | Linux inside Windows (WSL), or GitHub Actions, where its viewer can't be used | Anywhere |
| Old versions of the words | Git | Git |
| Old versions of the video | v2, with side by side viewing | S3 keeps every file by fingerprint |
| Copy to S3 | We write it | We write it, the same step |
| Risk | v2 changes every week, and names its versions with git tags, `v1`, `v2`. Two videos in this repo would want the same tags, so each needs its own repo | Comparing two versions means opening two files |

**Recommendation:** ship the first two the shorter way, with file records in v2's shape. Bring v2 in when one piece goes through more than three video versions, or two people edit the same video.

**S3 doesn't block the first draft.** Buffer takes a file directly, up to 100 MB in one go, and a 45 second video should be well under that. Until the bucket exists, copy the finished files to one other place Leon already has.

## 6. The three free Buffer channels

| Slot | Channel | Why |
| --- | --- | --- |
| 1 | **Leon LinkedIn** | Where owners who know him and the advisors who refer them already are |
| 2 | **Leon X** | Keeps X in the same draft queue, so nothing goes out unseen |
| 3 | **SG SME Stories, Instagram** | One home for the dramas, to find out whether they work |

**Not TikTok yet.** It would show the same drama to a second set of strangers before we know the first set cares. If the eight dramas do well, TikTok takes X's slot or a fourth channel is paid for.

## 7. The first two pieces

Briefs are ready to hand over: [infographic](../../pieces/2026-w01-infographic-monday-excel/brief.md) and [drama](../../pieces/2026-w01-drama-who-picks-up/brief.md).

| # | Step | Infographic: "The three-hour Excel job" | Drama: "Who picks up?" | Who |
| --- | --- | --- | --- | --- |
| 1 | Script | About 35 seconds, 6 scenes | About 45 seconds, 3 clips of 15 | Opus on the PC |
| 2 | Clear | Every sum checked by hand | Fiction, no real vendor, no real place | Checks, then Lex |
| 3 | Make | HyperFrames, 1080 x 1350, no voice needed | Muse at 9:16, 720p. One still of each character is used in every clip | Claude on the PC. Later, Actions builds it |
| 4 | Finish | Same file for LinkedIn and X | Join, captions, 2 second end card with ffmpeg. Muse never draws words or logos | Claude on the PC, Iris's card |
| 5 | Watch | On a phone, sound off | On a phone, sound on, then off | Nova |
| 6 | Store | Fingerprint, copy | Fingerprint, copy | Claude on the PC |
| 7 | Draft | LinkedIn and X | Instagram Reel, AI label on | Nova |
| 8 | Decide | Schedule or drop | Schedule or drop | **Leon** |

**HyperFrames instead of Remotion** for the first one. It's already on Leon's PC and [free at any size](https://github.com/heygen-com/hyperframes). Remotion is [free only up to three people](https://www.remotion.dev/docs/license/faq), so it needs a headcount first.

**If Muse can't keep the characters the same** after two tries at a clip, cut to one 30 second scene with one character. Don't pay for another tool.

**The backbone is proven when** both are in Buffer as drafts, both can be found again from their folder alone, and Leon has said yes or no to each. Leon's own videos and TK Ong wait until then.

## 8. Rows for STACK.md

For Kenji, who keeps that page. They go in once Leon agrees.

| Job | From | To | Switch when |
| --- | --- | --- | --- |
| Run the week | Next.js on Vercel, timed jobs | One folder at a time, with GitHub Actions doing the work. Free while the repo is public | More than about ten pieces a week |
| Write scripts and posts | Groq, then Sonnet by API | Claude Opus on Leon's own plan, on his PC | The plan's limits stop a week's work |
| Weekly judging | Opus by API, not agreed | Gone. Leon picks when he reads the brief | |
| Keep records | Turso | `piece.json` and one results table | We need to search across hundreds of pieces |
| Keep pictures and video | Not settled | IONOS S3, private, with a copy on the PC | The free credit runs out. Any S3 store takes the same files |
| Versions of video | None | Folder and fingerprints, v2 later | Section 5 |
| Short dramas | None | Muse, inside the app's free weekly allowance | The allowance is too small, or Meta charges |
| Infographic video | Remotion | HyperFrames | It can't draw something we need |
| Post | By hand, then Buffer | Buffer free plan, drafts only | A fourth channel earns its price |
| Approve | Telegram bot | Leon, in Buffer | |

**Who does what:** Camille decides and designs. Nova runs the queue. Kenji looks after S3, Buffer and the stack page. Devon drafts Leon's X posts. Iris makes templates and end cards. Lex checks legal and election rules. Infinitary builds the three commands. The old Telegram bot was also called Nova, so dropping it ends that mix-up.

## 9. Checked, and not checked

Read on 25 December 2026. The Buffer and Muse pages were copies one to three days old.

| Claim in the plan | Found |
| --- | --- |
| v2 stores media in S3 | **No.** On the computer and v2.video only. [v2's design log](https://github.com/agentnativeinc/v2/blob/main/docs/decisions.md) |
| v2 runs on macOS and Linux | Yes. Windows isn't mentioned |
| Buffer free: 3 channels, 10 scheduled each, 1,000 API calls a channel | Yes. Drafts are unlimited. [Buffer](https://buffer.com/faq/plans-pricing/) |
| Buffer drafts never publish themselves | Yes, not until someone schedules them. [Buffer](https://developers.buffer.com/examples/create-draft-post.md) |
| 100 MB upload limit | For one request. Video can be up to 1 GB in parts. [Buffer](https://developers.buffer.com/guides/hosting-media.md) |
| Links to files stop working in April 2027 | Yes, 14 April 2027. [Buffer](https://developers.buffer.com/changelog.md) |
| Muse gives 2 to 3 videos a week | **Not published.** There is a weekly allowance, but no figure per video. Clips are 4 to 30 seconds at 720p. [Fello AI](https://felloai.com/muse-video-2/) |

**The agent on Leon's PC confirms before starting:**

- [ ] `edit-video` and HyperFrames both make an mp4 there today, and ffmpeg runs.
- [ ] The Muse app works on Leon's account, how much of the week's allowance one 15 second clip uses, and that its terms allow business use from Singapore.
- [ ] Nate's pack and the writing samples sit outside every git folder.
- [ ] Buffer's connector was connected, or reconnected, after 9 December 2026. Older connections can't upload.
- [ ] GitHub's terms allow building our videos in Actions at this small scale. The scenes are code in this repo, but the terms weren't read.
- [ ] A test draft made through Buffer shows as a draft, and the AI label can be set on an Instagram draft.
- [ ] The Instagram account is a business or creator one, and whether a Reel sent by Buffer still copies itself to Facebook. That may only work for posts made in Instagram itself.

## What Leon decides

1. **Drop the server half and park its tickets?** Recommended: yes. The last full version stays tagged.
2. **Channels:** LinkedIn, X and Instagram? Recommended: yes.
3. **Ship the first two without v2, and add it when it earns its place?** Recommended: yes.
4. **Say on the drama account that Connective Labs makes it?** Recommended: yes. It tells stories about bad vendors, and a vendor pays for it.

**Only Leon can do:** open the SG SME Stories account, connect the three channels to Buffer, switch on the IONOS account and put its keys and Buffer's in GitHub's secrets, and schedule each draft.
