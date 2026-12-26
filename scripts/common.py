"""Shared helpers: project paths, FFmpeg calls, transcription and word alignment."""
from __future__ import annotations

import ctypes
import hashlib
import json
import re
import subprocess
import sys
import warnings
from difflib import SequenceMatcher
from pathlib import Path
from typing import Any, TypedDict

import numpy as np

warnings.filterwarnings("ignore", module="huggingface_hub")

ROOT = Path(__file__).resolve().parent.parent
WORK, OUTPUT, RAW, VIDEO = ROOT / "work", ROOT / "output", ROOT / "raw", ROOT / "video"
FPS = 30
SLUG = re.compile(r"[a-z0-9]+(-[a-z0-9]+)*")


class Word(TypedDict):
    t: str
    start: float
    end: float


def fail(message: str) -> None:
    sys.exit(f"ERROR: {message}")


class MemoryStatus(ctypes.Structure):
    _fields_ = [("length", ctypes.c_ulong), ("load", ctypes.c_ulong)] + [
        (n, ctypes.c_ulonglong) for n in ("total", "free", "total_page", "free_page", "total_v", "free_v", "ext")
    ]


def free_memory_gb() -> tuple[float, float]:
    """Free RAM, and what Windows can still hand out including the page file."""
    status = MemoryStatus()
    status.length = ctypes.sizeof(status)
    ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(status))
    return status.free / 2**30, status.free_page / 2**30


def need_ram(gigabytes: float, what: str) -> None:
    """Stop before starting heavy work that could slow or crash other programs, such as a training run."""
    free = free_memory_gb()[0]
    if free < gigabytes:
        fail(f"{free:.1f} GB of RAM is free and {what} needs about {gigabytes:.0f}. Wait for running jobs to end or close heavy apps")


def own_recording() -> Path | None:
    """The user's own voice recording, if it has been saved."""
    return next((p for s in (".wav", ".flac", ".mp3", ".m4a") if (p := RAW / f"voice-reference{s}").exists()), None)


def voice_id_of(recording: Path) -> str:
    return hashlib.sha256(recording.read_bytes()).hexdigest()[:12]


def own_voice_id() -> str | None:
    recording = own_recording()
    return voice_id_of(recording) if recording else None


def work_dir(slug: str) -> Path:
    if not SLUG.fullmatch(slug):
        fail(f"Bad slug '{slug}': use lowercase words joined by hyphens")
    path = WORK / slug
    if not path.is_dir():
        fail(f"{path} does not exist. Create it with a storyboard.json first")
    return path


def read_json(path: Path) -> Any:
    if not path.exists():
        fail(f"Missing {path}")
    return json.loads(path.read_text(encoding="utf-8"))


def config() -> dict:
    """config.json: the name and role shown on screen, and where ComfyUI is."""
    return read_json(ROOT / "config.json")


def write_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")


def run(args: list[str | Path], **kwargs: Any) -> subprocess.CompletedProcess:
    """Run a program and stop with its own error text if it fails."""
    done = subprocess.run([str(a) for a in args], capture_output=True, **kwargs)
    if done.returncode != 0:
        tail = done.stderr.decode("utf-8", "replace")[-2500:] or done.stdout.decode("utf-8", "replace")[-2500:]
        fail(f"{Path(str(args[0])).name} exited with {done.returncode}:\n{tail}")
    return done


def load_audio(path: Path, rate: int = 16000) -> np.ndarray:
    # FFmpeg decodes, not faster-whisper: its PyAV reader breaks with current PyAV releases.
    pcm = run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(rate), "-f", "f32le", "-"]).stdout
    return np.frombuffer(pcm, np.float32)


_model = None


def transcribe(audio: np.ndarray) -> list[Word]:
    """Word timestamps from faster-whisper, on the CPU so it never competes with the voice model."""
    global _model
    if _model is None:
        from faster_whisper import WhisperModel

        _model = WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=6)
    segments, _ = _model.transcribe(audio, word_timestamps=True, beam_size=5, condition_on_previous_text=False)
    return [
        {"t": w.word.strip(), "start": float(w.start), "end": float(w.end)} for s in segments for w in s.words or []
    ]


ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()


def spell(n: int) -> str:
    if n < 20:
        return ONES[n]
    if n < 100:
        return TENS[n // 10] + (" " + ONES[n % 10] if n % 10 else "")
    return ONES[n // 100] + " hundred" + (" " + spell(n % 100) if n % 100 else "")


def normal(text: str) -> list[str]:
    """Words in comparable form: '40%' and 'forty percent' come out the same."""
    text = text.lower().replace("\u2019", "'").replace("%", " percent").replace("+", " plus")
    text = re.sub(r"\b\d{1,3}\b", lambda m: " " + spell(int(m.group())) + " ", text)
    return re.findall(r"[a-z0-9]+", text.replace("'", ""))


def word_error_rate(said: str, heard: str) -> float:
    a, b = normal(said), normal(heard)
    # Joined comparison first: 'lang chain' against 'langchain' is not an error.
    if "".join(a) == "".join(b):
        return 0.0
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        prev, row[0] = row[0], i
        for j, y in enumerate(b, 1):
            prev, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, prev + (x != y))
    return row[-1] / max(1, len(a))


def align(said: str, heard: list[Word], duration: float) -> list[Word]:
    """Put the script's own words on Whisper's timings, so captions are spelled as written."""
    words = said.split()
    script = [(token, i) for i, w in enumerate(words) for token in (normal(w) or [w])]
    audio = [(token, w) for w in heard for token in normal(w["t"])]
    starts: list[float | None] = [None] * len(words)
    ends: list[float | None] = [None] * len(words)
    matcher = SequenceMatcher(None, [t for t, _ in script], [t for t, _ in audio], autojunk=False)
    for a, b, size in matcher.get_matching_blocks():
        for k in range(size):
            i, w = script[a + k][1], audio[b + k][1]
            starts[i] = w["start"] if starts[i] is None else starts[i]
            ends[i] = w["end"]
    # Words Whisper heard differently share the gap between their matched neighbours.
    i = 0
    while i < len(words):
        if starts[i] is not None:
            i += 1
            continue
        j = i
        while j < len(words) and starts[j] is None:
            j += 1
        left = ends[i - 1] if i else 0.0
        right = starts[j] if j < len(words) else (heard[-1]["end"] if heard else duration)
        step = max(0.0, right - left) / (j - i)
        for k in range(i, j):
            starts[k], ends[k] = left + step * (k - i), left + step * (k - i + 1)
        i = j
    return [{"t": w, "start": round(s, 3), "end": round(e, 3)} for w, s, e in zip(words, starts, ends)]
