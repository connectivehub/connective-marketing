#!/usr/bin/env python3
"""Draws a silent 9:16 Reel from a small Python file, with no browser and no npm install.

    python3 video/reel/reel.py <private piece>/reel.py <out.mp4>          the whole video
    python3 video/reel/reel.py <private piece>/reel.py <out.png> 0 1.5 9  stills at those seconds, side by side
    python3 video/reel/reel.py <private piece>/reel.py words              every word it shows, as JSON for week.json

Needs Python 3 with Pillow, ffmpeg, and the free Inter font. The piece's file sets
SECONDS and draw(c, t), and may use anything in Canvas. Its words stay in the private half.
"""
import importlib.util, json, os, re, subprocess, sys
from functools import lru_cache
from multiprocessing import Pool
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

W, H, FPS, S = 1080, 1920, 30, 2                      # S: drawn at twice the size, then shrunk
ORANGE, NAVY, PAPER, MUTED = "#ff6b35", "#0b1626", "#f7f4ef", "#5d6878"
GREY, LINE, WHITE = "#dcdfe2", "#c3c9d0", "#ffffff"
FONTS = Path(os.environ.get("INTER_DIR", "/usr/share/fonts/opentype/inter"))
WEIGHTS = {400: "Regular", 500: "Medium", 600: "SemiBold", 700: "Bold", 800: "ExtraBold"}
LOGO = Path(__file__).with_name("logo.svg")
END = 2.6                                             # seconds of end card


def ease(t, start, length=0.4):
    """0 before start, 1 after it, slowing down as it lands."""
    p = min(1.0, max(0.0, (t - start) / length))
    return 1 - (1 - p) ** 3


def between(t, a, b, fade=0.25):
    """Visible from a to b, with a short fade at each end."""
    return ease(t, a, fade) * (1 - ease(t, b - fade, fade))


def beat(t, start=0.35, length=0.7):
    """0, up to 1 and back to 0: a nudge that draws the eye."""
    p = (t - start) / length
    return 4 * p * (1 - p) if 0 < p < 1 else 0


