"""Join the scene audio and time everything to it. Usage: timeline.py <slug>"""
from __future__ import annotations

import sys
from typing import Any

import numpy as np

from common import FPS, Word, align, config, fail, load_audio, normal, read_json, run, transcribe, work_dir, write_json

RATE = 48000
LEAD, GAP, TAIL = 0.15, 0.35, 1.4  # seconds before the first word, between scenes, after the last word
MAX_WORDS, MAX_CHARS = 4, 24
MAX_PAUSE = 0.38  # seconds; longer pauses inside a scene are shortened to this
PACE, MAX_SPEEDUP = 2.6, 1.12  # words a second to aim for, and the most a slow voice is sped up


def shorten_pauses(audio: np.ndarray) -> np.ndarray:
    """Cut the middle out of long pauses, with a short crossfade so no cut can be heard."""
    step = RATE // 100
    frames = audio[: len(audio) // step * step].reshape(-1, step)
    quiet = np.sqrt((frames**2).mean(1)) < 10 ** (-42 / 20)
    keep, fade = int(MAX_PAUSE * RATE / 2), int(0.01 * RATE)
    parts, begin, i = [], 0, 0
    while i < len(quiet):
        j = i
        while j < len(quiet) and quiet[j]:
            j += 1
        if i > 0 and j < len(quiet) and (j - i) * step > 2 * keep + step:
            parts.append(audio[begin : i * step + keep])
            begin = j * step - keep
        i = max(j, i + 1)
    parts.append(audio[begin:])
    out = parts[0].copy()
    ramp = np.linspace(0, 1, fade, dtype=np.float32)
    for part in parts[1:]:
        out[-fade:] = out[-fade:] * (1 - ramp) + part[:fade] * ramp
        out = np.concatenate([out, part[fade:]])
    return out


def change_tempo(audio: np.ndarray, speed: float) -> np.ndarray:
    """Faster speech at the same pitch."""
    raw = ["-f", "f32le", "-ar", str(RATE), "-ac", "1"]
    done = run(["ffmpeg", "-v", "error", *raw, "-i", "-", "-af", f"atempo={speed:.3f}", *raw, "-"], input=audio.tobytes())
    return np.frombuffer(done.stdout, np.float32)


def resample(audio: np.ndarray) -> np.ndarray:
    """48 kHz to the 16 kHz that Whisper expects."""
    raw = ["-f", "f32le", "-ac", "1"]
    done = run(["ffmpeg", "-v", "error", *raw, "-ar", str(RATE), "-i", "-", *raw, "-ar", "16000", "-"], input=audio.tobytes())
    return np.frombuffer(done.stdout, np.float32)


def find_cue(cue: str, words: list[Word], scene_id: str) -> float:
    target = normal(cue)
    tokens = [(token, w) for w in words for token in normal(w["t"])]
    for i in range(len(tokens) - len(target) + 1):
        if [t for t, _ in tokens[i : i + len(target)]] == target:
            return tokens[i][1]["start"]
    fail(f"Scene {scene_id}: cue '{cue}' is not in its spoken line")
    raise AssertionError


def resolve_cues(node: Any, words: list[Word], origin: float, scene_id: str) -> Any:
    """Turn every {"cue": "phrase"} into the second that phrase is spoken, counted from the scene start."""
    if isinstance(node, list):
        return [resolve_cues(n, words, origin, scene_id) for n in node]
    if isinstance(node, dict):
        out = {k: resolve_cues(v, words, origin, scene_id) for k, v in node.items()}
        if "cue" in out:
            out["at"] = round(max(0.0, find_cue(out["cue"], words, scene_id) - origin - 0.1), 3)
        return out
    return node


def caption_groups(words: list[Word]) -> list[dict]:
    """At most four words each, breaking after punctuation, never leaving a lone word when it can be avoided."""
    phrases: list[list[Word]] = [[]]
    for w in words:
        phrases[-1].append(w)
        if w["t"][-1] in ".,?!:;":
            phrases.append([])
    groups: list[list[Word]] = []
    for phrase in filter(None, phrases):
        while phrase:
            size = min(MAX_WORDS, len(phrase))
            if len(phrase) == MAX_WORDS + 1:
                size = 3
            while size > 1 and len(" ".join(w["t"] for w in phrase[:size])) > MAX_CHARS:
                size -= 1
            groups.append(phrase[:size])
            phrase = phrase[size:]
    return [{"start": g[0]["start"], "end": g[-1]["end"], "words": g} for g in groups]


def main() -> None:
    if len(sys.argv) != 2:
        fail(__doc__ or "")
    slug = sys.argv[1]
    work = work_dir(slug)
    board = read_json(work / "storyboard.json")
    pieces, scenes, captions = [np.zeros(int(LEAD * RATE), np.float32)], [], []
    clock = LEAD
    recorded = []
    for scene in board["scenes"]:
        path = work / "voice" / f"{scene['id']}.wav"
        if not path.exists():
            fail(f"Missing {path}. Run voice.py {slug} first")
        recorded.append(shorten_pauses(load_audio(path, RATE)))
    # One speed for the whole video, so the voice never changes pace between scenes.
    pace = sum(len(s["say"].split()) for s in board["scenes"]) / (sum(map(len, recorded)) / RATE)
    speed = min(MAX_SPEEDUP, max(1.0, PACE / pace))
    if speed > 1.01:
        recorded = [change_tempo(audio, speed) for audio in recorded]
        print(f"The voice speaks {pace:.2f} words a second, so it is sped up {speed:.2f}x")
    last = len(board["scenes"]) - 1
    for index, scene in enumerate(board["scenes"]):
        audio = recorded[index]
        length = len(audio) / RATE
        words = align(scene["say"], transcribe(resample(audio)), length)
        for w in words:
            w["start"], w["end"] = round(w["start"] + clock, 3), round(w["end"] + clock, 3)
        begin = 0.0 if index == 0 else clock - GAP / 2
        pause = TAIL if index == last else GAP + float(scene.get("hold", 0))
        finish = clock + length + (pause if index == last else pause - GAP / 2)
        scenes.append({"id": scene["id"], "from": round(begin, 3), "duration": round(finish - begin, 3),
                       "visual": resolve_cues(scene["visual"], words, begin, scene["id"])})
        captions += caption_groups(words)
        pieces += [audio, np.zeros(int(pause * RATE), np.float32)]
        clock += length + pause
    for a, b in zip(captions, captions[1:]):
        # Hold a caption until the next one, unless there is a real pause between them.
        a["end"] = b["start"] if b["start"] - a["end"] < 0.7 else a["end"] + 0.3
    captions[-1]["end"] = round(captions[-1]["end"] + 0.5, 3)

    voice = np.concatenate(pieces)
    run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", work / "voice.wav"],
        input=voice.tobytes())
    duration = round(np.ceil(len(voice) / RATE * FPS) / FPS, 4)
    write_json(work / "timeline.json", {
        "slug": slug, "theme": board["theme"], "duration": duration, "scenes": scenes, "captions": captions,
        "person": {"name": config()["name"], "role": config()["role"]},
    })
    print(f"{duration:.1f} s, {len(scenes)} scenes, {len(captions)} captions -> {work / 'timeline.json'}")


if __name__ == "__main__":
    main()
