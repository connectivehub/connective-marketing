# ElevenLabs voice

A second voice to try, run by `video/reel-voice-eleven.py`. Not tried yet.

- **Accent:** each line is sent with a `[Singaporean accent]` tag. ElevenLabs documents accent tags for its v3 model, but we found no official Singaporean one, so judge it by ear. A voice that is already Singaporean should do more than the tag.
- **Licence:** the free plan is for non-commercial use, going by third-party guides read on 2026-12-29. Test on it; get a paid plan before posting.
- **Key:** `ELEVENLABS_API_KEY`, from the environment. Never in a file in this repo.

`python video/reel-draft.py <piece folder> --eleven` voices, times, mixes, checks and renders in one go.
