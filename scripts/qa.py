"""Check a finished video. Usage: qa.py <slug> [--draft] [--visual pass|fail --notes "what you saw"]"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

from common import OUTPUT, ROOT, load_audio, own_voice_id, read_json, run, transcribe, word_error_rate, work_dir, write_json
from render import loudness

Check = tuple[str, bool, str]
NUMBER = re.compile(r"\d[\d,.]*\d|\d")


def text_of(node: object) -> list[str]:
    """Every on-screen string in a visual."""
    if isinstance(node, dict):
        return [s for k, v in node.items() if k not in ("type", "cue", "at", "tone", "from", "number", "pick") for s in text_of(v)]
    if isinstance(node, list):
        return [s for v in node for s in text_of(v)]
    return [str(node)] if isinstance(node, (str, int, float)) else []


def contrast(a: str, b: str) -> float:
    def light(color: str) -> float:
        parts = [int(color[i : i + 2], 16) / 255 for i in (1, 3, 5)]
        r, g, b_ = [p / 12.92 if p <= 0.04045 else ((p + 0.055) / 1.055) ** 2.4 for p in parts]
        return 0.2126 * r + 0.7152 * g + 0.0722 * b_

    hi, lo = sorted((light(a), light(b)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)


def file_checks(video: Path, draft: bool, length: float) -> list[Check]:
    info = json.loads(run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", video]).stdout)
    v = next(s for s in info["streams"] if s["codec_type"] == "video")
    a = next((s for s in info["streams"] if s["codec_type"] == "audio"), {})
    seconds = float(info["format"]["duration"])
    size = f"{v['width']}x{v['height']}"
    level, peak = loudness(video)
    quiet = run(["ffmpeg", "-hide_banner", "-i", video, "-map", "0:a", "-af", "silencedetect=n=-45dB:d=1.6", "-f", "null", "-"]
                ).stderr.decode("utf-8", "replace")
    gaps = re.findall(r"silence_duration: ([\d.]+)", quiet)
    return [
        ("4:5 size", size == ("540x674" if draft else "1080x1350"), size),
        ("H.264, yuv420p, 30 fps", (v["codec_name"], v["pix_fmt"], v["r_frame_rate"]) == ("h264", "yuv420p", "30/1"),
         f"{v['codec_name']}, {v['pix_fmt']}, {v['r_frame_rate']}"),
        ("AAC audio", a.get("codec_name") == "aac", str(a.get("codec_name"))),
        (f"Length within 20% of {length:.0f} s", abs(seconds - length) <= length * 0.2, f"{seconds:.1f} s"),
        ("Loudness -14 LUFS, within 1", abs(level + 14) <= 1, f"{level} LUFS"),
        ("Peak at or below -1 dBFS", peak <= -1, f"{peak} dBFS"),
        ("No dead air over 1.6 s", not gaps, ", ".join(gaps) + " s" if gaps else "none"),
    ]


def caption_checks(timeline: dict, script: str) -> list[Check]:
    caps = timeline["captions"]
    long = [c for c in caps if len(c["words"]) > 4]
    quick = [" ".join(w["t"] for w in c["words"]) for c in caps if c["end"] - c["start"] < 0.3]
    overlap = [c for c, d in zip(caps, caps[1:]) if d["start"] < c["end"] - 0.001]
    same = [w["t"] for c in caps for w in c["words"]] == script.split()
    return [
        ("Captions: at most 4 words", not long, f"{len(caps)} captions"),
        ("Captions: each readable, 0.3 s or more", not quick, "; ".join(quick) or "ok"),
        ("Captions: no overlap", not overlap, f"{len(overlap)} overlaps"),
        ("Captions: match the script word for word", same, "ok" if same else "different words"),
    ]


def copy_checks(slug: str, work: Path, script: str, screen: list[str], final: bool) -> list[Check]:
    brand = (ROOT / "brand.md").read_text(encoding="utf-8")
    research = work / "research.md"
    known = brand + (research.read_text(encoding="utf-8") if research.exists() else "")
    post = OUTPUT / slug / "post.txt"
    post_text = post.read_text(encoding="utf-8") if post.exists() else ""
    everything = "\n".join([script, *screen, post_text])
    banned = re.findall(r"^- (.+)$", brand.split("## Banned phrases")[1].split("\n## ")[0], re.M)
    hits = [b for b in banned if b.lower() in everything.lower()]
    # Code on screen may hold thresholds; spoken words, other on-screen text and the post may not invent numbers.
    facts = set(NUMBER.findall(known))
    unknown = sorted({n for n in NUMBER.findall(everything) if n not in facts})
    checks: list[Check] = [
        ("No banned phrases", not hits, ", ".join(hits) or "none"),
        ("Every number is in brand.md or research.md", not unknown, "not found: " + ", ".join(unknown) if unknown else "ok"),
    ]
    if final:
        caption = post_text.split("CAPTION", 1)[-1].split("FIRST COMMENT", 1)[0]
        tags = re.findall(r"#\w+", caption)
        body = re.sub(r"#\w+", "", caption).strip()
        checks += [
            ("post.txt has caption, first comment and time", all(k in post_text for k in ("CAPTION", "FIRST COMMENT", "BEST TIME")), "ok" if post_text else "missing"),
            ("Caption ends with a question", body.endswith("?"), body[-60:]),
            ("At most 3 hashtags", 0 < len(tags) <= 3, " ".join(tags)),
        ]
    return checks


def extract_frames(video: Path, timeline: dict, folder: Path) -> None:
    folder.mkdir(exist_ok=True)
    for old in folder.glob("*.png"):
        old.unlink()
    times = [0.0, 1.0, 2.0] + [s["from"] + s["duration"] - 0.35 for s in timeline["scenes"]]
    times[-1] = timeline["duration"] - 0.2
    for i, t in enumerate(times):
        run(["ffmpeg", "-y", "-v", "error", "-ss", f"{t:.2f}", "-i", video, "-frames:v", "1", "-update", "1", folder / f"{i:02d}.png"])
    rows = -(-len(times) // 4)
    run(["ffmpeg", "-y", "-v", "error", "-i", folder / "%02d.png", "-vf", f"scale=480:-1,tile=4x{rows}:padding=10:color=gray", "-frames:v", "1", "-update", "1", folder / "sheet.png"])


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("slug")
    parser.add_argument("--draft", action="store_true")
    parser.add_argument("--visual", choices=("pass", "fail"))
    parser.add_argument("--notes", default="")
    args = parser.parse_args()
    work = work_dir(args.slug)
    board, timeline = read_json(work / "storyboard.json"), read_json(work / "timeline.json")
    video = work / "draft.mp4" if args.draft else OUTPUT / args.slug / f"{args.slug}.mp4"
    stamp = video.stat().st_mtime if video.exists() else 0
    saved = work / "qa.json"

    if args.visual:
        result = read_json(saved)
        if result["stamp"] != stamp:
            raise SystemExit("ERROR: the video changed since the last check. Run qa.py without --visual first")
        if not args.notes:
            raise SystemExit("ERROR: --visual needs --notes saying what was looked at")
        checks = [tuple(c) for c in result["checks"]]
        visual = (args.visual, args.notes)
    else:
        script = " ".join(s["say"] for s in board["scenes"])
        screen = [t for s in board["scenes"] if s["visual"]["type"] != "code" for t in text_of(s["visual"])]
        heard = " ".join(w["t"] for w in transcribe(load_audio(video)))
        error = word_error_rate(script, heard)
        voice = read_json(work / "voice" / "voice.json")
        theme = read_json(ROOT / "video" / "src" / "themes.json")[timeline["theme"]]
        low = [f"{k} {contrast(theme[k], theme[g]):.1f}" for k, need in (("text", 7), ("muted", 4.5), ("accent", 3), ("good", 3), ("bad", 3))
               for g in ("bg", "panel") if contrast(theme[k], theme[g]) < need]
        checks = file_checks(video, args.draft, float(board.get("length", 45))) + [
            ("Voice is cloned from your own recording", voice["voice"] == own_voice_id(),
             "yes" if voice["voice"] == own_voice_id() else "placeholder" if voice["engine"] == "placeholder" else "a sample voice"),
            ("Finished audio matches the script (5% words or less differ)", error <= 0.05, f"{error:.1%} differ. Heard: {heard}"),
            ("Colour contrast", not low, ", ".join(low) or timeline["theme"]),
        ] + caption_checks(timeline, script) + copy_checks(args.slug, work, script, screen, not args.draft)
        extract_frames(video, timeline, work / "frames")
        write_json(saved, {"stamp": stamp, "checks": checks})
        visual = ("", "")

    ok = all(c[1] for c in checks) and visual[0] == "pass"
    status = "PASS" if ok else ("FAIL" if visual[0] or not all(c[1] for c in checks) else "WAITING FOR VISUAL REVIEW")
    lines = [f"# QA report: {args.slug}", "", f"**Result: {status}**", "", f"Video: `{video}`", "",
             "| Check | Result | Detail |", "|---|---|---|"]
    lines += [f"| {n} | {'pass' if good else '**FAIL**'} | {d.replace('|', '/')} |" for n, good, d in checks]
    lines += ["", "## Visual review", "", f"{visual[0].upper()}: {visual[1]}" if visual[0] else
              f"Not done yet. Look at `{work / 'frames' / 'sheet.png'}`, then record it with --visual."]
    report = work / "qa-draft.md" if args.draft else OUTPUT / args.slug / "qa-report.md"
    report.parent.mkdir(parents=True, exist_ok=True)
    report.write_text("\n".join(lines) + "\n", encoding="utf-8")
    for n, good, d in checks:
        if not good:
            print(f"FAIL  {n}: {d}")
    print(f"{status}. {sum(c[1] for c in checks)}/{len(checks)} automatic checks passed -> {report}")


if __name__ == "__main__":
    main()
