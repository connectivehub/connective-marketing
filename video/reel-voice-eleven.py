# A Reel's voice from ElevenLabs: one take a beat, as v<beat>.wav, ready for reel-time.py.
#   ELEVENLABS_API_KEY=... python video/reel-voice-eleven.py voices            list voices, Singapore ones first
#   ELEVENLABS_API_KEY=... ELEVENLABS_VOICE=<id> python video/reel-voice-eleven.py <piece folder>
# Every line is sent with a Singaporean accent tag. say.json may hold respellings, {"say": {"<beat>": "..."}}.
# The free plan has no commercial licence: don't post its audio on a business channel.
# Notes: skills/produce/infographic-reels/media/voice/elevenlabs.md. Needs ffmpeg.
import json, os, subprocess, sys, urllib.error, urllib.request
from pathlib import Path

API = "https://api.elevenlabs.io/v1/"
MODEL = os.environ.get("ELEVENLABS_MODEL", "eleven_v3")
TAG = "[Singaporean accent] [upbeat] "


def call(path, body=None):
    request = urllib.request.Request(
        API + path,
        data=json.dumps(body).encode() if body else None,
        headers={"xi-api-key": os.environ.get("ELEVENLABS_API_KEY") or sys.exit("set ELEVENLABS_API_KEY"), "Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(request, timeout=120) as answer:
            return answer.read()
    except urllib.error.HTTPError as error:
        sys.exit(f"ElevenLabs said {error.code}: {error.read().decode(errors='replace')[:400]}")


if len(sys.argv) != 2:
    sys.exit("usage: reel-voice-eleven.py voices | <piece folder>")
if sys.argv[1] == "voices":
    voices = json.loads(call("voices"))["voices"]
    text = lambda v: f"{v['name']} {json.dumps(v.get('labels', {}))}"
    for voice in sorted(voices, key=lambda v: "singap" not in text(v).lower()):
        print(voice["voice_id"], text(voice))
    sys.exit()

folder = Path(sys.argv[1]).resolve()
chosen = os.environ.get("ELEVENLABS_VOICE") or sys.exit("set ELEVENLABS_VOICE to a voice id")
board = json.loads((folder / "storyboard.json").read_text(encoding="utf-8"))
extra = json.loads((folder / "say.json").read_text(encoding="utf-8"))["say"] if (folder / "say.json").exists() else {}
for n, beat in enumerate(board["beats"]):
    if not beat.get("say"):
        continue
    audio = call(f"text-to-speech/{chosen}?output_format=mp3_44100_128", {"text": TAG + extra.get(str(n), beat["say"]), "model_id": MODEL})
    (folder / f"v{n}.mp3").write_bytes(audio)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(folder / f"v{n}.mp3"), "-ac", "1", "-c:a", "pcm_s16le", str(folder / f"v{n}.wav")], check=True)
    print(n, "done")
