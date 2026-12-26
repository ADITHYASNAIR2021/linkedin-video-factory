import React from "react";
import { MONO, Reveal, SANS, revealAt, toneColor, useReveal, useTheme } from "../theme";
import type { Item, Theme, Visual } from "../types";
import { Title } from "./text";

type P<T extends Visual["type"]> = { visual: Extract<Visual, { type: T }>; first: boolean };

const Arrow: React.FC<{ at: number }> = ({ at }) => {
  const theme = useTheme();
  const p = useReveal(at, 0.3);
  return (
    <svg width={40} height={52} viewBox="0 0 40 52" style={{ display: "block", margin: "0 auto" }}>
      <line x1={20} y1={4} x2={20} y2={4 + 38 * p} stroke={theme.muted} strokeWidth={4} opacity={p > 0 ? 1 : 0} />
      <path d="M8 32 L20 46 L32 32" fill="none" stroke={theme.muted} strokeWidth={4} opacity={p >= 0.95 ? 1 : 0} />
    </svg>
  );
};

export const Flow: React.FC<P<"flow">> = ({ visual }) => {
  const theme = useTheme();
  return (
    <div style={{ fontFamily: SANS }}>
      {visual.title ? <Title>{visual.title}</Title> : null}
      {visual.nodes.map((node, i) => {
        const at = revealAt(node, i);
        const color = toneColor(theme, node.tone, theme.line);
        return (
          <React.Fragment key={i}>
            {i > 0 ? <Arrow at={Math.max(0, at - 0.25)} /> : null}
            <Reveal at={at}>
              <div
                style={{
                  background: theme.panel,
                  border: `4px solid ${color}`,
                  borderRadius: 18,
                  padding: "26px 36px",
                  display: "flex",
                  alignItems: "baseline",
                  justifyContent: "space-between",
                  gap: 28,
                }}
              >
                <span style={{ fontWeight: 700, fontSize: 46, color: theme.text }}>{node.text}</span>
                {node.sub ? (
                  <span
                    style={{
                      fontFamily: MONO,
                      fontWeight: 500,
                      fontSize: 32,
                      textAlign: "right",
                      color: toneColor(theme, node.tone, theme.muted),
                    }}
                  >
                    {node.sub}
                  </span>
                ) : null}
              </div>
            </Reveal>
          </React.Fragment>
        );
      })}
    </div>
  );
};

