"""Speak each storyboard scene. Usage: voice.py <slug> [--engine clone|placeholder] [--takes 1] [--reference FILE]"""
from __future__ import annotations

import argparse
import hashlib
import subprocess
import time
from pathlib import Path

from common import RAW, WORK, fail, load_audio, own_recording, read_json, run, transcribe, voice_id_of, word_error_rate, work_dir, write_json


def find_reference(given: Path | None) -> Path:
    if given:
        return given if given.exists() else fail(f"Missing {given}")
    if recording := own_recording():
        return recording
    fail(f"No recording of your voice. Save 20-30 s of clean speech as {RAW / 'voice-reference.wav'} (or .m4a, .mp3, .flac)")
    raise AssertionError


def prepare_reference(source: Path, voice_id: str) -> tuple[Path, str]:
    """Cut the recording at a pause within 20 s and write down what it says. The voice model needs both to match.

    Correct work/_voice/<id>/transcript.txt by hand if a word is wrong: the file is kept.
    """
    folder = WORK / "_voice" / voice_id
    clip, transcript = folder / "clip.wav", folder / "transcript.txt"
    if not (clip.exists() and transcript.exists()):
        audio = load_audio(source)
        words = transcribe(audio)
        if not words or words[-1]["end"] - words[0]["start"] < 5:
            fail(f"{source.name} has under 5 s of speech. Record 20-30 s")
        ends = [(w, words[i + 1]["start"] - w["end"] if i + 1 < len(words) else 1.0, i)
                for i, w in enumerate(words) if 5 <= w["end"] - words[0]["start"] <= 20]
        # The latest sentence end, otherwise the longest pause.
        stops = [e for e in ends if e[0]["t"][-1] in ".?!" and e[1] >= 0.15]
        last, gap, index = stops[-1] if stops else max(ends, key=lambda e: e[1])
        folder.mkdir(parents=True, exist_ok=True)
        start = max(0.0, words[0]["start"] - 0.1)
        run(["ffmpeg", "-y", "-v", "error", "-ss", f"{start:.3f}", "-i", source, "-t",
             f"{last['end'] + min(0.2, gap / 2) - start:.3f}", "-ac", "1", "-ar", "44100", clip])
        transcript.write_text(" ".join(w["t"] for w in words[:index + 1]), encoding="utf-8")
    text = transcript.read_text(encoding="utf-8").strip()
    print(f"Voice clip says: {text}\n(wrong word? correct {transcript})", flush=True)
    return clip, text


def placeholder(text: str, target: Path) -> None:
    """Windows' built-in voice: free and instant, for checking a cut before the real voice exists."""
    script = (
        "Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer;"
        "$s.SetOutputToWaveFile($env:TTS_OUT); $s.Speak([Console]::In.ReadToEnd()); $s.Dispose()"
    )
    import os

    subprocess.run(["powershell", "-NoProfile", "-Command", script], input=text.encode(), check=True,
                   env={**os.environ, "TTS_OUT": str(target)})


def clean(source: Path, target: Path) -> None:
    """Trim silent edges, cut rumble, and store as 48 kHz mono."""
    edge = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05"
    run(["ffmpeg", "-y", "-v", "error", "-i", source, "-af",
         f"highpass=f=70,{edge},areverse,{edge},areverse", "-ac", "1", "-ar", "48000", target])


def judge(path: Path, said: str) -> dict:
    audio = load_audio(path)
    heard = transcribe(audio)
    seconds = len(audio) / 16000
    text = " ".join(w["t"] for w in heard)
    return {"wer": round(word_error_rate(said, text), 3), "heard": text, "seconds": round(seconds, 2),
            "words_per_second": round(len(said.split()) / max(seconds, 0.1), 2)}


