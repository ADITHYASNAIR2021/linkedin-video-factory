import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, LowerThird } from "./overlays";
import { Bars, Chat, Code, Drop, Flow } from "./scenes/diagrams";
import { ExamScene, Sheet } from "./scenes/paper";
import { Checklist, Compare, Question, Statement } from "./scenes/text";
import { Fit, ThemeProvider, useTheme } from "./theme";
import type { ExamVisual, Scene, VideoProps, Visual } from "./types";

const isExam = (visual: Visual): visual is ExamVisual => visual.type.startsWith("exam-");

const renderVisual = (visual: Exclude<Visual, ExamVisual>, first: boolean): React.ReactNode => {
  switch (visual.type) {
    case "statement":
      return <Statement visual={visual} first={first} />;
    case "checklist":
      return <Checklist visual={visual} first={first} />;
    case "compare":
      return <Compare visual={visual} first={first} />;
    case "question":
      return <Question visual={visual} first={first} />;
    case "flow":
      return <Flow visual={visual} first={first} />;
    case "code":
      return <Code visual={visual} first={first} />;
    case "chat":
      return <Chat visual={visual} first={first} />;
    case "drop":
      return <Drop visual={visual} first={first} />;
    case "bars":
      return <Bars visual={visual} first={first} />;
    default:
      throw new Error(`Unknown scene type: ${JSON.stringify(visual)}`);
  }
};

const SceneFrame: React.FC<{ scene: Scene; first: boolean; last: boolean }> = ({ scene, first, last }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const total = scene.duration * fps;
  const fadeIn = first ? 1 : interpolate(frame, [0, 7], [0, 1], { extrapolateRight: "clamp" });
  const fadeOut = last ? 1 : interpolate(frame, [total - 6, total], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const zoom = interpolate(frame, [0, total], [1, 1.02]);
  return (
    <AbsoluteFill style={{ opacity: Math.min(fadeIn, fadeOut), scale: String(zoom), transformOrigin: "50% 38%" }}>
      <Fit>{isExam(scene.visual) ? null : renderVisual(scene.visual, first)}</Fit>
    </AbsoluteFill>
  );
};

const Stage: React.FC<VideoProps> = ({ scenes, captions, person }) => {
  const theme = useTheme();
  const { fps } = useVideoConfig();
  const paper = theme.mode === "paper";
  const misfit = scenes.find((scene) => isExam(scene.visual) !== paper);
  if (misfit) throw new Error(`Scene ${misfit.id}: "exam-" scenes and the exam-paper theme only work together`);
  return (
    <AbsoluteFill style={{ backgroundColor: theme.bg, overflow: "hidden" }}>
      {scenes.map((scene, i) => {
        const from = Math.round(scene.from * fps);
        const end = Math.round((scene.from + scene.duration) * fps);
        return (
          // A sheet stays put for half a second while the next one slides over it.
          <Sequence key={scene.id} name={scene.id} from={from} durationInFrames={end - from + (paper ? Math.round(fps / 2) : 0)}>
            {isExam(scene.visual) ? (
              <Sheet first={i === 0}>
                <ExamScene visual={scene.visual} />
              </Sheet>
            ) : (
              <SceneFrame scene={scene} first={i === 0} last={i === scenes.length - 1} />
            )}
          </Sequence>
        );
      })}
      <Captions captions={captions} />
      <LowerThird name={person.name} role={person.role} />
    </AbsoluteFill>
  );
};

export const LinkedInVideo: React.FC<VideoProps> = (props) => (
  <ThemeProvider name={props.theme}>
    <Stage {...props} />
  </ThemeProvider>
);
