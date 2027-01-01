# Voice lines -> word-timed timeline.json and public/final.wav (voice, our own music, hit on each cut).
#   python video/story/audio.py <piece folder> <music style>
# The folder holds storyboard.json and v<beat>.wav. Styles are in tracks.py. Needs numpy, scipy and faster-whisper.
import json, sys
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly
from faster_whisper import WhisperModel

sys.path.insert(0, str(Path(__file__).parent))
from tracks import bed

SR = 48000
piece, style = Path(sys.argv[1]), sys.argv[2]
beats = [b for b in json.loads((piece / "storyboard.json").read_text(encoding="utf-8"))["beats"] if b.get("say")]
model = WhisperModel("base.en", device="cpu", compute_type="int8", cpu_threads=3)

def load(path, rate):
    r, a = wavfile.read(path)
    if a.dtype == np.int16:
        a = a / 32768
    if a.ndim > 1:
        a = a.mean(1)
    return resample_poly(a, rate, r).astype(np.float32)

t, timeline, parts = 0.2, [], []
for i, beat in enumerate(beats):
    voice = load(piece / f"v{i}.wav", SR)
    heard = [w for s in model.transcribe(load(piece / f"v{i}.wav", 16000), word_timestamps=True)[0] for w in s.words]
    words, dur = beat["say"].split(), len(voice) / SR + 0.12
    if len(heard) == len(words):
        starts = [round(w.start * 30) for w in heard]
    else:  # misheard: space the words by their length
        end = heard[-1].end if heard else dur
        at = np.cumsum([0] + [len(w) for w in words])
        starts = [round(x / at[-1] * end * 30) for x in at[:-1]]
    timeline.append({"from": round(t * 30), "dur": round(dur * 30), "say": beat["say"], "words": [list(p) for p in zip(words, starts)]})
    parts.append((t, voice))
    t += dur
total = t + 0.4

v = np.zeros(int(total * SR))
for at, a in parts:
    v[int(at * SR) : int(at * SR) + len(a)] += a
speak = np.abs(v) > 0.02
m = bed(style, total)[: len(v)]
m *= np.sqrt(np.mean(v[speak] ** 2)) / np.sqrt(np.mean(m**2)) * 10 ** (-16 / 20)
env = np.convolve(speak.astype(float), np.ones(SR // 4) / (SR // 4), "same")
v = v + m * (1.4 - 0.55 * np.clip(env * 2.5, 0, 1))

rng = np.random.default_rng(3)
def add(at, sound):
    i = max(0, int(at * SR))
    sound = sound[: len(v) - i]
    v[i : i + len(sound)] += sound

x = np.arange(int(0.28 * SR)) / SR
whoosh = 0.09 * np.diff(rng.standard_normal(len(x) + 1)) * np.sin(np.pi * x / 0.28) ** 3
h = np.arange(int(0.22 * SR)) / SR
hit = 0.3 * np.sin(2 * np.pi * (55 * h + 3 * (1 - np.exp(-h * 40)))) * np.exp(-h / 0.06)
for beat in timeline[1:]:
    add(beat["from"] / 30 - 0.16, whoosh)
    add(beat["from"] / 30, hit)
v *= min(1, 0.95 / np.abs(v).max())
(piece / "public").mkdir(exist_ok=True)
wavfile.write(piece / "public/final.wav", SR, (v * 32767).astype(np.int16))
(piece / "timeline.json").write_text(json.dumps({"beats": timeline, "frames": int(total * 30)}), encoding="utf-8")
print(round(total, 1), "s")
