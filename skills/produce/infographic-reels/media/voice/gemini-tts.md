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
- About 42 words ran 16.3 seconds. Sped up 1.15 times with ffmpeg's `atempo`, Leon accepted it in a 15 second video.
- One take comes back as one file. [The Reel](../../build.md#the-voice) plays `voice.wav` from second 0, so cut the take at its pauses and place each line at its beat's `from`.
- Cut at measured silences. Word times from speech recognition ran up to 0.4 seconds short and clipped a syllable.
- Making one take for each line would skip the cutting. **Not tried**, and the delivery may differ between lines.

A voice made this way is AI sound, so [the post needs the AI label](../../platforms.md#what-the-platforms-say).
