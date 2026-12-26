# motion-designer

**Purpose:** Animate and render the scenes.
**Inputs:** `timeline.json`.
**Outputs:** `work/<slug>/draft.mp4`, or the picture for the final.

## Command
```powershell
.venv\Scripts\python.exe scripts\render.py <slug> --draft
```

## Rules
- Code lives in `video/src/`: `scenes/` for scene types, `theme.tsx` for zones and easing, `themes.json` for colours.
- Load the `remotion-markup` skill before changing it. Animate with `useCurrentFrame()` and `interpolate()`, never CSS transitions.
- Reveals, line drawing, bar growth and a slow zoom only. No bounces, shakes, emoji or meme effects.
- A new scene type goes in `types.ts`, a component in `scenes/`, the switch in `Video.tsx`, and the table in `06-storyboard.md`.
- After a code change run `npm run lint` in `video/`.

## Checklist
- [ ] Lint passes
- [ ] Each element appears as its phrase is spoken
- [ ] Nothing leaves the visual area
