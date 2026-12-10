"""Record and verify the private case reports in the project's Kokoro George voice."""
import argparse
import json
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

from studio_narrator_actions import Director, ROOT


def case_reports(director):
    config = director.rpc("director").get("config")
    if not config:
        raise RuntimeError("Private ending catalog unavailable.")
    process = subprocess.run(
        ["node", "scripts/archive-report-lines.mjs"],
        cwd=ROOT, input=json.dumps(config), text=True,
        capture_output=True, check=True,
    )
    return json.loads(process.stdout)


def render(voice, line, output):
    import numpy as np
    import soundfile as sf

    samples, rate = voice.create(line, voice="bm_george", speed=.94, lang="en-gb")
    if len(samples) < rate or not np.isfinite(samples).all() or np.max(np.abs(samples)) < .006:
        raise RuntimeError("George returned empty audio.")
    wave = output.with_suffix(".wav")
    sf.write(wave, samples, rate, subtype="PCM_16")
    subprocess.run([
        "ffmpeg", "-nostdin", "-v", "error", "-y", "-i", str(wave),
        "-af", "loudnorm=I=-19:TP=-2:LRA=7", "-ar", "24000", "-ac", "1",
        "-c:a", "libmp3lame", "-b:a", "32k", str(output),
    ], check=True, capture_output=True)
    if output.stat().st_size < 1024:
        raise RuntimeError("Invalid report MP3.")
    subprocess.run([
        "ffmpeg", "-nostdin", "-v", "error", "-xerror", "-i", str(output), "-f", "null", "-",
    ], check=True, capture_output=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--model-dir", type=Path)
    parser.add_argument("--shard", type=int, default=0)
    parser.add_argument("--shards", type=int, default=1)
    parser.add_argument("--verify", action="store_true")
    args = parser.parse_args()
    password = os.environ.pop("OHANA_DIRECTOR_PASSWORD", "")
    if not password:
        raise RuntimeError("Director credentials are required.")
    director = Director(password)
    del password
    clips = case_reports(director)
    present = director.existing()
    if args.verify:
        count = sum(clip["file"] in present for clip in clips)
        print(f"Private George archive reports verified: {count}/{len(clips)}.", flush=True)
        if count != len(clips):
            raise RuntimeError("Some private archive reports are missing.")
        return

    if not args.model_dir or not 0 <= args.shard < args.shards:
        raise RuntimeError("Invalid George render batch.")
    batch = clips[args.shard::args.shards]
    todo = [clip for clip in batch if clip["file"] not in present]
    print(f"Archive batch {args.shard + 1}: {len(batch) - len(todo)}/{len(batch)} already present.", flush=True)
    if not todo:
        return

    from kokoro_onnx import Kokoro
    voice = Kokoro(str(args.model_dir / "kokoro-v1.0.int8.onnx"), str(args.model_dir / "voices-v1.0.bin"))
    failures = 0
    with TemporaryDirectory() as directory:
        output = Path(directory) / "report.mp3"
        for index, clip in enumerate(todo, 1):
            try:
                render(voice, clip["line"], output)
                director.upload(clip["file"], output)
            except Exception as error:
                failures += 1
                print(f"Report {index} deferred ({type(error).__name__}).", flush=True)
            if index % 10 == 0 or index == len(todo):
                print(f"Archive batch {args.shard + 1}: {index - failures}/{len(todo)} new clips uploaded.", flush=True)
    if failures:
        raise RuntimeError(f"{failures} clips need another render pass.")


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(f"Archive voice job stopped ({type(error).__name__}).", flush=True)
        raise SystemExit(1) from None
