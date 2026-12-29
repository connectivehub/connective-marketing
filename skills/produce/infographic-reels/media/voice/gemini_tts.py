#!/usr/bin/env python3
"""Speak a script with Gemini TTS. See gemini-tts.md beside this file."""
import argparse, base64, io, json, os, pathlib, sys, urllib.error, urllib.request, wave

p = argparse.ArgumentParser()
p.add_argument("script", help="text file to speak")
p.add_argument("out", help="WAV file to write")
p.add_argument("--voice", default="Veda")
p.add_argument("--style", default="Upbeat, energetic news report, Singaporean Accent")
p.add_argument("--model", default="gemini-3.8-flash-tts")
p.add_argument("--key-file", help="private file holding the key, instead of GEMINI_API_KEY")
a = p.parse_args()

key = pathlib.Path(a.key_file).read_text(encoding="utf-8-sig") if a.key_file else os.environ.get("GEMINI_API_KEY", "")
key = key.strip()
if not key:
    sys.exit("no key: set GEMINI_API_KEY or pass --key-file")

text = pathlib.Path(a.script).read_text(encoding="utf-8-sig").strip()
body = {
    "model": a.model,
    "input": [{"type": "user_input", "content": [{"type": "text", "text": text, "annotations": [{"type": "speech_metadata", "style": a.style}]}]}],
    "response_format": {"type": "audio"},
    "generation_config": {"speech_config": [{"voice": a.voice}]},
}
request = urllib.request.Request(
    "https://generativelanguage.googleapis.com/v1beta/interactions",
    data=json.dumps(body).encode(),
    headers={"x-goog-api-key": key, "Content-Type": "application/json"},
)
try:
    reply = json.load(urllib.request.urlopen(request, timeout=600))
except urllib.error.HTTPError as error:
    sys.exit("HTTP %s %s" % (error.code, error.read().decode(errors="replace")[:800].replace(key, "***")))

audio = [c for s in reply.get("steps", []) if s.get("type") == "model_output" for c in s.get("content", []) if c.get("type") == "audio"]
if not audio:
    sys.exit("no audio in the reply")
data = base64.b64decode(audio[-1]["data"])
if data[:4] != b"RIFF":
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(24000)
        w.writeframes(data)
    data = buffer.getvalue()
pathlib.Path(a.out).write_bytes(data)
with wave.open(a.out) as w:
    print(a.out, round(w.getnframes() / w.getframerate(), 2), "seconds")
