# Placeholder voice, for timing and review while Gemini is unavailable: one local VITS take per beat, as v<beat>.wav.
#   VOICE_DIR=<model folder> VITS_CODE=<folder holding vitsm/> python video/reel-placeholder.py <piece folder>
# Not a voice to post. say.json may hold respellings, {"say": {"<beat>": "..."}}: this model reads letters only.
import json, os, subprocess, sys
from pathlib import Path

folder = Path(sys.argv[1]).resolve()
missing = [name for name in ("VOICE_DIR", "VITS_CODE") if name not in os.environ]
if missing:
    sys.exit("set " + " and ".join(missing))
board = json.loads((folder / "storyboard.json").read_text(encoding="utf-8"))
extra = json.loads((folder / "say.json").read_text(encoding="utf-8"))["say"] if (folder / "say.json").exists() else {}
spoken = [(i, extra.get(str(i), beat["say"])) for i, beat in enumerate(board["beats"]) if beat.get("say")]
unread = [text for _, text in spoken if any(c.isdigit() or c in "$%" for c in text)]
if unread:
    sys.exit("spell these out in say.json: " + " | ".join(unread))
(folder / "score.py").write_text(
    "PITCH,RANGE,LIFT,SPEED=1.5,1.2,(1.5,3.0),.92\n"
    f"LINES=[(0,20,[(w.rstrip('.'),1.0,0,0,0) for w in t.split()]) for t in {[text for _, text in spoken]!r}]\n",
    encoding="utf-8",
)
perform = Path(__file__).resolve().parent.parent / "skills/produce/infographic-reels/media/voice/vits-backup/perform.py"
subprocess.run([sys.executable, str(perform)], cwd=folder, check=True, env={**os.environ, "PYTHONUTF8": "1"})
# The take numbers its lines from 0; rename to beat numbers, last first so none is overwritten.
for n, (beat, _) in reversed(list(enumerate(spoken))):
    (folder / f"v{n}.wav").replace(folder / f"v{beat}.wav")
