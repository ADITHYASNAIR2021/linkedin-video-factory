# LinkedIn Video Factory

Give Claude Code one topic or rough script. It writes the script, speaks it in your cloned voice, animates the scenes, burns in captions, checks the result and hands you a 4:5 MP4 with a ready-to-post caption. Everything runs on your own computer, and nothing is ever posted for you.

![Frames from the example video](examples/exam-paper/frames.jpg)

**[Watch the example video](examples/exam-paper/demo.mp4)** (50 seconds). Its voice is a synthetic sample, not mine. [The prompts behind it are here](docs/PROMPTS.md).

## What it does

```
topic -> research -> angle -> hook -> script -> fact check
      -> STOP: you approve the script
      -> storyboard -> voice -> captions -> animation -> sound -> QA
      -> STOP: you approve the video
```

- **13 step files** in [`skills/`](skills). Each is one page: purpose, inputs, outputs, rules and a checklist. Change how it writes or designs by editing them.
- **Scripts do the parts that must not vary:** timing, rendering, loudness and checks.
- **Facts about you come only from `brand.md`.** QA fails any number in the script, on screen or in the caption that is not there or in the video's research notes.
- **It refuses to export a final video in a voice that is not cloned from your own recording.**

## What you need

- Windows 10 or 11. The voice and memory checks use Windows features, so macOS and Linux need changes.
- [Claude Code](https://claude.com/claude-code), Node.js 22 or newer, Python 3.11 or newer, and FFmpeg on your PATH.
- For your cloned voice only: an NVIDIA GPU, 32 GB of RAM and about 25 GB of disk. I used an 8 GB laptop GPU.

You can try everything except the cloned voice without the GPU.

## Set up

```powershell
git clone https://github.com/ADITHYASNAIR2021/linkedin-video-factory
cd linkedin-video-factory
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
cd video
npm ci
cd ..
npx skills add remotion-dev/skills
```

The last line adds Remotion's own guidance for Claude Code. It is only used when Claude changes the animations.

Then fill in two files:

- **`config.json`:** your name and role, shown on every frame.
- **`brand.md`:** the facts, tone and banned phrases every script must follow.

## Try it in a few minutes, without a voice model

This makes the example with the voice built into Windows:

```powershell
Copy-Item examples\exam-paper work\exam-paper -Recurse
.venv\Scripts\python.exe scripts\voice.py exam-paper --engine placeholder
.venv\Scripts\python.exe scripts\timeline.py exam-paper
.venv\Scripts\python.exe scripts\render.py exam-paper --draft
.venv\Scripts\python.exe scripts\qa.py exam-paper --draft
```

The video is `work\exam-paper\draft.mp4`. QA reports one failure, on purpose: the voice is not yours. The first run also downloads the Whisper speech model and a browser for rendering.

## Add your voice

1. Install [ComfyUI](https://github.com/comfyanonymous/ComfyUI) with its Python environment in a folder named `venv`, and the [ComfyUI-Drama3](https://github.com/PedroMarinhoDev/ComfyUI-Drama3) node.
2. From the ComfyUI folder, download the model (24.6 GB) and its codec:

   ```powershell
   hf download PedroMarinhoDev/Drama-3-ComfyUI drama3_w4a8experts_bf16.safetensors --local-dir models/diffusion_models
   hf download PedroMarinhoDev/Drama-3-ComfyUI drama3_codec.safetensors --local-dir models/vae
   ```

3. Put the ComfyUI path in `config.json` as `comfyui_dir`, with forward slashes.
4. Record 20-30 seconds of yourself in a quiet room and save it as `raw\voice-reference.wav` (.m4a, .mp3 and .flac also work). The clone copies your pace and mood, so talk the way you want the video to sound.

Clone only your own voice, or one you have clear permission to use. Git ignores `raw/`, `work/` and `output/`, so your recording is never committed.

## Make a video

Open Claude Code in this folder and type:

```
/linkedin-factory Your LLM demo works. Production is a different exam.
```

You approve the script, then the finished video. Files land in `output\<slug>\`: the MP4, a cover image, `post.txt` and the QA report.

## Change things

| Want | Do |
|---|---|
| Another look | Set `"theme"` in `storyboard.json`. Colours are in `video/src/themes.json`, scene types in [`skills/06-storyboard.md`](skills/06-storyboard.md) |
| One line spoken again | `scripts\voice.py <slug> --redo s3`, then timeline, render and QA |
| A word pronounced differently | Add `"speak"` to that scene. Captions keep the `"say"` spelling |
| Background music | `scripts\render.py <slug> --music assets\file.mp3` |

## What broke while I built this

- **The voice model ran out of memory on the second line.** It was being loaded again for every line. One job for the whole script loads it once: 7 lines took about 13 minutes on a laptop with 32 GB of RAM.
- **The first look was clean, dark and forgettable.** The video says production is a different exam, so I turned it into an exam paper marked in red pen.
- **One check asked the wrong question.** It tested "is this a cloned voice?", so it passed a sample voice that was not mine. It now tests "is it cloned from your recording?"

That last one is the lesson for any LLM system: a check that passes tells you only what it tests.

## Limits

- The voice step needs 18 GB of free RAM and uses nearly all of it, so the computer is slow while it runs. It stops with a message if there is less.
- QA cannot hear tone or accent. Listen once before you post.
- Captions and speech recognition are set up for English.
- The exam paper look uses Cambria and Ink Free, which come with Windows.
- The example was run step by step. The one-line command follows the same steps, but has had less testing.

## Licences

The code here is [MIT](LICENSE). The tools it uses have their own terms, so check them for your case:

- **Voice: Built with Fish Audio.** Drama 3 is under the Fish Audio Community License: free for research and non-commercial use, and for commercial use below USD 500k in yearly revenue.
- **Remotion:** free for individuals and small teams. Larger companies need a [company licence](https://www.remotion.dev/license).
- **Inter and JetBrains Mono:** SIL Open Font License, installed through npm.

Built by [Adithya S Nair](https://github.com/ADITHYASNAIR2021) with Claude Code.
