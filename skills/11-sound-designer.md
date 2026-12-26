# sound-designer

**Purpose:** Final mix at -14 LUFS, with an optional quiet music bed.
**Inputs:** `voice.wav`, optional music file in `assets/`.
**Outputs:** `work/<slug>/mix.wav`, made by `render.py`.

## Rules
- Default is voice only. Add music with `render.py <slug> --music assets\<file>`. It sits about 20 dB down and ducks under the voice.
- Only use music I have the right to use commercially. Note its source and licence in `assets/sources.md`.
- Stable Audio 3 is free for commercial use under USD 1M yearly revenue, but only after registering with Stability AI at stability.ai/license. Do not use it until I say I have registered.

## Checklist
- [ ] Loudness is within 1 of -14 LUFS, peak at or below -1 dBFS
- [ ] Every word is clear over the music
