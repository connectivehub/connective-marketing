# Times a Reel to its voice. Reads v<beat>.wav, trims the silence, sets every beat's from and to, and places the lines.
#   python video/reel-time.py <piece folder>
# Writes voice-dry.wav, voice.json and the new times into storyboard.json. Optional in the piece:
# "answer_beat" in storyboard.json, hold.json {"<beat>": seconds of rest after its line}, cues-by-beat.json [[beat, seconds in, kind]] -> cues.json.
# Needs numpy, scipy and ffmpeg.
import json, subprocess, sys
from pathlib import Path

import numpy as np
from scipy.io import wavfile

folder = Path(sys.argv[1]).resolve()
read = lambda name, default: json.loads((folder / name).read_text(encoding="utf-8")) if (folder / name).exists() else default
board, holds = read("storyboard.json", None), read("hold.json", {})
beats = board["beats"]
# The answer's beat: "answer_beat" if the storyboard names it, else the beat answer_from already falls on.
answer = board.get("answer_beat", next((n for n, beat in enumerate(beats) if beat["from"] == board.get("answer_from") and n), None))
at, spoken, inputs, delays = 0.0, {}, [], []
for n, beat in enumerate(beats):
    line, length = folder / f"v{n}.wav", 0.0
    if beat.get("say"):
        rate, samples = wavfile.read(line)
        x = samples.astype(float) / (32768 if samples.dtype == np.int16 else 1)
        # Soft first sounds are quiet: cut only what is near silent, and leave a little either side.
        loud = np.flatnonzero(np.abs(x) > 0.005)
        x = x[max(0, loud[0] - rate // 16) : loud[-1] + rate // 8]
        wavfile.write(folder / f"t{n}.wav", rate, (np.clip(x, -1, 1) * 32767).astype(np.int16))
        length = len(x) / rate
        spoken[str(n)] = round(length, 2)
        inputs += ["-i", str(folder / f"t{n}.wav")]
    rest = holds.get(str(n), 0.22)
    lasts = max(length + rest, len(beat.get("say", "").split()) / 3.1, 1.6)
    beat["from"], at = round(at, 2), round(at + lasts, 2)
    beat["to"] = at
    if beat.get("say"):
        delays.append(f"[{len(delays)}]aresample=48000,adelay={round(beat['from'] * 1000)}:all=1[a{len(delays)}]")
board["seconds"] = at
if answer is not None:
    board["answer_from"] = beats[answer]["from"]
(folder / "storyboard.json").write_text(json.dumps(board, indent=1), encoding="utf-8")
(folder / "voice.json").write_text(json.dumps(spoken), encoding="utf-8")
graph = ";".join(delays) + ";" + "".join(f"[a{k}]" for k in range(len(delays)))
graph += f"amix=inputs={len(delays)}:normalize=0,volume=1.7,alimiter=limit=0.7:level=false,apad=whole_dur={at}"
subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", graph, "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(folder / "voice-dry.wav")], check=True)
cues = read("cues-by-beat.json", None)
if cues is not None:
    (folder / "cues.json").write_text(json.dumps([{"at": round(beats[n]["from"] + into, 2), "kind": kind} for n, into, kind in cues]), encoding="utf-8")
print("seconds", at, "answer_from", board.get("answer_from"))
