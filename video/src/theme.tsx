import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import React, { createContext, useContext, useLayoutEffect, useRef, useState } from "react";
import { Easing, interpolate, useCurrentFrame, useDelayRender, useVideoConfig } from "remotion";
import themes from "./themes.json";
import type { Item, Theme, ThemeName, Tone } from "./types";

export const SANS = "'Inter Variable', sans-serif";
export const MONO = "'JetBrains Mono Variable', monospace";

/** Fixed zones: visuals, captions and the lower-third can never overlap. */
export const ZONES = {
  side: 72,
  visual: { top: 88, height: 860 },
  caption: { top: 980, height: 190 },
  lowerThird: { top: 1214, height: 80 },
};

const ThemeContext = createContext<Theme>(themes["navy-cyan"]);
export const useTheme = () => useContext(ThemeContext);

export const ThemeProvider: React.FC<{ name: ThemeName; children: React.ReactNode }> = ({ name, children }) => {
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("Loading fonts"));
  useLayoutEffect(() => {
    Promise.all([
      document.fonts.load("800 80px 'Inter Variable'"),
      document.fonts.load("500 40px 'JetBrains Mono Variable'"),
    ])
      .then(() => {
        setReady(true);
        continueRender(handle);
      })
      .catch(cancelRender);
  }, [handle, continueRender, cancelRender]);
  const theme = themes[name];
  if (!theme) throw new Error(`Unknown theme "${name}". Options: ${Object.keys(themes).join(", ")}`);
  return <ThemeContext.Provider value={theme}>{ready ? children : null}</ThemeContext.Provider>;
};

export const toneColor = (theme: Theme, tone: Tone | undefined, fallback: string) =>
  tone === "good" ? theme.good : tone === "bad" ? theme.bad : tone === "accent" ? theme.accent : fallback;

export const EASE = Easing.bezier(0.16, 1, 0.3, 1);

/** 0 to 1 progress starting `at` seconds into the scene. */
export const useReveal = (at: number, seconds = 0.45) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return interpolate(frame, [at * fps, (at + seconds) * fps], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
};

export const revealAt = (item: Item, index: number) => item.at ?? 0.15 + index * 0.5;

export const Reveal: React.FC<{ at: number; children: React.ReactNode; style?: React.CSSProperties }> = ({
  at,
  children,
  style,
}) => {
  const p = useReveal(at);
  return <div style={{ ...style, opacity: p, translate: `0px ${(1 - p) * 26}px` }}>{children}</div>;
};

/** Scales content down when it is taller than the visual zone, so nothing is ever cut off. */
export const Fit: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el) setScale(Math.min(1, ZONES.visual.height / el.offsetHeight, (1080 - 2 * ZONES.side) / el.scrollWidth));
  }, [children]);
  return (
    <div
      style={{
        position: "absolute",
        left: ZONES.side,
        right: ZONES.side,
        top: ZONES.visual.top,
        height: ZONES.visual.height,
        display: "flex",
        alignItems: "center",
      }}
    >
      <div ref={ref} style={{ width: "100%", scale: String(scale) }}>
        {children}
      </div>
    </div>
  );
};
