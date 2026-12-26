import React from "react";
import { MONO, Reveal, SANS, revealAt, toneColor, useReveal, useTheme } from "../theme";
import type { Item, Visual } from "../types";

type P<T extends Visual["type"]> = { visual: Extract<Visual, { type: T }>; first: boolean };

export const Title: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const theme = useTheme();
  return (
    <div
      style={{
        fontFamily: SANS,
        fontWeight: 800,
        fontSize: 72,
        lineHeight: 1.1,
        letterSpacing: "-0.025em",
        color: theme.text,
        marginBottom: 48,
        textWrap: "balance",
      }}
    >
      {children}
    </div>
  );
};

export const Statement: React.FC<P<"statement">> = ({ visual, first }) => {
  const theme = useTheme();
  const longest = Math.max(...visual.lines.map((l) => l.text.length));
  const size = longest <= 12 ? 176 : longest <= 34 ? 126 : 92;
  return (
    <div style={{ fontFamily: SANS }}>
      {visual.kicker ? (
        <div style={{ fontWeight: 600, fontSize: 48, color: theme.muted, marginBottom: 32 }}>{visual.kicker}</div>
      ) : null}
      {visual.lines.map((line, i) => (
        // The first line of the video is on screen from frame 0: it is the muted hook and the feed thumbnail.
        <Reveal key={i} at={first && i === 0 ? -1 : revealAt(line, i)} style={{ marginBottom: 28 }}>
          <div
            style={{
              fontWeight: 800,
              fontSize: size,
              lineHeight: 1.04,
              letterSpacing: "-0.035em",
              color: toneColor(theme, line.tone, theme.text),
              textWrap: "balance",
            }}
          >
            {line.text}
          </div>
          {line.sub ? (
            <div style={{ fontWeight: 500, fontSize: 50, lineHeight: 1.28, color: theme.muted, marginTop: 20 }}>
              {line.sub}
            </div>
          ) : null}
        </Reveal>
      ))}
    </div>
  );
};

const Mark: React.FC<{ item: Item; at: number }> = ({ item, at }) => {
  const theme = useTheme();
  const p = useReveal(at + 0.2, 0.35);
  const open = item.tone === "open";
  const color = open ? theme.muted : toneColor(theme, item.tone, theme.accent);
  const d = item.tone === "bad" ? "M16 16 L40 40 M40 16 L16 40" : "M13 29 L24 40 L44 17";
  return (
    <svg width={76} height={76} viewBox="0 0 56 56" style={{ flexShrink: 0 }}>
      <rect x={3} y={3} width={50} height={50} rx={10} fill="none" stroke={color} strokeWidth={4} />
      <path
        d={d}
        pathLength={1}
        fill="none"
        stroke={color}
        strokeWidth={6}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={1}
        strokeDashoffset={1 - p}
        opacity={p > 0 && !open ? 1 : 0}
      />
    </svg>
  );
};

export const Checklist: React.FC<P<"checklist">> = ({ visual }) => {
  const theme = useTheme();
  return (
    <div style={{ fontFamily: SANS }}>
      <Title>{visual.title}</Title>
      {visual.items.map((item, i) => (
        <Reveal key={i} at={revealAt(item, i)}>
          <div
            style={{
              display: "flex",
              gap: 32,
              alignItems: "center",
              padding: "36px 0",
              borderTop: `2px solid ${theme.line}`,
            }}
          >
            <Mark item={item} at={revealAt(item, i)} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 60, lineHeight: 1.15, color: theme.text }}>{item.text}</div>
              {item.sub ? (
                <div style={{ fontWeight: 500, fontSize: 42, lineHeight: 1.3, color: theme.muted, marginTop: 6 }}>
                  {item.sub}
                </div>
              ) : null}
            </div>
          </div>
        </Reveal>
      ))}
    </div>
  );
};

export const Compare: React.FC<P<"compare">> = ({ visual }) => {
  const theme = useTheme();
  const column = (side: { title: string; items: Item[] }, tone: string, offset: number) => (
    <div style={{ flex: 1, background: theme.panel, borderRadius: 20, padding: "52px 36px 40px" }}>
      <div style={{ fontWeight: 800, fontSize: 64, letterSpacing: "-0.025em", color: tone, marginBottom: 32 }}>
        {side.title}
      </div>
      {side.items.map((item, i) => (
        <Reveal key={i} at={revealAt(item, i + offset)}>
          <div
            style={{
              fontWeight: 600,
              fontSize: 52,
              lineHeight: 1.18,
              color: theme.text,
              padding: "36px 0",
              borderTop: `2px solid ${theme.line}`,
            }}
          >
            {item.text}
          </div>
        </Reveal>
      ))}
    </div>
  );
  return (
    <div style={{ fontFamily: SANS, display: "flex", gap: 28 }}>
      {column(visual.left, theme.muted, 0)}
      {column(visual.right, theme.accent, visual.left.items.length)}
    </div>
  );
};

export const Question: React.FC<P<"question">> = ({ visual }) => {
  const theme = useTheme();
  const p = useReveal(0.5, 0.7);
  return (
    <div style={{ fontFamily: SANS }}>
      <div
        style={{
          fontWeight: 800,
          fontSize: visual.text.length > 60 ? 84 : 100,
          lineHeight: 1.08,
          letterSpacing: "-0.03em",
          color: theme.text,
          textWrap: "balance",
        }}
      >
        {visual.text}
      </div>
      <div style={{ height: 10, width: `${p * 100}%`, background: theme.accent, borderRadius: 5, margin: "48px 0 32px" }} />
      <div style={{ fontFamily: MONO, fontWeight: 500, fontSize: 38, color: theme.muted, opacity: p }}>
        Tell me in the comments
      </div>
    </div>
  );
};
