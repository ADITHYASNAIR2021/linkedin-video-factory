# voice-director

**Purpose:** Produce the voiceover in my cloned voice.
**Inputs:** `storyboard.json`, `raw/voice-reference.wav` (or .m4a, .mp3, .flac).
**Outputs:** `work/<slug>/voice/<scene>.wav` and `voice.json`.

## Commands (from the repository root)
```powershell
.venv\Scripts\python.exe scripts\voice.py <slug>
.venv\Scripts\python.exe scripts\voice.py <slug> --redo s3 s5
.venv\Scripts\python.exe scripts\voice.py <slug> --engine placeholder
```
Run the first one in the background. A 7-line script takes about 13 minutes. Add `--takes 2` to choose between two takes per line, for twice the time: the one closest to the script and a natural pace wins. Unchanged scenes are reused.

## Rules
- Clone only my voice, from my own recording. A final render refuses any other voice.
- The script prints what it heard in the recording. Show it to me: a wrong word there hurts the clone. Corrections go in the `transcript.txt` it names.
- The script refuses to start under 18 GB of free RAM and stops itself if memory runs out. Never close my programs to make room: tell me what is using it and wait.
- Fix pronunciation with `speak`, never by changing `say`. Try: LLM "L L M", RAG "rag", FastAPI "Fast A P I", DICOM "dye-com", evals "ee-vals".
- Drama 3 also takes directions in `speak`, such as `[pause]` or `[calm, conversational]`. Use sparingly.
- The placeholder voice is for draft timing only. A final render refuses it.
- If cloning fails, say why and offer the fallbacks: another take, a new recording, Chatterbox (local, needs installing) or ElevenLabs (paid, needs my OK).

## Checklist
- [ ] Every scene matches the script (word error 8% or less)
- [ ] I have been asked to listen to technical terms and names, since Whisper can miss a wrong accent