def cost(take: dict) -> float:
    """Lower is better: wrong words first, then unnatural pace."""
    return take["wer"] * 10 + max(0.0, abs(take["words_per_second"] - 2.6) - 0.6)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("slug")
    parser.add_argument("--engine", choices=("clone", "placeholder"), default="clone")
    parser.add_argument("--takes", type=int, default=1)
    parser.add_argument("--reference", type=Path)
    parser.add_argument("--redo", nargs="*", default=[], help="scene ids to speak again with new seeds")
    args = parser.parse_args()

    work = work_dir(args.slug)
    scenes = read_json(work / "storyboard.json")["scenes"]
    folder = work / "voice"
    takes_dir = folder / "takes"
    takes_dir.mkdir(parents=True, exist_ok=True)
    manifest_path = folder / "voice.json"
    old = read_json(manifest_path)["scenes"] if manifest_path.exists() else {}

    reference = find_reference(args.reference) if args.engine == "clone" else None
    voice_id = voice_id_of(reference) if reference else "placeholder"
    results: dict[str, dict] = {}
    todo = []
    for scene in scenes:
        spoken = scene.get("speak") or scene["say"]
        key = hashlib.sha256(f"{voice_id}|{spoken}".encode()).hexdigest()[:12]
        kept = old.get(scene["id"])
        if kept and kept["key"] == key and scene["id"] not in args.redo and (folder / f"{scene['id']}.wav").exists():
            results[scene["id"]] = kept
        else:
            todo.append((scene, spoken, key, (kept or {}).get("last_seed", 0)))
    print(f"{len(todo)} scene(s) to speak, {len(results)} unchanged")

    def finish(scene: dict, key: str, options: list[tuple[int, Path]]) -> None:
        takes = []
        for seed, raw in options:
            cleaned = takes_dir / f"{scene['id']}-{seed}.wav"
            clean(raw, cleaned)
            takes.append({"seed": seed, "file": cleaned.name, **judge(cleaned, scene["say"])})
        best = min(takes, key=cost)
        (folder / f"{scene['id']}.wav").write_bytes((takes_dir / best["file"]).read_bytes())
        results[scene["id"]] = {"key": key, "last_seed": max(s for s, _ in options), **best, "takes": takes}
        print(f"{scene['id']}: {best['seconds']} s, word error {best['wer']:.0%}, heard: {best['heard']}")

    def save() -> None:
        write_json(manifest_path, {"engine": args.engine, "voice": voice_id, "scenes": results})

    started = time.time()
    if todo and args.engine == "placeholder":
        for scene, spoken, key, _ in todo:
            raw = takes_dir / f"{scene['id']}-raw.wav"
            placeholder(spoken, raw)
            finish(scene, key, [(0, raw)])
    elif todo:
        import shutil

        from comfy import HOME, Comfy, saved_file, voice_graph

        clip, transcript = prepare_reference(reference, voice_id)
        (HOME / "input").mkdir(parents=True, exist_ok=True)
        shutil.copyfile(clip, HOME / "input" / f"{voice_id}.wav")
        lines = [(f"{args.slug}/{scene['id']}-{seed}", spoken, seed)
                 for scene, spoken, _, last in todo for seed in range(last + 1, last + 1 + args.takes)]
        print(f"Speaking {len(lines)} takes. Loading the model takes a minute or two", flush=True)
        # Everything is judged after the voice model has closed, so Whisper never competes with it for memory.
        with Comfy() as comfy:
            outputs = comfy.run(voice_graph(lines, f"{voice_id}.wav", transcript))
        print(f"Spoken in {time.time() - started:.0f} s", flush=True)
        for scene, spoken, key, last in todo:
            finish(scene, key, [(seed, saved_file(outputs[f"save {args.slug}/{scene['id']}-{seed}"]))
                                for seed in range(last + 1, last + 1 + args.takes)])
    save()
    bad = [i for i, r in results.items() if r["wer"] > 0.08]
    print(f"Done in {time.time() - started:.0f} s. " + (f"Check these scenes, words differ: {', '.join(bad)}" if bad else "All scenes match the script"))


if __name__ == "__main__":
    main()
