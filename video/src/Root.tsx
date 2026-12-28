import { Composition } from "remotion";
import { FPS } from "./brand.ts";
import { Drama, dramaFrames, type DramaProps } from "./Drama.tsx";
import { Reel, reelFrames, type ReelProps } from "./Reel.tsx";
import { Infographic, infographicFrames, type InfographicProps } from "./Infographic.tsx";

const infographic: InfographicProps = {
  title: "Title",
  limit: { value: 8, label: "One person can check 8" },
  rows: [{ label: "By hand", done: 5, waiting: 0 }],
  doneLabel: "sent",
  waitingLabel: "waiting",
  ending: "Ending",
  note: "Illustrative figures",
};
const reel: ReelProps = { board: null, audio: [], spoken: {} };
const drama: DramaProps = { clips: [], end: { line: "Ending", by: "By Connective Labs" } };

export const Root = () => (
  <>
    <Composition
      id="Infographic"
      component={Infographic}
      width={1080}
      height={1350}
      fps={FPS}
      durationInFrames={300}
      defaultProps={infographic}
      calculateMetadata={({ props }) => ({ durationInFrames: infographicFrames(props) })}
    />
    <Composition
      id="Reel"
      component={Reel}
      width={1080}
      height={1920}
      fps={FPS}
      durationInFrames={300}
      defaultProps={reel}
      calculateMetadata={({ props }) => ({ durationInFrames: reelFrames(props) })}
    />
    <Composition
      id="Drama"
      component={Drama}
      width={1080}
      height={1920}
      fps={FPS}
      durationInFrames={300}
      defaultProps={drama}
      calculateMetadata={({ props }) => ({ durationInFrames: dramaFrames(props) })}
    />
  </>
);
