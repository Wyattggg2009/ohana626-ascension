"""Decode every saved narrator clip and reject empty, corrupt, or effectively silent audio."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import json, math, re, subprocess, sys

root = Path(__file__).resolve().parents[1] / "everlasting/world-assets/narration"
files = sorted(root.glob("*.mp3"))
if not files:
    raise SystemExit("No narrator MP3 files found")
def check(path):
    try:
        if path.stat().st_size < 1024:
            raise ValueError("File too small")
        meta = json.loads(subprocess.check_output(["ffprobe","-v","error","-show_entries","stream=codec_name,sample_rate,channels:format=duration","-of","json",str(path)],text=True,timeout=30))
        audio = next((s for s in meta.get("streams",[]) if s.get("codec_name")=="mp3"),None)
        duration = float(meta["format"]["duration"])
        if not audio or not math.isfinite(duration) or duration < .2 or int(audio["sample_rate"]) < 16000 or int(audio["channels"]) < 1:
            raise ValueError("Invalid MP3 stream or duration")
        result = subprocess.run(["ffmpeg","-nostdin","-hide_banner","-v","info","-xerror","-i",str(path),"-af","volumedetect","-f","null","-"],capture_output=True,text=True,timeout=90)
        peak = re.search(r"max_volume:\s*(-?[\d.]+)\s*dB",result.stderr)
        if result.returncode or not peak or float(peak[1]) < -55:
            raise ValueError("Failed audio decode or effectively silent clip")
        return path.name,duration,float(peak[1]),None
    except Exception as exc:
        return path.name,0,0,str(exc)
with ThreadPoolExecutor(max_workers=4) as pool:
    results=list(pool.map(check,files))
bad=[r for r in results if r[3]]
print(f"British narrator media: {len(results)-len(bad)}/{len(files)} clips decoded and non-silent; {sum(r[1] for r in results):.1f} seconds total.")
for name,_,_,error in bad:
    print(f"FAIL {name}: {error}",file=sys.stderr)
if bad:
    raise SystemExit(1)