def mix(a, b, p):
    x, y = ([int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in (a, b))
    return "#" + "".join(f"{round(m + (n - m) * p):02x}" for m, n in zip(x, y))


def rgba(colour, alpha):
    return tuple(int(colour[i:i + 2], 16) for i in (1, 3, 5)) + (round(255 * max(0, min(1, alpha))),)


@lru_cache(None)
def font(size, weight):
    face = "InterDisplay" if size >= 44 else "Inter"
    return ImageFont.truetype(str(FONTS / f"{face}-{WEIGHTS[weight]}.otf"), round(size * S))


@lru_cache(None)
def glyphs(text, size, weight, track):
    """Where each letter goes, kerned, with the tight spacing of our brand face."""
    f, x, out = font(size, weight), 0.0, []
    for i, letter in enumerate(text):
        out.append((letter, x))
        after = text[i + 1:i + 2]
        x += f.getlength(letter + after) - (f.getlength(after) if after else 0) + track * size * S
    return out, x / S


def logo_shapes():
    """The site's own logo file, turned into outlines."""
    shapes = []
    for d, dx, dy in re.findall(r'<path d="([^"]+)"[^>]*?translate\(([-\d.]+),([-\d.]+)\)', LOGO.read_text()):
        n, points, here = [float(v) for v in re.findall(r"-?[\d.]+", d)], [], None
        here = (n[0], n[1])
        points.append(here)
        for i in range(2, len(n) - 5, 6):
            a, b, e = (n[i], n[i + 1]), (n[i + 2], n[i + 3]), (n[i + 4], n[i + 5])
            for k in range(1, 9):
                u = k / 8
                points.append(tuple((1 - u) ** 3 * here[j] + 3 * u * (1 - u) ** 2 * a[j] + 3 * u * u * (1 - u) * b[j] + u ** 3 * e[j] for j in (0, 1)))
            here = e
        shapes.append([(x + float(dx), y + float(dy)) for x, y in points])
    return shapes


SHAPES = logo_shapes() if LOGO.exists() else []


class Canvas:
    def __init__(self, ground=PAPER):
        self.image = Image.new("RGB", (W * S, H * S), ground)
        self.d = ImageDraw.Draw(self.image, "RGBA")
        self.shown = {}                               # every word drawn, in order

    def box(self, x, y, w, h, fill=None, alpha=1, r=0, line=None, width=3):
        if alpha <= 0 or min(w, h) * S < 1:
            return
        r = min(r, w / 2, h / 2)
        self.d.rounded_rectangle([x * S, y * S, (x + w) * S - 1, (y + h) * S - 1], r * S,
                                 fill=rgba(fill, alpha) if fill else None,
                                 outline=rgba(line, alpha) if line else None, width=round(width * S))

    def dot(self, x, y, r, fill, alpha=1):
        self.d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill=rgba(fill, alpha))

    def line(self, points, fill=NAVY, width=6, alpha=1):
        if alpha > 0:
            self.d.line([(x * S, y * S) for x, y in points], fill=rgba(fill, alpha), width=round(width * S), joint="curve")
            for x, y in (points[0], points[-1]):
                self.dot(x, y, width / 2 - 0.3, fill, alpha)

    def arrow(self, x1, x2, y, fill=NAVY, width=6, alpha=1, head=16):
        self.line([(x1, y), (x2, y)], fill, width, alpha)
        self.line([(x2 - head, y - head), (x2, y), (x2 - head, y + head)], fill, width, alpha)

    def tick(self, x, y, size, fill=NAVY, width=8, alpha=1):
        self.line([(x - size, y), (x - size * 0.25, y + size * 0.7), (x + size, y - size * 0.75)], fill, width, alpha)

    def cross(self, x, y, size, fill=ORANGE, width=8, alpha=1):
        self.line([(x - size, y - size), (x + size, y + size)], fill, width, alpha)
        self.line([(x - size, y + size), (x + size, y - size)], fill, width, alpha)

    def text(self, x, y, text, size, weight=600, fill=NAVY, alpha=1, at="left", track=None):
        """One line. y is the top of the capitals' line box."""
        if alpha <= 0:
            return 0
        self.shown[text] = None
        track = (-0.028 if size >= 70 else -0.02 if size >= 40 else -0.008) if track is None else track
        letters, width = glyphs(text, size, weight, track)
        x -= {"left": 0, "centre": width / 2, "right": width}[at]
        for letter, dx in letters:
            self.d.text((x * S + dx, y * S), letter, font=font(size, weight), fill=rgba(fill, alpha))
        return width

    def lines(self, x, y, text, size, weight=600, fill=NAVY, alpha=1, wide=860, lead=1.14, at="left"):
        """Wrapped text. Returns the y under it."""
        before, rows, row = dict(self.shown), [], ""
        for part in text.split("\n"):
            for word in part.split():
                longer = f"{row} {word}".strip()
                if row and glyphs(longer, size, weight, -0.02)[1] > wide:
                    rows.append(row)
                    row = word
                else:
                    row = longer
            rows.append(row)
            row = ""
        for row in rows:
            self.text(x, y, row, size, weight, fill, alpha, at)
            y += size * lead
        if alpha > 0:
            self.shown = {**before, " ".join(text.split()): None}   # whole, not cut into rows
        return y

    def logo(self, x, y, height, fill=NAVY, alpha=1):
        k = height / 149
        for shape in SHAPES:
            self.d.polygon([((x + a * k) * S, (y + b * k) * S) for a, b in shape], fill=rgba(fill, alpha))

    # The parts every Reel shares. Nothing that matters goes above 230, below 1536 or right of 1000.
    def head(self, term, title, alpha=1):
        self.box(80, 252, 12, 44, ORANGE, alpha)
        self.text(110, 246, term, 42, 700, alpha=alpha)
        self.lines(80, 318, title, 96, 800, alpha=alpha, wide=920, lead=1.04)

    def say(self, t, beats):
        """The line under the picture: [(from, to, words)]."""
        for a, b, words in beats:
            alpha = between(t, a, b, 0.2) if a > 0 else 1 - ease(t, b - 0.2, 0.2)
            self.lines(80, 1330, words, 54, 700, alpha=alpha, wide=870)

    def source(self, words, alpha=1):
        self.lines(80, 1476, words, 32, 500, MUTED, alpha, wide=880, lead=1.2)

    def end(self, t, start, words):
        """The end card: one line to keep, and the site's own orange sign."""
        p = ease(t, start, 0.35)
        if p <= 0:
            return
        self.box(0, 0, W, H, NAVY, p)
        self.lines(80, 560, words, 92, 800, WHITE, p, wide=900, lead=1.08)
        up = 40 * (1 - ease(t, start + 0.15, 0.5))
        self.box(80, 1060 + up, 520, 180, ORANGE, p, r=36)
        self.logo(122, 1100 + up, 100, NAVY, p)
        self.text(240, 1092 + up, "Connective", 58, 600, NAVY, p)
        self.text(240, 1148 + up, "Labs", 58, 600, NAVY, p)


def load(path):
    sys.dont_write_bytecode = True
    spec = importlib.util.spec_from_file_location("piece", path)
    piece = importlib.util.module_from_spec(spec)
    sys.modules["reel"] = sys.modules[__name__]
    spec.loader.exec_module(piece)
    return piece


def frame(t):
    c = Canvas()
    PIECE.draw(c, t)
    return c.image.reduce(S)


def raw(number):
    return frame(number / FPS).tobytes()


def words(seconds):
    shown = {}
    for step in range(int(seconds * 5)):
        c = Canvas()
        PIECE.draw(c, step / 5)
        shown.update(c.shown)
    return [word for word in shown if not re.fullmatch(r"\d{1,3}|Month \d+", word)]


def main():
    global PIECE
    piece, out, *at = sys.argv[1:]
    PIECE = load(piece)
    if out == "words":
        return print(json.dumps(words(PIECE.SECONDS), ensure_ascii=False))
    if at:
        shots = [frame(float(t)) for t in at]
        sheet = Image.new("RGB", (400 * len(shots), 711), "white")
        for i, shot in enumerate(shots):
            sheet.paste(shot.resize((390, 693), Image.LANCZOS), (400 * i + 5, 9))
        return sheet.save(out)
    total = round(PIECE.SECONDS * FPS)
    command = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
               "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-shortest",   # a silent track, because some uploaders refuse a file without one
               "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
               "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", out]
    # The workers start first. Started later, they would hold ffmpeg's input open and it would never finish.
    with Pool() as pool, subprocess.Popen(command, stdin=subprocess.PIPE) as ffmpeg:
        for picture in pool.imap(raw, range(total), 4):
            ffmpeg.stdin.write(picture)
        ffmpeg.stdin.close()
        ffmpeg.wait()
    if ffmpeg.returncode:
        sys.exit("ffmpeg failed")
    print(f"built    {out}, {total / FPS:.1f} seconds, no sound")


if __name__ == "__main__":
    main()
