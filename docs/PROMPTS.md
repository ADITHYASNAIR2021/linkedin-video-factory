# The prompts

This project started as one long brief to Claude Code. It is below with my own profile replaced by placeholders. Fill in the brackets and change the rules to suit you.

You do not need it to use this repository. It is here to show how the system was specified, or for building your own version from nothing.

## The brief

```text
You are building me a "LinkedIn Video Factory" on this computer: a local system where I give one topic, insight, or rough script, and it produces a finished LinkedIn video MP4 with script, voiceover, animated scenes, burned-in captions, and a QA report, plus a ready-to-post caption. I approve everything before posting. Nothing gets published automatically, ever.

WHO I AM (use this for every script, never invent claims beyond it)
- [Name, role]
- [Experience, with only the numbers you can prove]
- [Other facts worth using]
- Audience: [who should care]
- Voice: [how you write, what works for you, what you never say]

PHASE 1 - INTERVIEW ME FIRST (do not install anything yet)
Ask me one at a time:
1. Format: 4:5 portrait (1080x1350) or 1:1 square?
2. Voice: my cloned voice, stock AI voice, or text + music only? (Captions burned in either way.)
3. Visual style: colours, fonts. State a default if I don't care.
4. Length: 30s / 45s / 60s?
5. API keys ready for voice or image generation? If not, free/local alternatives with trade-offs stated.
Summarise my answers and wait for my "go".

PHASE 2 - SETUP (explain each step in one line, ask before installing)
Check/install: Node.js 22+, FFmpeg + ffprobe, Python 3, faster-whisper (word timestamps), a Remotion project, Remotion agent skills.
Keys in .env only, never printed back.
Structure:
  raw/ assets/ work/ output/ skills/
  brand.md  (my profile facts above, colours, fonts, tone rules, banned phrases)

PHASE 3 - AGENTS AS SKILLS (one file each in skills/: purpose, inputs, outputs, rules, checklist)
1. researcher: verify technical claims, sources in work/research.md
2. angle-writer: 5 angles from my real experience (lesson, mistake, checklist, myth-vs-reality, build-in-public), pick the strongest
3. hook-writer: first-2-seconds hook, spoken + on-screen text, must work muted
4. scriptwriter: timed script, short lines, one idea per scene, end with one specific question
5. fact-checker: every claim checked against research + my profile facts; cut anything unsupported
6. storyboard: scene list with duration, visual, on-screen text, transition
7. asset-builder: diagrams, code snippets, charts as clean graphics; no stock-photo clichés
8. voice-director: voiceover, correct pronunciation of technical terms
9. captioner: word timestamps, burned-in captions, max 3-4 words, high contrast, never covering key visuals
10. motion-designer: animated diagrams, text reveals, subtle zooms; professional, no meme effects
11. sound-designer: optional low music bed ducked under voice, -14 LUFS
12. qa-reviewer: frame extracts, check muted readability, spelling, caption timing, audio; pass/fail report
13. packager: export MP4, cover frame, and post.txt with caption, first-comment suggestion and best posting time
Orchestrator: research > angle > hook > script > fact-check > storyboard > assets > voice > captions > motion > sound > QA > package. STOP for my approval after script, and again with final MP4 + QA + post.txt. One command: /linkedin-factory <topic or rough script>

PHASE 4 - PROVE IT
One test video on a topic I give you. Show MP4 path, QA report, post.txt, time + estimated cost. Fix QA failures, re-render once. No success claim without the file in output/.

RULES
- Never post or message anyone. Files only.
- Never invent metrics, clients, or results about me.
- Tell me before any step that spends API credits.
- If something fails, say what and the fallback; don't silently skip.
- Finish with README.md: how to run, change style/voice, file locations, limits.
```

## What came after

The brief gave a working video, not a good one. Short feedback on real output did the rest:

1. **"Test one and see if it works."** Seeing a draft early showed problems no plan would have.
2. **"Change the look."** Claude offered three directions as sketches, and I picked "marked exam paper" because it matched the script.
3. **"The audio is the only issue."** That led to shorter pauses and a steadier pace.

## Why the brief is shaped this way

- **The interview comes first,** so choices like format and voice are settled before anything is installed.
- **Facts have one home.** A script that may only use `brand.md` and its own research notes has nowhere to invent a result.
- **Two hard stops.** The script is cheap to change and the video is not, so approval comes before the slow part.
- **"No success claim without the file."** Success has to be something you can open.
