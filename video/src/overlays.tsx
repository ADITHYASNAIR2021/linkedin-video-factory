import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { SANS, ZONES, useTheme } from "./theme";
import type { Caption } from "./types";

export const Captions: React.FC<{ captions: Caption[] }> = ({ captions }) => {
  const theme = useTheme();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const now = frame / fps;
  const current = captions.find((c) => now >= c.start && now < c.end);
  if (!current) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: ZONES.side,
        right: ZONES.side,
        top: ZONES.caption.top,
        height: ZONES.caption.height,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          background: theme.text,
          color: theme.bg,
          borderRadius: 18,
          padding: "18px 36px 22px",
          fontFamily: SANS,
          fontWeight: 800,
          fontSize: 62,
          lineHeight: 1.16,
          letterSpacing: "-0.015em",
          textAlign: "center",
          textWrap: "balance",
        }}
      >
        {current.words.map((w, i) => (
          <span key={i} style={{ opacity: now >= w.start - 0.04 ? 1 : 0.5 }}>
            {i > 0 ? " " : ""}
            {w.t}
          </span>
        ))}
      </div>
    </div>
  );
};

export const LowerThird: React.FC<{ name: string; role: string }> = ({ name, role }) => {
  const theme = useTheme();
  return (
    <div
      style={{
        position: "absolute",
        left: ZONES.side,
        right: ZONES.side,
        top: ZONES.lowerThird.top,
        height: ZONES.lowerThird.height,
        borderTop: `2px solid ${theme.line}`,
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "space-between",
        fontFamily: SANS,
        fontSize: 36,
      }}
    >
      <span style={{ fontWeight: 700, color: theme.text }}>{name}</span>
      <span style={{ fontWeight: 500, color: theme.muted }}>{role}</span>
    </div>
  );
};
