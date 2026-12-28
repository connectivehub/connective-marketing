# Making video files

## Frame-exact MP4 (the file to post)
[render_frames.py](render_frames.py) steps a [canvas page](../animation/canvas.md) one frame at a time and pipes JPEGs to ffmpeg. It drops no frames, whatever the computer's speed. About 46 seconds for 900 frames on two cores.

```
python3 skills/produce/infographic-reels/media/export/render_frames.py page.html out.mp4 15 60
ffmpeg -i out.mp4 -i mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -ac 2 -shortest -movflags +faststart final.mp4
```

The Reel file spec is in [the build brief](../../build.md#the-file).

## Download button inside the page
- `canvas.captureStream(60)` with `MediaRecorder`, starting at time 0. Add the audio track from a `MediaStreamDestination`.
- Try MIME types in order with `isTypeSupported`. Some browsers give only WebM.
- It records in real time, so a hidden tab or a slow computer drops frames. Stop and say so if the tab is hidden.
- A page in a sandboxed frame may block `<a download>`. Give a second Save button and use the host's download method if it has one.
