# One command from a storyboard and scenes.tsx to a checked draft with stills. Each step also runs alone.
#   python video/reel-draft.py <piece folder> [--eleven | --keep-voice] [--music]
# --eleven voices it with ElevenLabs (see reel-voice-eleven.py). --keep-voice skips the placeholder take and retimes the v<beat>.wav already there.
# With MUSIC_DIR set, reel-mix.py puts a track from it under the voice. --music bakes our own bed in instead. Neither: voice and effects only.
# npm and ffmpeg must be on PATH, and reel-placeholder.py needs VOICE_DIR and VITS_CODE.
import os, shutil, subprocess, sys
from pathlib import Path

here = Path(__file__).resolve().parent
folder = str(Path(sys.argv[1]).resolve())
npm = shutil.which("npm") or sys.exit("npm is not on PATH")
python = lambda name: [sys.executable, str(here / name), folder]
voice = "reel-voice-eleven.py" if "--eleven" in sys.argv else "reel-placeholder.py"
steps = [] if "--keep-voice" in sys.argv else [python(voice)]
steps += [
    python("reel-time.py"),
    python("reel-music.py") if "--music" in sys.argv else python("reel-mix.py") if os.environ.get("MUSIC_DIR") else [sys.executable, "-c", "import shutil,sys; shutil.copy(sys.argv[1], sys.argv[2])", str(Path(folder) / "voice-dry.wav"), str(Path(folder) / "voice.wav")],
    [shutil.which("node") or "node", str(here.parent / "scripts/reel.ts"), str(Path(folder) / "storyboard.json")],
    [npm, "run", "reel", "--", "render", folder],
    [npm, "run", "reel", "--", "look", folder, "--box"],
]
for step in steps:
    subprocess.run(step, cwd=here.parent, check=True)
