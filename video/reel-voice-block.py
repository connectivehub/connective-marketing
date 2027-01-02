# Voices several approved scripts in ONE Gemini request, then cuts the long take into each piece's v<beat>.wav.
#   python video/reel-voice-block.py speak <block.wav> <piece folder> ... [--key-file F]   one request; never overwrites a take
#   python video/reel-voice-block.py cut <block.wav> <piece folder> ...                    no request; run as often as you like
# Give the same folders in the same order to both. Then time and render each piece: reel-draft.py <folder> --keep-voice
# speak saves the text it sent beside the take. Only run it on scripts that are approved: requests are scarce.
# Cutting needs faster-whisper, numpy, scipy and ffmpeg.
import difflib, json, re, subprocess, sys
from pathlib import Path

args = sys.argv[1:]
key = []
if "--key-file" in args:
    i = args.index("--key-file")
    key, args = args[i : i + 2], args[:i] + args[i + 2 :]
if len(args) < 3 or args[0] not in ("speak", "cut"):
    sys.exit("usage: reel-voice-block.py speak|cut <block.wav> <piece folder> ... [--key-file F]")
mode, take, folders = args[0], Path(args[1]).resolve(), [Path(f).resolve() for f in args[2:]]

lines = []  # (folder, beat, text)
for folder in folders:
    board = json.loads((folder / "storyboard.json").read_text(encoding="utf-8"))
    lines += [(folder, n, beat["say"]) for n, beat in enumerate(board["beats"]) if beat.get("say")]

if mode == "speak":
    if take.exists():
        sys.exit(f"{take} is already there; give the new take another name")
    text = take.with_suffix(".txt")
    text.write_text("\n\n".join(line for _, _, line in lines) + "\n", encoding="utf-8")
    tts = Path(__file__).resolve().parent.parent / "skills/produce/infographic-reels/media/voice/gemini_tts.py"
    sys.exit(subprocess.run([sys.executable, str(tts), str(text), str(take), *key]).returncode)

import numpy as np
from faster_whisper import WhisperModel
from scipy.io import wavfile

decode = lambda rate: subprocess.run(["ffmpeg", "-v", "error", "-i", str(take), "-ar", str(rate), "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout
heard_audio = np.frombuffer(decode(16000), np.float32).copy()
rate = 24000
audio = np.frombuffer(decode(rate), np.float32).copy()
segments, _ = WhisperModel("small.en", device="cpu", compute_type="int8").transcribe(heard_audio, word_timestamps=True)
words = [(w.word, w.start, w.end) for s in segments for w in s.words]
plain = lambda text: re.findall(r"[a-z0-9]+", text.lower().replace("'", ""))
heard = [(token, start, end) for word, start, end in words for token in plain(word)]
script = [(token, k) for k, (_, _, line) in enumerate(lines) for token in plain(line)]
matcher = difflib.SequenceMatcher(None, [t for t, _ in script], [h[0] for h in heard], autojunk=False)
found = {a + j: heard[b + j] for a, b, size in matcher.get_matching_blocks() for j in range(size)}

step = rate // 100
level = np.array([np.abs(audio[i : i + step]).max() for i in range(0, len(audio), step)])


# Every quiet run is a possible cut. Choose one per line break, in order: long pauses, few heard words
# on the wrong side, and lengths close to what each line's letters suggest.
pauses, run = [], 0
for i, quiet in enumerate(list(level < 0.01) + [False]):
    if quiet:
        run += 1
    else:
        if run >= 12 and i - run > 0 and i < len(level):
            pauses.append(((i - run / 2) / 100, run / 100))
        run = 0
if len(pauses) < len(lines) - 1:
    sys.exit(f"only {len(pauses)} pauses for {len(lines)} lines; the take runs lines together, cut it by hand")
letters = [len("".join(plain(line))) + 4 for _, _, line in lines]
end = len(audio) / rate
expected = [end * n / sum(letters) for n in letters]
anchors = [((start + stop) / 2, script[i][1]) for i, (_, start, stop) in found.items()]
wrong = [sum((t < at) != (k <= n) for t, k in anchors) for n in range(len(lines) - 1) for at, _ in pauses]
wrong = np.array(wrong).reshape(len(lines) - 1, len(pauses))
times = np.array([at for at, _ in pauses])
bonus = np.array([min(length, 1.0) for _, length in pauses])
fit = lambda length, k: ((length - expected[k]) / expected[k]) ** 2
cost = fit(times, 0) + wrong[0] - 2 * bonus
back = []
for n in range(1, len(lines) - 1):
    total = np.full(len(pauses), np.inf)
    choice = np.zeros(len(pauses), int)
    for j in range(n, len(pauses)):
        options = cost[:j] + fit(times[j] - times[:j], n)
        choice[j] = int(np.argmin(options))
        total[j] = options[choice[j]] + wrong[n][j] - 2 * bonus[j]
    cost = total
    back.append(choice)
if len(lines) > 1:
    j = int(np.argmin(cost + fit(end - times, len(lines) - 1)))
    picked = [j]
    for choice in reversed(back):
        picked.append(int(choice[picked[-1]]))
    cuts = [0.0, *[float(times[j]) for j in reversed(picked)], end]
else:
    cuts = [0.0, end]

doubtful = 0
for k, (folder, beat, line) in enumerate(lines):
    piece = audio[int(cuts[k] * rate) : int(cuts[k + 1] * rate)]
    wavfile.write(folder / f"v{beat}.wav", rate, (np.clip(piece, -1, 1) * 32767).astype(np.int16))
    mine = [i for i, (_, n) in enumerate(script) if n == k]
    share = sum(i in found for i in mine) / max(1, len(mine))
    doubtful += share < 0.6
    print(f"{folder.name} beat {beat}: {cuts[k]:.2f}-{cuts[k + 1]:.2f} s, {share:.0%} of words heard" + ("  CHECK BY EAR" if share < 0.6 else ""))
print(len(lines), "lines cut,", doubtful, "to check by ear")
