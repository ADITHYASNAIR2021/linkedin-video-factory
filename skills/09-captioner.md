# captioner

**Purpose:** Time the captions to the voice.
**Inputs:** `storyboard.json`, scene audio.
**Outputs:** `work/<slug>/voice.wav` and `timeline.json`.

## Command
```powershell
.venv\Scripts\python.exe scripts\timeline.py <slug>
```

## Rules
- faster-whisper supplies the word times. The script supplies the spelling.
- At most 4 words at a time, breaking at punctuation.
- Captions have their own band under the visuals, so they never cover them. Do not move them.

## Checklist
- [ ] Captions equal the script word for word (QA checks this)
- [ ] No caption is on screen for under 0.3 s
