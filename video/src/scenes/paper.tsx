import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { EASE, ZONES, useReveal, useTheme } from "../theme";
import type { ExamVisual } from "../types";

/** The exam paper look: printed questions, the candidate's blue pen, the examiner's red pen. */
export const PRINT = "Cambria, Georgia, serif";
export const PEN = "'Ink Free', 'Segoe Print', cursive";
const BLUE = "#2140AE";

/** Every text line is a whole number of rules tall, so writing always sits on the ruled lines. */
const RULE = 66;
const TOP = 90;
const MARGIN = 150;
const LEFT = 186;
const WIDTH = 1080 - LEFT - 64;

export const Paper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const theme = useTheme();
  return (
    <AbsoluteFill style={{ backgroundColor: theme.bg }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          height: ZONES.lowerThird.top,
          backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 ${RULE - 2}px, ${theme.line} ${RULE - 2}px ${RULE}px)`,
          backgroundPosition: `0 ${TOP}px`,
        }}
      >
        <div style={{ position: "absolute", left: MARGIN, top: 0, bottom: 0, width: 3, background: "#E9A3A8" }} />
      </div>
      <div style={{ position: "absolute", left: LEFT, top: TOP, width: WIDTH }}>{children}</div>
    </AbsoluteFill>
  );
};

/** A new sheet is laid over the last one. */
export const Sheet: React.FC<{ first: boolean; children: React.ReactNode }> = ({ first, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = first ? 1 : interpolate(frame, [0, 0.4 * fps], [0, 1], { extrapolateRight: "clamp", easing: EASE });
  return (
    <AbsoluteFill
      style={{
        translate: `${(1 - p) * 1130}px 0px`,
        rotate: `${(1 - p) * 2.5}deg`,
        boxShadow: p < 1 ? "0 0 0 3px #C3CCDA" : undefined,
      }}
    >
      <Paper>{children}</Paper>
    </AbsoluteFill>
  );
};

const Print: React.FC<{ size?: number; rules?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({
  size = 60,
  rules = 1,
  children,
  style,
}) => {
  const theme = useTheme();
  return (
    <div
      style={{
        fontFamily: PRINT,
        fontWeight: 700,
        fontSize: size,
        lineHeight: `${RULE * rules}px`,
        letterSpacing: "-0.012em",
        color: theme.text,
        ...style,
      }}
    >
      <span style={{ position: "relative", top: size * 0.1 }}>{children}</span>
    </div>
  );
};

/** Handwriting, written word by word from left to right. */
const Write: React.FC<{
  text: string;
  at: number;
  color: string;
  size?: number;
  rules?: number;
  /** letters per second */
  speed?: number;
  style?: React.CSSProperties;
}> = ({ text, at, color, size = 72, rules = 1, speed = 34, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.split(" ");
  const starts = words.map((_, i) => at + words.slice(0, i).join(" ").length / speed);
  return (
    <div style={{ fontFamily: PEN, fontWeight: 700, fontSize: size, lineHeight: `${RULE * rules}px`, color, WebkitTextStroke: `${size * 0.018}px ${color}`, ...style }}>
      {words.map((word, i) => {
        const p = interpolate(frame, [starts[i] * fps, (starts[i] + Math.max(0.1, word.length / speed)) * fps], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        return (
          <React.Fragment key={i}>
            <span
              style={{
                display: "inline-block",
                position: "relative",
                top: size * 0.08,
                visibility: p > 0 ? "visible" : "hidden",
                clipPath: p < 1 ? `inset(-30% ${(1 - p) * 100}% -30% -10%)` : undefined,
              }}
            >
              {word}
            </span>{" "}
          </React.Fragment>
        );
      })}
    </div>
  );
};

/** Pen strokes drawn one after the other. */
const Pen: React.FC<{
  paths: string[];
  at: number;
  color: string;
  box: [number, number];
  width?: number;
  seconds?: number;
  style?: React.CSSProperties;
}> = ({ paths, at, color, box, width = 8, seconds = 0.4, style }) => {
  const p = useReveal(at, seconds) * paths.length;
  return (
    <svg
      width={box[0]}
      height={box[1]}
      viewBox={`0 0 ${box[0]} ${box[1]}`}
      style={{ position: "absolute", overflow: "visible", ...style }}
    >
      {paths.map((d, i) => {
        const part = Math.min(1, Math.max(0, p - i));
        return part > 0 ? (
          <path key={i} d={d} pathLength={1} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={1} strokeDashoffset={1 - part} />
        ) : null;
      })}
    </svg>
  );
};

const TICK = "M6 58 C16 66 26 82 34 96 C54 56 86 24 128 6";
/** One stroke across the full width of its parent, for striking out and underlining. */
const Across: React.FC<{ at: number; color: string; top: number }> = ({ at, color, top }) => {
  const p = useReveal(at, 0.35);
  if (p === 0) return null;
  return (
    <svg
      viewBox="0 0 100 22"
      preserveAspectRatio="none"
      style={{ position: "absolute", left: -10, top, width: "calc(100% + 20px)", height: 22, overflow: "visible", clipPath: `inset(-20px ${(1 - p) * 100}% -20px -20px)` }}
    >
      <path d="M0 14 C30 5 65 19 100 7" fill="none" stroke={color} strokeWidth={9} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
};

const ellipse = (w: number, h: number) =>
  `M${w * 0.62} ${h * 0.03} C${w * 0.2} ${-h * 0.05} ${-w * 0.03} ${h * 0.25} ${w * 0.01} ${h * 0.56} C${w * 0.05} ${h * 1.03} ${w * 0.6} ${h * 1.08} ${w * 0.88} ${h * 0.86} C${w * 1.1} ${h * 0.6} ${w} ${h * 0.02} ${w * 0.5} ${h * 0.07}`;
const boxPath = (w: number, h: number) => `M4 6 L${w - 3} 3 L${w} ${h - 4} L3 ${h} L6 0`;

const when = (item: { at?: number }, fallback: number) => item.at ?? fallback;

/** A printed question with its number in the margin. */
const Question: React.FC<{ number: string; text: string }> = ({ number, text }) => (
  <div style={{ position: "relative" }}>
    <Print size={64} style={{ position: "absolute", left: -LEFT + 72 }}>
      {number}
    </Print>
    <Print size={64} style={{ textWrap: "balance" }}>
      {text}
    </Print>
  </div>
);

type V<T extends ExamVisual["type"]> = { visual: Extract<ExamVisual, { type: T }> };

const Hook: React.FC<V<"exam-hook">> = ({ visual }) => {
  const theme = useTheme();
  return (
    <div style={{ paddingTop: RULE }}>
      <Print size={128} rules={2} style={{ letterSpacing: "-0.03em" }}>
        {visual.title}
      </Print>
      <Pen paths={[TICK]} box={[134, 100]} at={0.05} seconds={0.3} width={15} color={theme.accent} style={{ right: -34, top: RULE * 3 + 4 }} />
      <Write text={visual.red.text} at={when(visual.red, 0.5)} size={124} rules={2} speed={42} color={theme.accent} style={{ marginTop: RULE, rotate: "-2.5deg", transformOrigin: "0 50%" }} />
    </div>
  );
};

const Form: React.FC<V<"exam-form">> = ({ visual }) => {
  const theme = useTheme();
  return (
    <div>
      {visual.fields.map((field, i) => (
        <div key={i} style={{ marginBottom: RULE }}>
          <Print size={42} style={{ fontWeight: 400, color: theme.muted, letterSpacing: 0 }}>
            {field.label}
          </Print>
          <Write text={field.text} at={when(field, 0.4 + i * 0.6)} size={74} color={BLUE} />
        </div>
      ))}
      <Write text={visual.note.text} at={when(visual.note, 3)} size={94} rules={2} color={theme.accent} style={{ rotate: "-2deg", transformOrigin: "0 50%" }} />
    </div>
  );
};

const Choice: React.FC<V<"exam-choice">> = ({ visual }) => {
  const theme = useTheme();
  return (
    <div>
      <Print size={64}>{visual.title}</Print>
      {visual.rows.map((row, i) => (
        <div key={i} style={{ marginTop: RULE }}>
          <Print size={50} style={{ fontWeight: 400, color: theme.muted, letterSpacing: 0 }}>
            {row.label}
          </Print>
          {row.options.map((option, k) => (
            <div key={k} style={{ position: "relative", height: RULE * 1.0, marginTop: k ? RULE : 0, display: "flex", alignItems: "center" }}>
              <div style={{ width: 58, height: 58, border: `4px solid ${theme.text}`, marginRight: 30, background: theme.bg, position: "relative", top: 4 }} />
              <Print size={72}>{option}</Print>
              {k === row.pick ? (
                <Pen paths={[TICK]} box={[134, 100]} at={when(row, 0.5 + i)} width={18} color={i ? theme.accent : BLUE} style={{ left: 2, top: -8, scale: "0.62", transformOrigin: "0 0" }} />
              ) : null}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
};

const Answer: React.FC<V<"exam-answer">> = ({ visual }) => {
  const theme = useTheme();
  const lines = visual.answer.text.split("\n");
  const start = when(visual.answer, 1);
  const cross = when(visual.wrong, start + 1.5);
  return (
    <div>
      <Question number={visual.number} text={visual.question} />
      <div style={{ marginTop: RULE, position: "relative" }}>
        {lines.map((line, i) => (
          <div key={i} style={{ position: "relative", width: "fit-content" }}>
            <Write text={line} at={start + i * 0.5} size={84} color={BLUE} />
            <Across at={cross + i * 0.2} color={theme.accent} top={RULE / 2} />
          </div>
        ))}
      </div>
      <Write text={visual.wrong.text} at={cross + 0.3} size={92} rules={2} color={theme.accent} style={{ rotate: "-2deg", transformOrigin: "0 50%" }} />
      <div style={{ position: "relative", width: 660 }}>
        <Write text={visual.fix.text} at={when(visual.fix, cross + 1.5)} size={118} rules={2} color={theme.accent} />
        <Across at={when(visual.fix, cross + 1.5) + 0.9} color={theme.accent} top={RULE * 4 + 8} />
      </div>
    </div>
  );
};

/** Three boxes in blue pen, with the examiner adding a gate in red on the way in and on the way out. */
const Gates: React.FC<V<"exam-gates">> = ({ visual }) => {
  const theme = useTheme();
  const w = 700;
  const h = RULE * 1.5;
  const step = RULE * 3;
  const base = when(visual.boxes[0], 1);
  return (
    <div>
      <Question number={visual.number} text={visual.question} />
      <div style={{ position: "relative", marginTop: RULE, height: step * 2 + h }}>
        {visual.boxes.map((box, i) => {
          const at = when(box, base + i * 0.35);
          return (
            <div key={i} style={{ position: "absolute", top: step * i, left: 0, width: w, height: h }}>
              <Pen paths={[boxPath(w, h)]} box={[w, h]} at={at} seconds={0.6} width={6} color={BLUE} style={{ left: 0, top: 0 }} />
              <Write text={box.text} at={at + 0.15} size={72} rules={1.5} color={BLUE} style={{ textAlign: "center" }} />
              {i < visual.boxes.length - 1 ? (
                <Pen paths={[`M10 0 C14 30 8 60 12 ${step - h - 14}`, `M-8 ${step - h - 34} L12 ${step - h - 12} L32 ${step - h - 36}`]} box={[24, step - h]} at={at + 0.4} width={6} color={BLUE} style={{ left: 90, top: h + 6 }} />
              ) : null}
            </div>
          );
        })}
        {visual.gates.map((gate, i) => {
          const at = when(gate, base + 2 + i);
          const top = h + step * i + (step - h) / 2;
          return (
            <div key={i} style={{ position: "absolute", left: 20, top: top - RULE / 2, width: WIDTH - 20, height: RULE }}>
              <Pen paths={["M0 6 C60 -2 110 12 164 3", "M2 26 C60 18 110 32 166 22"]} box={[166, 30]} at={at} seconds={0.45} width={10} color={theme.accent} style={{ left: 0, top: RULE / 2 - 16 }} />
              <Write text={gate.text} at={at + 0.25} size={80} color={theme.accent} style={{ position: "absolute", left: 200, top: 0, whiteSpace: "nowrap" }} />
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Before and after bars. The second is shorter by exactly `percent`. */
const Drop: React.FC<V<"exam-drop">> = ({ visual }) => {
  const theme = useTheme();
  const at = when(visual.after, 3);
  const full = WIDTH - 20;
  const h = RULE;
  const bar = (label: string, w: number, start: number, color: string) => {
    const count = Math.floor(w / 34);
    const hatch = Array.from({ length: count }, (_, i) => `M${i * 34 + 8} ${h - 6} L${Math.min(w - 4, i * 34 + 40)} 6`).join(" ");
    return (
      <div style={{ marginTop: RULE }}>
        <Write text={label} at={start} size={64} color={color} style={{ letterSpacing: "0.09em" }} />
        <div style={{ position: "relative", height: h }}>
          <Pen paths={[hatch]} box={[w, h]} at={start + 0.3} seconds={0.9} width={5} color={color} style={{ left: 0, top: 0 }} />
          <Pen paths={[boxPath(w, h)]} box={[w, h]} at={start + 0.1} seconds={0.6} width={6} color={color} style={{ left: 0, top: 0 }} />
        </div>
      </div>
    );
  };
  return (
    <div>
      <Question number={visual.number} text={visual.question} />
      {bar(visual.before.text, full, when(visual.before, 1), BLUE)}
      {bar(visual.after.text, full * (1 - visual.percent / 100), at, theme.accent)}
      <div style={{ position: "relative", marginTop: RULE, width: 620 }}>
        <Write text={`~${visual.percent}% lower`} at={at + 0.5} size={132} rules={2} color={theme.accent} style={{ whiteSpace: "nowrap" }} />
        <Write text={visual.after.sub ?? ""} at={at + 1} size={66} color={theme.accent} style={{ whiteSpace: "nowrap" }} />
      </div>
    </div>
  );
};

const SelfCheck: React.FC<V<"exam-checklist">> = ({ visual }) => {
  const theme = useTheme();
  return (
    <div>
      <Print size={96} rules={1.5} style={{ textWrap: "balance", letterSpacing: "-0.025em" }}>
        {visual.title}
      </Print>
      {visual.items.map((item, i) => (
        <div key={i} style={{ position: "relative", height: RULE, marginTop: RULE, display: "flex", alignItems: "center" }}>
          <Print size={64} style={{ position: "absolute", left: -LEFT + 72 }}>{`${i + 1}.`}</Print>
          <Print size={60}>{item.text}</Print>
          <div style={{ marginLeft: "auto", width: 62, height: 62, border: `4px solid ${theme.text}`, background: theme.bg, position: "relative", top: 4 }} />
        </div>
      ))}
      <div style={{ position: "relative", marginTop: RULE, width: "fit-content" }}>
        <Write text={visual.score.text} at={when(visual.score, 1.2)} size={92} rules={2} color={theme.accent} style={{ padding: "0 40px" }} />
        <Pen paths={[ellipse(visual.score.text.length * 41 + 80, RULE * 1.9)]} box={[visual.score.text.length * 41 + 80, RULE * 2]} at={when(visual.score, 1.2) + 0.7} seconds={0.7} width={9} color={theme.accent} style={{ left: 0, top: 4 }} />
      </div>
    </div>
  );
};

export const ExamScene: React.FC<{ visual: ExamVisual }> = ({ visual }) => {
  switch (visual.type) {
    case "exam-hook":
      return <Hook visual={visual} />;
    case "exam-form":
      return <Form visual={visual} />;
    case "exam-choice":
      return <Choice visual={visual} />;
    case "exam-answer":
      return <Answer visual={visual} />;
    case "exam-gates":
      return <Gates visual={visual} />;
    case "exam-drop":
      return <Drop visual={visual} />;
    case "exam-checklist":
      return <SelfCheck visual={visual} />;
  }
};
