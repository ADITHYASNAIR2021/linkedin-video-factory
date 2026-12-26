---
name: linkedin-factory
description: Turn one topic, insight or rough script into a finished 4:5 LinkedIn video (cloned voiceover, animated scenes, burned-in captions, QA report) plus a ready-to-post caption. Use for /linkedin-factory or when asked to make a LinkedIn video. Produces files only and never posts.
argument-hint: <topic or rough script>
---

# LinkedIn Video Factory

Input: `$ARGUMENTS`. If empty, ask for a topic and stop.

Work in the root of this repository. Read `brand.md` first: it is the only source of facts about the user. Read each step's file in `skills/` before doing that step.

Choose a short slug such as `llm-demo-vs-production`. Working files go in `work/<slug>/`, finished files in `output/<slug>/`. If the slug already exists, ask whether to continue it or pick a new one.

## Steps
1. `01-researcher.md` -> `research.md`
2. `02-angle-writer.md` -> `angles.md`
3. `03-hook-writer.md` -> `hooks.md`
4. `04-scriptwriter.md` -> `script.md`. If the input is a rough script, keep its ideas and wording where they work.
5. `05-fact-checker.md` -> `fact-check.md`, corrected `script.md`

**STOP 1: script approval.** Show the full script, word count, the suggested theme and one alternative, the confirm list, and any cost. Wait for a clear yes. Changes mean showing it again.

6. `06-storyboard.md` -> `storyboard.json`
7. `07-asset-builder.md`
8. `08-voice-director.md` -> scene audio
9. `09-captioner.md` -> `timeline.json`
10. `10-motion-designer.md` -> draft, look at frames, fix
11. `11-sound-designer.md`
12. `13-packager.md` -> final render, cover, `post.txt`
13. `12-qa-reviewer.md` -> `qa-report.md`. On failure: fix, render once more, check again.

**STOP 2: final approval.** Show the MP4 path, QA result, `post.txt` in full, time taken and cost. Ask the user to listen once with sound on.

## Always
- Never post, schedule or message anyone. Files only.
- Never invent metrics, clients, stories or results about the user.
- Say so before any step that spends API credits, and wait for an OK. The default pipeline costs nothing.
- If a step fails, say what failed and the fallback. Never skip it silently.
- Do not claim success unless the MP4 is in `output/<slug>/` and the QA report says PASS.
- Never close the user's programs to free memory. The scripts stop when memory is short: report it and wait.
- Keys belong in `.env` only and are never printed.
