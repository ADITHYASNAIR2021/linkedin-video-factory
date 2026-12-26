"""Render, mix to -14 LUFS and export. Usage: render.py <slug> [--draft] [--music FILE]"""
from __future__ import annotations

import argparse
import re
import shutil
import time
from pathlib import Path

from common import OUTPUT, VIDEO, fail, need_ram, own_voice_id, read_json, run, work_dir

TARGET_LUFS = -14.0
LIMITER = "alimiter=limit=0.8:level=disabled:attack=3:release=60"  # peaks stay under -1.9 dBFS


def loudness(path: Path) -> tuple[float, float]:
    """Integrated loudness (LUFS) and true peak (dBFS)."""
    text = run(["ffmpeg", "-hide_banner", "-i", path, "-map", "0:a", "-af", "ebur128=peak=true", "-f", "null", "-"]
               ).stderr.decode("utf-8", "replace")
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", text)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", text)[-1])


def mix(voice: Path, music: Path | None, duration: float, target: Path) -> None:
    """Voice, with optional music ducked under it, brought to -14 LUFS."""
    inputs = ["-i", voice]
    chain = f"[0:a]acompressor=threshold=-24dB:ratio=3:attack=5:release=120,apad,atrim=0:{duration}[v]"
    if music:
        inputs += ["-stream_loop", "-1", "-i", music]
        chain += (
            f";[v]asplit[v1][v2];[1:a]aformat=channel_layouts=mono,volume=-20dB,atrim=0:{duration},"
            f"afade=t=in:d=0.8,afade=t=out:st={duration - 1.5}:d=1.5[m];"
            "[m][v2]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=350[d];[v1][d]amix=inputs=2:normalize=0[mix]"
        )
    else:
        chain += ";[v]anull[mix]"
    gain = 0.0
    # The limiter takes back some of the gain, so measure and correct until it lands.
    for _ in range(8):
        run(["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex",
             f"{chain};[mix]volume={gain:.2f}dB,{LIMITER}[out]", "-map", "[out]", "-ar", "48000", "-ac", "2", target])
        level, _peak = loudness(target)
        if abs(level - TARGET_LUFS) <= 0.4:
            return
        gain += 1.5 * (TARGET_LUFS - level)
    fail(f"Could not reach {TARGET_LUFS} LUFS: stuck at {level}. The voice recording may be too quiet or noisy")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("slug")
    parser.add_argument("--draft", action="store_true", help="half size, saved in work/ instead of output/")
    parser.add_argument("--music", type=Path)
    args = parser.parse_args()
    started = time.time()
    work = work_dir(args.slug)
    timeline = read_json(work / "timeline.json")
    voice_id = read_json(work / "voice" / "voice.json")["voice"]
    if voice_id != own_voice_id() and not args.draft:
        fail("The voice is not cloned from your own recording. Run voice.py with raw/voice-reference.wav in place, or render with --draft")
    if args.music and not args.music.exists():
        fail(f"Missing {args.music}")
    need_ram(5, "rendering")
    npx = shutil.which("npx") or fail("npx not found: install Node.js")

    silent, audio = work / "picture.mp4", work / "mix.wav"
    run([npx, "remotion", "render", "src/index.ts", "LinkedInVideo", silent, f"--props={work / 'timeline.json'}",
         "--muted", "--codec=h264", "--crf=16", "--color-space=bt709", "--pixel-format=yuv420p", "--concurrency=6",
         "--jpeg-quality=95", f"--scale={0.5 if args.draft else 1}", "--log=error"], cwd=VIDEO)
    mix(work / "voice.wav", args.music, timeline["duration"], audio)

    target = work / "draft.mp4" if args.draft else OUTPUT / args.slug / f"{args.slug}.mp4"
    target.parent.mkdir(parents=True, exist_ok=True)
    run(["ffmpeg", "-y", "-v", "error", "-i", silent, "-i", audio, "-map", "0:v", "-map", "1:a", "-c:v", "copy",
         "-c:a", "aac", "-b:a", "192k", "-t", str(timeline["duration"]), "-movflags", "+faststart", target])
    if not args.draft:
        run(["ffmpeg", "-y", "-v", "error", "-ss", "1.5", "-i", target, "-frames:v", "1", target.with_name("cover.png")])
    print(f"{target} ({target.stat().st_size / 1e6:.1f} MB) in {time.time() - started:.0f} s")


if __name__ == "__main__":
    main()
