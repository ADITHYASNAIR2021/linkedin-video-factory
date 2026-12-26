# qa-reviewer

**Purpose:** Decide pass or fail on the finished file.
**Inputs:** final MP4, `timeline.json`, `post.txt`.
**Outputs:** `output/<slug>/qa-report.md`, frames in `work/<slug>/frames/`.

## Commands
```powershell
.venv\Scripts\python.exe scripts\qa.py <slug>
.venv\Scripts\python.exe scripts\qa.py <slug> --visual pass --notes "what was checked"
```

## Rules
- The first command checks format, length, loudness, silence, captions, voice against script, contrast, banned phrases, numbers and `post.txt`.
- Then open `frames/sheet.png` and the single frames, and look for: spelling, cut-off or tiny text, overlap, blank frames, and whether the story works muted.
- Record what you actually saw with the second command. Never pass a video without looking at the frames.
- On a failure: fix the cause, render once more, check again. If it still fails, stop and show me.
- You cannot hear the audio. Say so, and ask me to listen for tone and pronunciation.

## Checklist
- [ ] All automatic checks pass
- [ ] The frames at 1 s and 2 s show the whole hook without sound
- [ ] The report says PASS and the MP4 exists in `output/<slug>/`
