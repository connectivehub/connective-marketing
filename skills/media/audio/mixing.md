# Mixing voice, music and effects

Loudness and peak targets are in [the Reel build brief](../../produce/infographic-reels/build.md#sound). [mix.js](mix.js) does steps 2 to 4.

1. **Level each voice line first, then apply per-word volume.** The other way round cancels the emphasis.
2. **Duck the bed under speech** by about 90%. Look 40 ms ahead, release over 250 ms. Lowering the music everywhere is not the same thing, and Leon asked for ducking.
3. **Never clip.** Driving the voice through `tanh` and then boosting the mix made audible distortion. Use a look-ahead limiter (5 ms attack, 80 ms release, ceiling 0.84).
4. In a loop, run the limiter twice and wrap the indexes, so the seam matches.
5. Measure the finished file: `ffmpeg -i out.mp4 -af ebur128=peak=true -f null -`
