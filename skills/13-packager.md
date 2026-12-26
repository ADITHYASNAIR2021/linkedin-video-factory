# packager

**Purpose:** Put everything I need to post in one folder.
**Inputs:** approved script, final render.
**Outputs:** `output/<slug>/`: `<slug>.mp4` (1080x1350, H.264 + AAC), `cover.png`, `post.txt`, `qa-report.md`.

## Command
```powershell
.venv\Scripts\python.exe scripts\render.py <slug>
```

## post.txt format
```
CAPTION
<hook line>

<3-5 short paragraphs>

<closing question?>

#aiengineering #llm #freelance

FIRST COMMENT
<one useful addition: a source link or an extra detail>

BEST TIME
<weekday morning in your audience's time zone, with a one-line reason>
```

## Rules
- Write `post.txt` before running QA, which checks it.
- 1-3 hashtags. The caption ends with the question, then the hashtags.
- The caption adds something the video does not say. Same fact rules as the script.
- Present the posting time as a starting point to test, not as a proven best.
- Files only. Never post, schedule, message or open LinkedIn.

## Checklist
- [ ] All four files exist
- [ ] `cover.png` shows the hook
