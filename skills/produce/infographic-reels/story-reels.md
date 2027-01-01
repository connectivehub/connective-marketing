# Story Reels with cut-out people

The style used from 1 January 2027: real cut-out people over real places, slammed-in cards and stamps, word-by-word captions. Code and two worked examples are in [video/story](../../../video/story).

## Make one

| # | Do |
| --- | --- |
| 1 | Write the script and get it approved, then voice it in [one block](media/voice/gemini_tts.py) |
| 2 | Put `storyboard.json` and `v0.wav`, `v1.wav` ... in a piece folder on the marketing drive |
| 3 | `python video/story/audio.py <piece> <style>`: styles are news, lofi, marimba, tension, march, pop |
| 4 | Add cut-outs, `bg0.jpg` ... and `logo.svg` to `<piece>/public` |
| 5 | Copy the closest example `.jsx`, change its scenes, render stills and look at every one |
| 6 | Render, then set loudness to about -14 LUFS: `ffmpeg -af "volume=5dB,alimiter=limit=0.8:level=false"` |

## What we learned

- **Cast Singaporeans.** East and Southeast Asian faces, and an older person when the script says experienced.
- **A real place behind each scene** that matches the line: office, road, loading bay. Blur it a little and tint it with the scene colour. Don't repeat one in a Reel.
- **A different music style from the last Reel.**
- **Check every cut-out** for a lost head or hair. Use the `isnet-general-use` and `u2net_human_seg` models of rembg together. `bria-rmbg` isn't licensed for commercial use.
- **Keep stamps above the captions,** and off faces.
- **Draw a thing when stock photos don't fit,** as with the lorry and the height bar.
- **No "Example" disclaimers.**
- **Never repeat a story** that's already posted. Check the live accounts first.
- **Photos:** Pexels and StockSnap gave usable free ones. Pixabay limits requests quickly. Keep them on the drive, not here.

## Posting

- Buffer refused automatic YouTube Shorts on the free plan on 1 January 2027; use its phone reminder.
- Buffer attaches Instagram library music to Reels only, so our music goes in the file.
- Carousels are images and are never turned into video.
