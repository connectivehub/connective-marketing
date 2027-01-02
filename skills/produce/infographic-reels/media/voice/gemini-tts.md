# The voice: Gemini 3.8 Flash TTS

The voice for infographic Reels. Leon approved a take on 28 December 2026.

## What Leon approved
| Setting | Value |
| --- | --- |
| Model | `gemini-3.8-flash-tts` |
| Voice | `Veda` |
| Style | `Upbeat, energetic news report, Singaporean Accent` |

**About `Veda`:** it isn't one of the 30 prebuilt voices. It's in the Voice Library as `en-us-veda`, US English, "Inland Southern" accent. So the Singapore sound comes from the style line alone. A search of the library for Singapore voices found none that day. Google's guide says to get an accent by picking a library voice and to keep it out of `style`. Leon asked for it in `style`, and liked the result. Keep it unless a new take drifts.

## Run it
```
GEMINI_API_KEY=... python3 skills/produce/infographic-reels/media/voice/gemini_tts.py script.txt voice.wav
```
`--voice` and `--style` override the values above. `--key-file` reads the key from a private file. It needs Python and nothing installed. The output is 24 kHz mono WAV.

## Keys, cost and privacy
- The free tier costs nothing, and Google may use what you send to improve its products. **Send nothing private.**
- HTTP 402 "prepayment credits are depleted" means the key belongs to a prepaid project. Make a key in a project with no billing.
- The key never goes in a chat, a log or this repo.

## Directing it
From [Google's guide](https://ai.google.dev/gemini-api/docs/speech-generation), read 28 December 2026. Only the style line and punctuation have been tried here.

| To change | Do |
| --- | --- |
| Delivery for the whole take | `style`, such as `speaking slowly` |
| A pause | `<short pause>` or `<long pause>` in the text |
| Stress on a word | Write it in capitals |
| Pace | `style`, or commas, dashes and ellipses |

- The text is read as written, so stage directions in plain words get spoken. Use the angle-bracket tags.
- Keep `style` short. Don't put age, gender or names in it.
- The guide gives no way to spell out pronunciation. If a word comes out wrong, make another take or reword.
- An unknown voice name is refused with HTTP 400, so a take that succeeds used the voice you asked for.

## Fitting a take to the picture
`npm run reel -- voice <folder>` does this for a storyboard: it asks for one take with `<long pause>` between lines, cuts at the pauses that best match where each line should end, speeds a line up by at most 1.15 times to fit its beat, and places it at the beat's `from`. A line it reports as `long` needs a longer beat.

- About 42 words ran 16.3 seconds.
- Cut at measured silences. Word times from speech recognition ran up to 0.4 seconds short and clipped a syllable.
- The `<long pause>` mark isn't always obeyed, so listen for a word on the wrong side of a cut. Each take differs.

A voice made this way is AI sound, so [the post needs the AI label](../../platforms.md#what-the-platforms-say).

## One request for several Reels

Requests are scarce, so approve the scripts first, then voice them together with `video/reel-voice-block.py`: `speak` makes one take of every line, `cut` splits it into each piece's `v<beat>.wav` and can be rerun for free. Keep the raw take. Tested on placeholder audio only; a long Gemini take is untried, so start with about three scripts and listen to the end for drift.
