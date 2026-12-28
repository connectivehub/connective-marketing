# Gemini text-to-speech

**Not tried yet.** Read from Google's pages on 28 December 2026. Check them again before use.

- Models: `gemini-3.8-flash-tts` and `gemini-3.8-flash-lite-tts`, both with a free tier. Google may use free-tier content to improve its products, so send nothing private. [Docs](https://ai.google.dev/gemini-api/docs/speech-generation)
- Thirty prebuilt voices, plus a larger voice library. Leon asked for one called "Veda", which isn't in the thirty. `Leda` is the closest name. Ask before swapping.
- Delivery goes in a `style` string on the text, such as `Upbeat, energetic news report, Singaporean Accent`. Leon asked for "Singaporean Accent" to be in it.
- Google advises against putting a lasting accent in `style`. If the accent doesn't take, try a regional voice from the library.
- The API key is read from the environment or a private file. Never put it in a chat, a log or this repo.

```
POST https://generativelanguage.googleapis.com/v1beta/interactions
header  x-goog-api-key: $GEMINI_API_KEY
{"model":"gemini-3.8-flash-tts",
 "input":[{"type":"user_input","content":[{"type":"text","text":"...",
   "annotations":[{"type":"speech_metadata","style":"..."}]}]}],
 "response_format":{"type":"audio"},
 "generation_config":{"speech_config":[{"voice":"Leda"}]}}
```
The audio is base64 in the last `audio` part of the `model_output` step.
