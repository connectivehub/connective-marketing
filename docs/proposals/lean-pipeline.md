# Proposal: a lean pipeline from brief to Buffer draft

**v0.2, proposal, 25 December 2026.** Leon has chosen Remotion, v2 and a public repo. The rest waits for [three answers](#what-leon-decides). It answers the plan he and Camille worked out that day. Once agreed, each part moves to its home (ARCHITECTURE, STACK, TODO, DECISIONS) and this page is deleted.

## In short

One folder per piece holds the words. GitHub Actions does the heavy work for free. Buffer holds the drafts. Leon is the only one who schedules.

```
Nova: brief.md  ->  Opus on Leon's PC: script.md  ->  checks, by GitHub Actions
      ->  infographic: built by GitHub Actions   |   drama: Muse clips, joined by GitHub Actions
      ->  copy in IONOS S3  ->  Buffer draft  ->  Leon schedules, or doesn't
```

Once the quarterly report is approved, it feeds this line for 13 weeks: [section 8](#8-from-one-report-to-13-weeks-of-drafts). At two or three videos a week this needs no server, no timed jobs, no database and no bot. Most of what the repo was going to build next can stop.

This repo is public, by Leon's choice (25 December), so [GitHub's standard machines are free](https://docs.github.com/en/billing/concepts/product-billing/github-actions) for it. They run Linux, so v2 works there without anything new on Leon's Windows PC.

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
| **GitHub Actions** | The work: writing, checks, building, joining, saving versions, copying to S3, making the draft. Keys sit in its secrets | Muse, which only runs in Leon's own app |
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

`files` uses the same `sha256`, `size` and `source` as v2's own `assets.json`, so the two can be compared line by line.

### Who moves it on

| State | Who | Done when |
| --- | --- | --- |
| `briefed` | Nova | Every part of `brief.md` is filled in |
| `scripted` | Claude Opus on Leon's own plan, with the voice files: on his PC for the first two, then in Actions | `script.md` is complete and says nothing the brief's sources don't support |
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
| `npm run piece:make <id>` | Builds the infographic, or joins the drama's clips, adds captions and the end card. Saves a version with v2, then does the two copies in [section 5](#5-how-v2-and-s3-fit-together) and reads S3 back | When started by hand | Running it twice uploads once. A damaged copy is caught. No file is over 100 MB |
| `npm run piece:draft <id>` | Uploads the finished file to Buffer and makes one draft per channel | When started by hand, on `main` | It has no way to schedule or publish. Twice gives one draft. Anything not `stored` is refused |

**The first two pieces don't wait for these.** Claude on the PC can do each step by hand, using Buffer's own connector for the draft. Build `piece:draft` first, because it's the one that protects Leon: Buffer's connector can also publish, and ours can't.

## 5. How v2 and S3 fit together

v2 keeps every version of a video. It doesn't store to S3: it keeps files in `.v2/objects/` on the computer, and `v2 push` sends them only to v2.video. So after each `v2 save` we make two copies ourselves.

**Each video gets its own working folder, outside this repo's files.** v2 names versions with git tags, `v1`, `v2`, and two videos in one repo would want the same ones. On the way to GitHub each video goes to its own branch, and its tags get the video's name in front:

```
git push origin HEAD:refs/heads/video/<id> 'refs/tags/v*:refs/tags/video/<id>/v*'
aws s3 sync .v2/objects s3://<bucket>/objects
```

Bringing a video back is the same two steps the other way: fetch the branch with `refs/tags/video/<id>/v*:refs/tags/v*`, then sync the objects down. One repo, no clash, nothing extra to look after. The tag step was tried with plain git on 25 December, with two videos that both had a `v1` and `v2`. It hasn't been tried with v2 itself.

- **Where it runs:** GitHub Actions. v2 is for macOS and Linux.
- **To compare two versions side by side** (`v2 diff`), a person needs v2 on their own computer, which on Windows means WSL. Until someone wants that, open the two files.
- **Pin v2's version.** It changes every week.
- **S3 doesn't block the first draft.** Buffer takes a file directly, up to 100 MB in one go, and a 45 second video should be well under that. Until the bucket exists, the finished file is kept with the Buffer draft and in one other place Leon already has.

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
| 3 | Make | Remotion, 1080 x 1350, no voice needed | Muse at 9:16, 720p. One still of each character is used in every clip | Claude on the PC, then Actions |
| 4 | Finish | Same file for LinkedIn and X | Join, captions, 2 second end card with ffmpeg. Muse never draws words or logos | Claude on the PC, Iris's card |
| 5 | Watch | On a phone, sound off | On a phone, sound on, then off | Nova |
| 6 | Store | Fingerprint, copy | Fingerprint, copy | Claude on the PC |
| 7 | Draft | LinkedIn and X | Instagram Reel, AI label on | Nova |
| 8 | Decide | Schedule or drop | Schedule or drop | **Leon** |

**Remotion** is [free for a company of up to three people](https://www.remotion.dev/docs/license/faq), counting the whole company and not only marketing. If Connective grows past three, it needs a paid licence, or HyperFrames, which is free at any size.

**If Muse can't keep the characters the same** after two tries at a clip, cut to one 30 second scene with one character. Don't pay for another tool.

**The backbone is proven when** both are in Buffer as drafts, both can be found again from their folder alone, and Leon has said yes or no to each. Leon's own videos and TK Ong wait until then.

## 8. From one report to 13 weeks of drafts

Leon asked if the finished report can turn itself into content for each platform for the next three months. **Mostly yes.** Three things stay with him: one short story a week, the Muse clips, and scheduling.

**What it's fed.** Ten chapters fill ten weeks. Three weeks are left open for news. One chapter carries one argument, so the week has one thing to say.

**One week makes six drafts:**

| Piece | Goes to | Written with |
| --- | --- | --- |
| The chapter's argument, as a post | Leon LinkedIn | [linkedin.md](../../skills/produce/leon/platforms/linkedin.md) |
| Its strongest number or test, as a Remotion infographic | Leon LinkedIn and Leon X | The same, and [x.md](../../skills/produce/leon/platforms/x.md) |
| Two short takes | Leon X | [x.md](../../skills/produce/leon/platforms/x.md) |
| One drama on the same problem | SG SME Stories, Instagram | `scripts.md`, still to be written in the voice task |

That stays inside Buffer's free limit of ten scheduled posts a channel.

### What starts each step

Nothing runs on a clock. Each step starts because Leon did something.

| Leon does this | It starts |
| --- | --- |
| **Says yes to the report** | Claude adds `docs/house-note/<edition>/approved.md`. That push writes the 13-week plan: one line for each chapter |
| **Schedules or drops last week's drafts, then sends his note** | Claude cleans the note, taking out anything about a client, and adds `weeks/<edition>-w<n>.md`. That push makes the next week |
| **Says "news" in the note** | That week uses a news slot instead of a chapter. The chapter waits its turn |

**His note** is a minute of talking on his phone's dictation: something that happened this week, and what he thinks of it. It goes to Claude Duet in the app, never straight to GitHub, because this repo is public. No note, no made-up story: he can say "none this week" and the drafts go without one.

**The gate.** The week checks Buffer first. If any of last week's drafts is still neither scheduled nor deleted, it stops and says which. Buffer has no way of telling us when he schedules one, so his note is the signal and the gate is the check.

**The price of no timer:** if he doesn't send a note, nothing happens. Thirteen weeks then means thirteen turns.

### What happens inside a week

| # | Step | Where |
| --- | --- | --- |
| 1 | Gate: last week is decided | Actions |
| 2 | Open every source behind the facts this week uses. A figure that moved is updated and noted in `changes.md` for the next report. A source that won't open means the fact is left out | Actions, Claude |
| 3 | If the chapter's argument no longer holds, stop and ask Leon | Actions, Claude |
| 4 | Write the briefs, then the drafts, one platform at a time | Actions, Claude |
| 5 | Guardrails, grader, X scorer. One rewrite if it fails, then `stuck` | Actions |
| 6 | Policy or divisive drafts are held for Lex and Leon | Lex |
| 7 | Build the infographic, save the version, copy to S3 | Actions |
| 8 | Make the Muse clips from the prompts and upload them to S3 | **PC or phone, in Leon's Muse app** |
| 9 | Join the clips, captions, end card | Actions |
| 10 | Buffer drafts | Actions |
| 11 | Schedule or drop | **Leon** |

Step 8 never holds up the rest. The other drafts go to Buffer without the drama, and it follows when its clips arrive.

**The PC is only needed for** Muse, comparing video versions, and any draft worth writing with Leon's private samples and Nate's files. Actions writes from the public voice files alone. If those drafts keep sounding wrong, step 4 moves to the PC.

### Keeping it at $0

- **Writing:** Claude Code runs in Actions on Leon's own subscription, with a token he makes once by running `claude setup-token`. [It then uses the plan, not paid API use](https://code.claude.com/docs/en/github-actions). It shares the plan's limits with everything else he does. No API key is ever added, so it can't bill.
- **Everything else:** Actions is free on a public repo, Buffer and Remotion are on free plans, Muse stays in its weekly allowance, and S3 runs on the credit.
- **One risk.** GitHub's terms say its free machines aren't for activity ["unrelated to the production, testing, deployment, or publication of the software project"](https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features). Building videos from code in this repo is easier to defend than writing posts. The use is small, but if GitHub objects, the same commands run on the PC.

### Building it

Two workflow files on top of the three commands: `report.yml` and `week.yml`. Each runs only on a push to `main` that touches its own folder, one at a time. Steps that follow each other sit in one file, because a push made by a workflow doesn't start another.

**In this order:** the first two pieces by hand, then the three commands, then one week from chapter 4 as a trial, then the full 13. The 13 can't start until Leon approves a report, and only chapter 4 is written so far.

**Finished when** one push of a made-up week gives the right drafts on stand-ins, a second push of the same week adds nothing, an undecided draft stops the next week, and no step can schedule or publish.

## 9. Rows for STACK.md

For Kenji, who keeps that page. They go in once Leon agrees.

| Job | From | To | Switch when |
| --- | --- | --- | --- |
| Run the week | Next.js on Vercel, timed jobs | One folder at a time, with GitHub Actions doing the work. Free while the repo is public | More than about ten pieces a week |
| Write scripts and posts | Groq, then Sonnet by API | Claude Opus on Leon's own plan, on his PC or in Actions | The plan's limits stop a week's work |
| Weekly judging | Opus by API, not agreed | Gone. Leon picks when he reads the brief | |
| Keep records | Turso | `piece.json` and one results table | We need to search across hundreds of pieces |
| Keep pictures and video | Not settled | IONOS S3, private, with a copy on the PC | The free credit runs out. Any S3 store takes the same files |
| Versions of video | None | v2, in Actions, with a branch for each video | It breaks our files twice, or an update drops something we use |
| Short dramas | None | Muse, inside the app's free weekly allowance | The allowance is too small, or Meta charges |
| Infographic video | Remotion | Remotion, no change | Connective passes three people. Next choice: HyperFrames |
| Post | By hand, then Buffer | Buffer free plan, drafts only | A fourth channel earns its price |
| Approve | Telegram bot | Leon, in Buffer | |

**Who does what:** Camille decides and designs. Nova runs the queue. Kenji looks after S3, Buffer and the stack page. Devon drafts Leon's X posts. Iris makes templates and end cards. Lex checks legal and election rules. Infinitary builds the three commands. The old Telegram bot was also called Nova, so dropping it ends that mix-up.

## 10. Checked, and not checked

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

- [ ] `edit-video` and Remotion both make an mp4 there today, and ffmpeg runs.
- [ ] The Muse app works on Leon's account, how much of the week's allowance one 15 second clip uses, and that its terms allow business use from Singapore.
- [ ] Nate's pack and the writing samples sit outside every git folder.
- [ ] Buffer's connector was connected, or reconnected, after 9 December 2026. Older connections can't upload.
- [ ] A test draft made through Buffer shows as a draft, and the AI label can be set on an Instagram draft.
- [ ] The Instagram account is a business or creator one, and whether a Reel sent by Buffer still copies itself to Facebook. That may only work for posts made in Instagram itself.

## What Leon decides

1. **Drop the server half and park its tickets?** Recommended: yes. The last full version stays tagged.
2. **Channels:** LinkedIn, X and Instagram? Recommended: yes.
3. **Say on the drama account that Connective Labs makes it?** Recommended: yes. It tells stories about bad vendors, and a vendor pays for it.

**Settled on 25 December:** the repo stays public, infographics use Remotion, and v2 keeps the versions.

**Only Leon can do:** open the SG SME Stories account, connect the three channels to Buffer, switch on the IONOS account and put its keys, Buffer's and the `claude setup-token` one in GitHub's secrets, and schedule each draft.
