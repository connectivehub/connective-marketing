// Renders one story Reel, or one still per scene to check before the full render.
//   node video/story/render.mjs <scenes.jsx> <piece folder> out.mp4
//   node video/story/render.mjs <scenes.jsx> <piece folder> --stills <folder>
// The piece folder holds timeline.json (from audio.py) and public/ (cut-outs, bg<scene>.jpg, logo.svg, final.wav).
import {bundle} from "@remotion/bundler";
import {renderMedia, renderStill, selectComposition} from "@remotion/renderer";
import fs from "node:fs";
import path from "node:path";

const [scenes, piece, out, stills] = process.argv.slice(2);
const timeline = path.resolve(piece, "timeline.json");
const serveUrl = await bundle({
  entryPoint: path.resolve(scenes),
  publicDir: path.resolve(piece, "public"),
  webpackOverride: (c) => ({...c, resolve: {...c.resolve, alias: {...c.resolve?.alias, timeline}}}),
});
const composition = await selectComposition({serveUrl, id: "Reel"});
if (out === "--stills") {
  const T = JSON.parse(fs.readFileSync(timeline));
  for (let i = 0; i < T.beats.length; i++) {
    const from = i ? T.beats[i].from : 0;
    const to = i + 1 < T.beats.length ? T.beats[i + 1].from : T.frames;
    await renderStill({serveUrl, composition, frame: Math.round(from + (to - from) * 0.8), output: path.resolve(stills, `s${i}.png`)});
  }
} else {
  await renderMedia({serveUrl, composition, codec: "h264", crf: 20, concurrency: 2, outputLocation: path.resolve(out)});
}
