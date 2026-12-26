import { Composition } from "remotion";
import { LinkedInVideo } from "./Video";
import type { VideoProps } from "./types";

const FPS = 30;

const defaultProps: VideoProps = {
  slug: "preview",
  theme: "navy-cyan",
  duration: 3,
  scenes: [
    { id: "s1", from: 0, duration: 3, visual: { type: "statement", lines: [{ text: "Pass --props=work/<slug>/timeline.json" }] } },
  ],
  captions: [],
  person: { name: "Your Name", role: "Your role" },
};

export const RemotionRoot: React.FC = () => (
  <Composition
    id="LinkedInVideo"
    component={LinkedInVideo}
    width={1080}
    height={1350}
    fps={FPS}
    durationInFrames={FPS * 3}
    defaultProps={defaultProps}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.round(props.duration * FPS) })}
  />
);
