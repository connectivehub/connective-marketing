# A Reel's voice, read by the backup VITS voice (skills/produce/infographic-reels/media/voice/vits-backup) and placed at each beat's start.
#   VITS_CODE=<setup folder> VOICE_DIR=<model folder> python3 video/reel-voice.py <piece folder>
# Writes voice.wav, and voice.json with how long each line runs. say.json in the piece holds what the model needs
# spelled differently, and which words to lean on: {"say": {"<beat>": "..."}, "stress": {"word": [5 numbers]}}.
# A file with this voice in it needs the AI label on both apps.
import json, os, subprocess, sys, tempfile
from pathlib import Path

folder = Path(sys.argv[1]).resolve()
board = json.loads((folder / "storyboard.json").read_text())
extra = json.loads((folder / "say.json").read_text()) if (folder / "say.json").exists() else {}
spoken = {i: extra.get("say", {}).get(str(i), beat["say"]) for i, beat in enumerate(board["beats"]) if beat.get("say")}
for i, text in spoken.items():
    if any(c.isdigit() for c in text):
        sys.exit(f"beat {i}: the model drops digits without a word, so write them out in say.json")

perform = Path(__file__).resolve().parent.parent / "skills/produce/infographic-reels/media/voice/vits-backup/perform.py"
with tempfile.TemporaryDirectory() as scratch:
    # The settings are the ones picked by ear, in score.example.py. Each line gets room to run at its own pace.
    example = (perform.parent / "score.example.py").read_text()
    head = example[: example.index("LINES=[")]
    stress = {word: tuple(tune) for word, tune in extra.get("stress", {}).items()}
    lines = ",".join(f"line(0,30,{text!r},**{stress!r})" for text in spoken.values())
    Path(scratch, "score.py").write_text(f"{head}LINES=[{lines}]\n")
    subprocess.run([sys.executable, str(perform)], cwd=scratch, check=True, stdout=subprocess.DEVNULL)

    seconds, inputs, delays, late = {}, [], [], []
    for n, (i, _) in enumerate(spoken.items()):
        file = str(Path(scratch, f"v{n}.wav"))
        length = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]))
        beat = board["beats"][i]
        seconds[i] = round(length, 2)
        if length > beat["to"] - beat["from"]:
            late.append(f"beat {i}: {length:.2f}s of voice in {beat['to'] - beat['from']:.2f}s")
        inputs += ["-i", file]
        delays.append(f"[{n}]adelay={round(beat['from'] * 1000)}:all=1[a{n}]")
    mixed = "".join(f"[a{n}]" for n in range(len(delays)))
    graph = f"{';'.join(delays)};{mixed}amix=inputs={len(delays)}:normalize=0,apad=whole_dur={board['seconds']}"
    subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", graph, "-ar", "48000", str(folder / "voice.wav")], check=True)
(folder / "voice.json").write_text(json.dumps(seconds))
print(f"voiced   {len(seconds)} lines")
# A line that overruns talks over the next. The voice sets the real times, so lengthen those beats and run again.
for line in late:
    print(f"long     {line}")
