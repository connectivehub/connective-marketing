#!/usr/bin/env python3
"""render_frames.py page.html out.mp4 seconds fps. The page sets window.__ready and window.__render(t),
and draws into <canvas id="c">. Needs Python playwright with Chromium, and ffmpeg."""
import asyncio, base64, pathlib, subprocess, sys
from playwright.async_api import async_playwright

async def main(page_file, out, seconds, fps):
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "image2pipe", "-framerate", str(fps), "-i", "-",
        "-vf", "scale=in_range=full:out_range=tv,format=yuv420p", "-c:v", "libx264", "-crf", "17",
        "-profile:v", "high", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page()
        await page.goto(pathlib.Path(page_file).resolve().as_uri())
        await page.wait_for_function("window.__ready")
        for f in range(round(seconds * fps)):
            url = await page.evaluate(f'() => {{ __render({f / fps}); return document.getElementById("c").toDataURL("image/jpeg", .95) }}')
            ff.stdin.write(base64.b64decode(url.split(",")[1]))
        await browser.close()
    ff.stdin.close()
    sys.exit(ff.wait())

asyncio.run(main(sys.argv[1], sys.argv[2], float(sys.argv[3]), int(sys.argv[4])))