const TOKEN = /(#.*$|\/\/.*$)|("[^"]*"|'[^']*')|\b(def|return|if|else|elif|for|in|not|and|or|raise|async|await|import|from|class|assert|True|False|None|const|let|function)\b|(\b\d[\d_.]*\b)/g;

const highlight = (line: string, theme: Theme) => {
  const out: React.ReactNode[] = [];
  let last = 0;
  for (const m of line.matchAll(TOKEN)) {
    out.push(line.slice(last, m.index));
    const color = m[1] ? theme.muted : m[2] ? theme.good : theme.accent;
    out.push(
      <span key={m.index} style={{ color }}>
        {m[0]}
      </span>,
    );
    last = m.index + m[0].length;
  }
  out.push(line.slice(last));
  return out;
};

export const Code: React.FC<P<"code">> = ({ visual }) => {
  const theme = useTheme();
  const longest = Math.max(...visual.lines.map((l) => l.text.length), 1);
  // 860px of code width; a JetBrains Mono glyph is 0.6em wide.
  const size = Math.min(52, Math.floor(860 / (longest * 0.6)));
  if (size < 26) throw new Error(`Code line too long to read on a phone (${longest} chars, max 55): shorten it`);
  return (
    <div>
      <Title>{visual.title}</Title>
      <div style={{ background: theme.panel, borderRadius: 20, padding: "36px 0" }}>
        {visual.lines.map((line, i) => (
          <Reveal key={i} at={line.at ?? 0.1 + i * 0.22}>
            <div
              style={{
                fontFamily: MONO,
                fontWeight: 500,
                fontSize: size,
                lineHeight: 1.65,
                whiteSpace: "pre",
                padding: "0 38px",
                fontVariantLigatures: "none",
                color: toneColor(theme, line.tone, theme.text),
              }}
            >
              {line.tone && line.tone !== "plain" ? line.text : highlight(line.text, theme)}{" "}
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  );
};

export const Chat: React.FC<P<"chat">> = ({ visual }) => {
  const theme = useTheme();
  return (
    <div style={{ fontFamily: SANS }}>
      {visual.title ? <Title>{visual.title}</Title> : null}
      {visual.messages.map((m, i) => {
        const user = m.from === "user";
        return (
          <Reveal
            key={i}
            at={revealAt(m, i)}
            style={{ display: "flex", flexDirection: "column", alignItems: user ? "flex-end" : "flex-start", marginBottom: 32 }}
          >
            <div
              style={{
                maxWidth: "86%",
                background: user ? theme.accent : theme.panel,
                color: user ? theme.onAccent : theme.text,
                border: user ? "none" : `3px solid ${toneColor(theme, m.tone, theme.line)}`,
                borderRadius: 28,
                padding: "28px 36px",
                fontWeight: 600,
                fontSize: 44,
                lineHeight: 1.28,
              }}
            >
              {m.text}
            </div>
            {m.sub ? (
              <div style={{ fontWeight: 600, fontSize: 34, color: toneColor(theme, m.tone, theme.muted), marginTop: 14 }}>
                {m.sub}
              </div>
            ) : null}
          </Reveal>
        );
      })}
    </div>
  );
};

const Bar: React.FC<{ bar: Item & { value: number }; max: number; unit: string; at: number }> = ({ bar, max, unit, at }) => {
  const theme = useTheme();
  const p = useReveal(at, 0.8);
  return (
    <div style={{ marginBottom: 40 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: 42, color: theme.text }}>
        <span>{bar.text}</span>
        <span style={{ fontVariantNumeric: "tabular-nums", opacity: p }}>
          {bar.value}
          {unit}
        </span>
      </div>
      <div style={{ height: 52, background: theme.panel, borderRadius: 8, marginTop: 14 }}>
        <div
          style={{
            height: "100%",
            width: `${(bar.value / max) * 100 * p}%`,
            background: toneColor(theme, bar.tone, theme.accent),
            borderRadius: 8,
          }}
        />
      </div>
    </div>
  );
};

export const Bars: React.FC<P<"bars">> = ({ visual }) => {
  const theme = useTheme();
  const max = Math.max(...visual.bars.map((b) => b.value));
  return (
    <div style={{ fontFamily: SANS }}>
      <Title>{visual.title}</Title>
      {visual.bars.map((bar, i) => (
        <Bar key={i} bar={bar} max={max} unit={visual.unit ?? ""} at={revealAt(bar, i)} />
      ))}
      <div style={{ fontWeight: 500, fontSize: 30, color: theme.muted }}>Source: {visual.source}</div>
    </div>
  );
};

/** A before and after bar. The after bar shrinks by exactly `percent`, so the picture matches the claim. */
export const Drop: React.FC<P<"drop">> = ({ visual }) => {
  const theme = useTheme();
  const at = revealAt(visual.after, 4);
  const grow = useReveal(0.2, 0.6);
  const p = useReveal(at, 1.1);
  const bar = (label: string, width: number, color: string, opacity = 1) => (
    <div style={{ marginBottom: 36, opacity }}>
      <div style={{ fontWeight: 600, fontSize: 44, color: theme.muted, marginBottom: 14 }}>{label}</div>
      <div style={{ height: 92, width: `${width}%`, background: color, borderRadius: 10 }} />
    </div>
  );
  return (
    <div style={{ fontFamily: SANS }}>
      <Title>{visual.title}</Title>
      {bar(visual.before, 100 * grow, theme.line)}
      {bar(visual.after.text, (100 - visual.percent * p) * grow, theme.accent, 0.3 + 0.7 * p)}
      <div style={{ opacity: p, marginTop: 44 }}>
        <span style={{ display: "block", fontWeight: 800, fontSize: 140, lineHeight: 1, letterSpacing: "-0.04em", color: theme.accent }}>
          ~{visual.percent}% lower
        </span>
        <span style={{ display: "block", fontWeight: 600, fontSize: 50, color: theme.text, marginTop: 20 }}>{visual.after.sub}</span>
      </div>
    </div>
  );
};
