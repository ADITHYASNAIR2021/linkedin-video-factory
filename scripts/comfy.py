"""Runs Drama 3 in an existing ComfyUI, with all of the files it writes kept inside this project."""
from __future__ import annotations

import json
import os
import subprocess
import time
import urllib.error
import urllib.request
import uuid
from pathlib import Path
from typing import Any

from common import WORK, config, fail, free_memory_gb, need_ram

COMFY = Path(os.environ.get("COMFYUI_DIR") or config().get("comfyui_dir") or "ComfyUI")
PORT = 8199  # Not 8188, so a ComfyUI you already have open is left alone.
URL = f"http://127.0.0.1:{PORT}"
HOME = WORK / "_comfy"
# Measured: a run that started with 18.6 GB free finished, but free RAM fell to 0.2 GB while Windows moved idle apps to disk.
MIN_FREE_GB = float(os.environ.get("DRAMA3_MIN_FREE_GB", 18))


def call(path: str, payload: dict | None = None, timeout: float = 30) -> Any:
    body = json.dumps(payload).encode() if payload is not None else None
    request = urllib.request.Request(URL + path, data=body, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return json.loads(response.read())


class Comfy:
    """Starts a private ComfyUI on entry and stops that same process on exit."""

    def __enter__(self) -> "Comfy":
        python = COMFY / "venv" / "Scripts" / "python.exe"
        if not python.exists():
            fail(f"ComfyUI not found at {COMFY}. Set comfyui_dir in config.json")
        need_ram(MIN_FREE_GB, "Drama 3")
        for name in ("input", "output", "temp", "user"):
            (HOME / name).mkdir(parents=True, exist_ok=True)
        self.log = open(HOME / "comfy.log", "w", encoding="utf-8")
        self.process = subprocess.Popen(
            [python, "main.py", "--port", str(PORT), "--disable-auto-launch", "--use-ck-attention",
             "--reserve-vram", "0.7", "--cache-classic", "--disable-all-custom-nodes", "--whitelist-custom-nodes", "ComfyUI-Drama3",
             "--input-directory", HOME / "input", "--output-directory", HOME / "output",
             "--temp-directory", HOME / "temp", "--user-directory", HOME / "user",
             "--database-url", "sqlite:///:memory:"],
            cwd=COMFY, stdout=self.log, stderr=subprocess.STDOUT,
        )
        deadline = time.time() + 180
        while time.time() < deadline:
            if self.process.poll() is not None:
                fail(f"ComfyUI stopped while starting. See {HOME / 'comfy.log'}")
            try:
                call("/system_stats", timeout=3)
                return self
            except (urllib.error.URLError, OSError):
                time.sleep(1)
        self.__exit__()
        fail(f"ComfyUI did not answer within 180 s. See {HOME / 'comfy.log'}")
        raise AssertionError

    def __exit__(self, *_: object) -> None:
        self.process.terminate()
        try:
            self.process.wait(20)
        except subprocess.TimeoutExpired:
            self.process.kill()
        self.log.close()

    def run(self, graph: dict, timeout: float = 2400) -> dict:
        """Run one job and return the outputs of every node. Stops early if the computer runs out of memory."""
        try:
            job = call("/prompt", {"prompt": graph, "client_id": uuid.uuid4().hex})["prompt_id"]
        except urllib.error.HTTPError as error:
            fail(f"ComfyUI rejected the job: {error.read().decode('utf-8', 'replace')[:1500]}")
        deadline = time.time() + timeout
        healthy = time.time()
        while time.time() < deadline:
            ram, commit = free_memory_gb()
            if ram > 0.5 and commit > 4:
                healthy = time.time()
            elif time.time() - healthy > 45:
                fail("Stopped the voice model: the computer ran out of memory. Close heavy apps or wait for other jobs")
            if self.process.poll() is not None:
                fail(f"ComfyUI crashed during a job, most likely out of memory. See {HOME / 'comfy.log'}")
            entry = call(f"/history/{job}").get(job)
            if entry:
                if entry["status"]["status_str"] != "success":
                    fail(f"ComfyUI job failed: {json.dumps(entry['status'])[-1500:]}")
                return entry["outputs"]
            time.sleep(1)
        fail(f"ComfyUI job took longer than {timeout:.0f} s")
        raise AssertionError


def voice_graph(lines: list[tuple[str, str, int]], clip: str, transcript: str) -> dict:
    """One job for every (name, text, seed), so the 24.6 GB model is read once and not once per line."""
    graph: dict[str, dict] = {
        "model": {"class_type": "Drama3Loader", "inputs": {
            "model_name": "drama3_w4a8experts_bf16.safetensors", "experts": "in RAM", "expert_cache_gb": 0,
            "second_gpu": "none", "split_layer": 0, "pin_experts": False}},
        "codec": {"class_type": "Drama3CodecLoader", "inputs": {"codec_name": "drama3_codec.safetensors"}},
        "clip": {"class_type": "Drama3LoadReferenceAudio", "inputs": {"audio": clip, "trim": False, "length": "20 s"}},
        "voice": {"class_type": "Drama3EncodeVoice", "inputs": {
            "transcript": transcript, "codec": ["codec", 0], "audio": ["clip", 0]}},
    }
    for name, text, seed in lines:
        graph[f"speech {name}"] = {"class_type": "Drama3Generate", "inputs": {
            "text": text, "seed": seed, "temperature": 1, "top_p": 0.9, "top_k": 0, "max_frames": 0,
            "split_long_text": True, "speakers": "one take per line", "voice_guidance": 0,
            "model": ["model", 0], "voices.voice0": ["voice", 0]}}
        graph[f"decode {name}"] = {"class_type": "Drama3Decode", "inputs": {
            "shorten_long_pauses": True, "codec": ["codec", 0], "codes": [f"speech {name}", 0]}}
        graph[f"save {name}"] = {"class_type": "SaveAudio", "inputs": {
            "filename_prefix": f"voice/{name}", "audio": [f"decode {name}", 0]}}
    return graph


def saved_file(output: dict) -> Path:
    item = output["audio"][0]
    return HOME / "output" / item.get("subfolder", "") / item["filename"]
