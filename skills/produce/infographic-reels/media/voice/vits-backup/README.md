# Backup voice: Singlish newsreader (VITS female-singlish)

**Not the current voice.** [Gemini TTS](../gemini-tts.md) replaced it on 28 December 2026. Kept in case we need control over each word, or a voice that runs on our own computer.

A free model that runs on your own computer, with control over each word. Picked by Leon on 28 December 2026, after a Kokoro voice.

## The model
- `mesolitica/VITS-female-singlish` on Hugging Face: `model.pth` (about 145 MB) and `config.json`. 22,050 Hz mono.
- **It states no licence.** Confirm before any commercial use. The weights are not kept in this repo.
- Load with `torch.load(weights_only=True)`.
- It reads characters. Text is lowercased, and digits and other unknown characters are **silently dropped**. Write numbers as words.
- No emotion or style setting. Delivery is built from duration, pitch, volume and pauses.
- It sounds like a news reader, so news phrasing suits it.

## Run it
1. `sh skills/produce/infographic-reels/media/voice/vits-backup/setup.sh <empty folder>` builds the model code from the `malaya-speech` package.
2. Copy [score.example.py](score.example.py) to a working folder as `score.py`, and edit it.
3. From that folder: `VITS_CODE=<setup folder> VOICE_DIR=<model folder> python3 <repo>/skills/produce/infographic-reels/media/voice/vits-backup/perform.py`
4. It writes `v0.wav`, `v1.wav` and so on, one per line, and prints where each ends and the `global` speed it needed.

Run on Linux and Windows. `setup.sh` itself has run on Linux only. On Windows, set `PYTHONUTF8=1`.

## Controls
| Setting | Does | Leon's result |
| --- | --- | --- |
| `PITCH` | Raises the whole voice | 1.5 semitones. 2.5 was a touch high, 0 lacked energy |
| `RANGE` | Widens the ups and downs | 1.2 |
| `LIFT` | Ramps pitch and volume up over a line's end | `(1.5, 3.0)`. Without it lines trail off |
| `SPEED` | Overall pace | 0.92 |
| Word stretch | Slows one word | 1.2 to 1.35 for the key word or number |
| Word pitch and volume | Stress | +2 to 3 semitones, +2 to 4 dB |
| Pause before | Sets up a punchline | 150 ms before the first beat, 260 ms before "not" |

- **`global` under about 0.85 means too many words.** Cut words or widen the slot. Rushed words get swallowed.
- Budget about 33 words for 15 seconds with this much emphasis.
- Keep the padding `perform.py` adds at both ends, or first and last sounds vanish.

## Pronunciation, judged by Leon's ear
| Word | Write | What went wrong |
| --- | --- | --- |
| admin | `add-minn` | `admin` was clipped to "adm" |
| WhatsApp | `whatsapp`, stretch 1.2 | Mangled once when rushed and pitched up. `what's app` is second choice |
| So (opening a line) | `and so,` | Bare `so` was mangled. `soh` is second choice |
| overtime | `over time` | Lost its ending |

## In a Reel
`VITS_CODE=<setup folder> VOICE_DIR=<model folder> npm run reel -- voice <piece folder>` reads each beat's line with the settings above and writes `voice.wav`. The piece's `say.json` holds respellings and stressed words.

Found with a speech-to-text model (`whisper-small`), **so not yet judged by ear:**

| Word or line | Came out clearly | What didn't |
| --- | --- | --- |
| caterer | `cook` | `caterer`, however spelled |
| stale | `stayl` | `stale` heard as "still" or "daily" |
| Tuesday | `and then on Tuesday night` | `And Tuesday night` heard as "you stay night" |
| a line starting "It", "Box" or "Send" | start it with `And` or `And then` | the first sound is swallowed |

A word can come out differently inside a sentence than alone, so listen to it in place. For a new doubtful word, put spellings in [audition.py](audition.py), send the audio to whoever is judging, and add the pick to this table.

## What to listen for
Swallowed starts and ends, flat stress on the key word, sing-song from large pitch moves, and clipping.
