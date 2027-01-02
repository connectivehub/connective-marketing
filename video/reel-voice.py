# A Reel's voice: one Gemini take of the whole storyboard, cut at its pauses and placed at each beat's start.
#   GEMINI_API_KEY=... python3 video/reel-voice.py <piece folder>
# Writes voice.wav, and voice.json with how long each line runs. say.json in the piece may hold a respelling,
# {"say": {"<beat>": "..."}}. The voice and style are in skills/produce/infographic-reels/media/voice/gemini-tts.md.
# A file with this voice in it needs the AI label on both apps.
import array, json, subprocess, sys, tempfile, wave
from pathlib import Path

folder = Path(sys.argv[1]).resolve()
board = json.loads((folder / "storyboard.json").read_text(encoding="utf-8"))
extra = json.loads((folder / "say.json").read_text(encoding="utf-8")) if (folder / "say.json").exists() else {}
spoken = {i: extra.get("say", {}).get(str(i), beat["say"]) for i, beat in enumerate(board["beats"]) if beat.get("say")}
if not spoken:
    sys.exit("no beat has a say")

speak = Path(__file__).resolve().parent.parent / "skills/produce/infographic-reels/media/voice/gemini_tts.py"
FASTEST = 1.15  # the most a line was sped up in the take Leon approved


def pauses(samples, rate):
    """The quiet stretches inside a take, as (start, end, sound before it) in samples."""
    step = rate // 50
    loud = [max(map(abs, samples[i : i + step])) > 500 for i in range(0, len(samples) - step, step)]
    found, start, heard = [], None, 0
    for n, on in enumerate(loud):
        if not on and start is None:
            start = n
        if on:
            if start is not None and heard and n - start >= 5:
                found.append((start * step, n * step, heard * step))
            start = None
            heard += 1
    return found, heard * step


def cuts(samples, rate, lines):
    """One pause for each join between lines. A long pause wins, and so does one about where the words put it."""
    found, total = pauses(samples, rate)
    letters = [sum(map(str.isalnum, line)) for line in lines]
    wanted = [total * sum(letters[: k + 1]) / sum(letters) for k in range(len(lines) - 1)]
    # best[i] is the cheapest way to have the latest join at pause i.
    best = {-1: (0.0, [])}
    for target in wanted:
        step = {}
        for i, (start, end, before) in enumerate(found):
            earlier = [value for j, value in best.items() if j < i]
            if earlier:
                cost, path = min(earlier)
                step[i] = (cost + abs(before - target) / rate - 3 * (end - start) / rate, [*path, (start, end)])
        best = step
    if not best:
        sys.exit("fewer pauses than lines in this take: run it again")
    return min(best.values())[1]


with tempfile.TemporaryDirectory() as scratch:
    script, take = Path(scratch, "script.txt"), Path(scratch, "take.wav")
    script.write_text(" <long pause> ".join(spoken.values()), encoding="utf-8")
    subprocess.run([sys.executable, str(speak), str(script), str(take)], check=True, stdout=subprocess.DEVNULL)
    with wave.open(str(take)) as w:
        rate, samples = w.getframerate(), array.array("h", w.readframes(w.getnframes()))
    if sys.byteorder == "big":
        samples.byteswap()
    gaps = cuts(samples, rate, list(spoken.values()))

    edges = [0, *[x for gap in gaps for x in gap], len(samples)]

    seconds, inputs, delays, late = {}, [], [], []
    for n, i in enumerate(spoken):
        beat = board["beats"][i]
        line = samples[edges[2 * n] : edges[2 * n + 1]]
        # Soft first sounds, like "th" or "r", are quiet, so trim only what is near silent.
        heard = [k for k, value in enumerate(line) if abs(value) > 150]
        line = line[max(0, heard[0] - rate // 16) : heard[-1] + rate // 8]
        room = beat["to"] - beat["from"]
        tempo = min(FASTEST, max(1.0, len(line) / rate / room))
        length = len(line) / rate / tempo
        seconds[str(i)] = round(length, 2)
        if length > room + 0.02:
            late.append(f"beat {i}: {length:.2f}s of voice in {room:.2f}s")
        file = str(Path(scratch, f"v{n}.wav"))
        with wave.open(file, "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(rate)
            w.writeframes(line.tobytes())
        inputs += ["-i", file]
        delays.append(f"[{n}]atempo={tempo:.3f},adelay={round(beat['from'] * 1000)}:all=1[a{n}]")
    mixed = "".join(f"[a{n}]" for n in range(len(delays)))
    graph = f"{';'.join(delays)};{mixed}amix=inputs={len(delays)}:normalize=0,apad=whole_dur={board['seconds']}"
    subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", graph, "-ar", "48000", str(folder / "voice.wav")], check=True)
(folder / "voice.json").write_text(json.dumps(seconds))
print(f"voiced   {len(seconds)} lines")
# A line that overruns talks over the next. The voice sets the real times, so lengthen those beats and run again.
for line in late:
    print(f"long     {line}")
