import themes from "./themes.json";

export type ThemeName = keyof typeof themes;
export type Theme = (typeof themes)[ThemeName];
export type Tone = "good" | "bad" | "accent" | "plain" | "open";

/** `at` is seconds from the start of the scene, resolved from `cue` by scripts/timeline.py. */
export type Item = { text: string; sub?: string; tone?: Tone; cue?: string; at?: number };

type Pen = { text: string; sub?: string; cue?: string; at?: number };

/** Scenes for the exam-paper theme. */
export type ExamVisual =
  | { type: "exam-hook"; title: string; red: Pen }
  | { type: "exam-form"; fields: (Pen & { label: string })[]; note: Pen }
  | { type: "exam-choice"; title: string; rows: { label: string; options: string[]; pick: number; cue?: string; at?: number }[] }
  | { type: "exam-answer"; number: string; question: string; answer: Pen; wrong: Pen; fix: Pen }
  | { type: "exam-gates"; number: string; question: string; boxes: Pen[]; gates: Pen[] }
  | { type: "exam-drop"; number: string; question: string; percent: number; before: Pen; after: Pen }
  | { type: "exam-checklist"; title: string; items: { text: string }[]; score: Pen };

export type Visual =
  | ExamVisual
  | { type: "statement"; kicker?: string; lines: Item[] }
  | { type: "compare"; left: { title: string; items: Item[] }; right: { title: string; items: Item[] } }
  | { type: "checklist"; title: string; items: Item[] }
  | { type: "flow"; title?: string; nodes: Item[] }
  | { type: "code"; title: string; lines: Item[] }
  | { type: "chat"; title?: string; messages: (Item & { from: "user" | "model" })[] }
  | { type: "bars"; title: string; unit?: string; source: string; bars: (Item & { value: number })[] }
  | { type: "drop"; title: string; percent: number; before: string; after: Item }
  | { type: "question"; text: string };

export type Scene = { id: string; from: number; duration: number; visual: Visual };
export type Word = { t: string; start: number; end: number };
export type Caption = { start: number; end: number; words: Word[] };

export type VideoProps = {
  slug: string;
  theme: ThemeName;
  /** seconds */
  duration: number;
  scenes: Scene[];
  captions: Caption[];
  person: { name: string; role: string };
};
