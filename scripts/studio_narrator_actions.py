"""Generate a synthetic Studio narrator in resumable private batches on GitHub Actions.
No private scripts, passwords, or generated story audio are written to the repository or artifacts.
"""
import argparse, contextlib, gc, hashlib, json, os, pathlib, re, subprocess, tempfile, time
import requests

ROOT = pathlib.Path(__file__).resolve().parents[1]
URL = "https://movdlqmrhlxvvvyakrfm.supabase.co"
KEY = "sb_publishable_DaSRQf2RCLK6AoyNM7mcCA_x2MPJI7K"
EMAIL = "wyatt@ohana626.invalid"
BUCKET = "ohana-george-voice"
TAG = "ohana-studio-v2:"
READY = "OHANA STUDIO V2 LIBRARY READY"
REF_KEY = "OHANA STUDIO V2 GITHUB CPU REFERENCE V1"
BASE = "Qwen/Qwen3-TTS-12Hz-0.6B-Base"
DESIGN = "Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign"
REF_TEXT = "Ah, splendid. A remarkably expensive machine, and you have found the one button I explicitly told you not to touch. Well, Bella, this is going to be an extraordinarily long afternoon."
DIRECTION = "Original fictional British male narrator, mature warm mid-low baritone, educated southern English accent, elegant theatrical storytelling, dry understated wit, affectionate exasperation, precise consonants, controlled dynamics and natural comic pauses. Clear professional studio recording, no music, no effects, no other speakers, not an imitation of any real actor."
INTRO = "Well, Bella. You have done it. Against all reasonable engineering advice, the final transmission is ready. I shall leave the next part to Wyatt."

def path_for(scope, text):
    return scope + "/" + hashlib.sha256((TAG + text).encode("utf-8")).hexdigest() + ".mp3"

def valid(wav, sr):
    a = np.asarray(wav, dtype=np.float32).reshape(-1)
    if not np.isfinite(a).all() or len(a) < sr * .25 or np.max(np.abs(a)) < .005:
        raise RuntimeError("Invalid audio")
    return a

@contextlib.contextmanager
def quiet():
    # Do not let inference libraries print any private input, even on errors.
    import sys
    sys.stdout.flush(); sys.stderr.flush()
    saved = [os.dup(1), os.dup(2)]
    try:
        with open(os.devnull, "w") as null:
            os.dup2(null.fileno(), 1); os.dup2(null.fileno(), 2)
            yield
    finally:
        sys.stdout.flush(); sys.stderr.flush()
        for i, fd in enumerate(saved, 1):
            os.dup2(fd, i); os.close(fd)

def model(name):
    return Qwen3TTSModel.from_pretrained(name, device_map="cpu", dtype=torch.float32, attn_implementation="sdpa")

def encode(wav, mp3):
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", str(wav), "-af", "alimiter=limit=0.92", "-ac", "1", "-ar", "24000", "-c:a", "libmp3lame", "-b:a", "64k", str(mp3)], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if mp3.stat().st_size < 1024 or mp3.stat().st_size > 8388608:
        raise RuntimeError("Invalid MP3 size")
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-xerror", "-i", str(mp3), "-f", "null", "-"], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

def design_reference(mp3):
    with tempfile.TemporaryDirectory() as tmp:
        wav = pathlib.Path(tmp) / "reference.wav"
        with quiet(), torch.inference_mode():
            torch.manual_seed(626)
            m = model(DESIGN)
            waves, sr = m.generate_voice_design(text=REF_TEXT, language="English", instruct=DIRECTION)
            sf.write(wav, valid(waves[0], sr), sr, subtype="PCM_16")
            del m
        gc.collect()
        encode(wav, mp3)

def clone_prompt(m, ref):
    a, sr = sf.read(ref, dtype="float32")
    return m.create_voice_clone_prompt(ref_audio=(a, sr), ref_text=REF_TEXT, x_vector_only_mode=False)

def chunks(text, limit=240):
    # Keep short sentences together; isolated exclamations can cause silent output.
    words = text.split()
    groups = []
    piece = ""
    for word in words:
        if piece and len(piece) + len(word) + 1 > limit:
            groups.append(piece)
            piece = ""
        piece += (" " if piece else "") + word
    if piece:
        if groups and len(piece) < 35:
            groups[-1] += " " + piece
        else:
            groups.append(piece)
    yield from groups

def render(m, prompt, text, mp3, limit=240):
    parts = []; rate = None
    with quiet(), torch.inference_mode():
        for chunk in chunks(text,limit):
            waves, sr = m.generate_voice_clone(text=chunk, language="English", voice_clone_prompt=prompt)
            if rate is not None and rate != sr:
                raise RuntimeError("Sample rate mismatch")
            rate = sr
            parts.extend([valid(waves[0], sr), np.zeros(int(sr*.14), np.float32)])
    if not parts:
        raise RuntimeError("No narration")
    a = np.concatenate(parts)
    a *= min(1.0, .92/max(float(np.max(np.abs(a))), .001))
    with tempfile.TemporaryDirectory() as tmp:
        wav = pathlib.Path(tmp) / "clip.wav"
        sf.write(wav, a, rate, subtype="PCM_16")
        encode(wav, mp3)

class Director:
    def __init__(self, password):
        self.s = requests.Session()
        self.s.headers["apikey"] = KEY
        r = self.s.post(URL+"/auth/v1/token?grant_type=password", json={"email":EMAIL, "password":password}, timeout=30)
        if not r.ok:
            raise RuntimeError("Director login failed")
        self.auth = r.json()
        self.deadline = time.monotonic() + self.auth.get("expires_in",3600) - 90

    def refresh(self):
        if time.monotonic() < self.deadline: return
        r = self.s.post(URL+"/auth/v1/token?grant_type=refresh_token", json={"refresh_token":self.auth["refresh_token"]}, timeout=30)
        if not r.ok: raise RuntimeError("Director login refresh failed")
        self.auth = r.json()
        self.deadline = time.monotonic() + self.auth.get("expires_in",3600) - 90

    def req(self, method, path, *, missing_ok=False, **kwargs):
        extra = kwargs.pop("headers", {})
        for attempt in range(7):
            self.refresh()
            try:
                r = self.s.request(method, URL+path, headers={"Authorization":"Bearer "+self.auth["access_token"], **extra}, timeout=90, **kwargs)
            except requests.RequestException:
                if attempt==6: raise RuntimeError("Network request failed") from None
                time.sleep(min(60,2**(attempt+1))); continue
            if (r.status_code == 429 or 500 <= r.status_code < 600) and attempt < 6:
                time.sleep(min(60,2**(attempt+1))); continue
            if missing_ok and r.status_code==404: return None
            if not r.ok: raise RuntimeError("Private service request failed: HTTP "+str(r.status_code))
            return r
        raise RuntimeError("Private service unavailable")

    def rpc(self, action):
        return self.req("POST","/rest/v1/rpc/ohana_room",json={"p_mode":"preview","p_action":action,"p_data":{}}).json()

    def existing(self):
        found = set()
        for scope in ("ending","final"):
            offset = 0
            while True:
                rows = self.req("POST","/storage/v1/object/list/"+BUCKET,json={"prefix":scope,"limit":100,"offset":offset,"sortBy":{"column":"name","order":"asc"}}).json()
                for item in rows:
                    if item.get("name","").endswith(".mp3") and int((item.get("metadata") or {}).get("size",0) or 0)>1024:
                        found.add(scope+"/"+item["name"])
                if len(rows)<100: break
                offset += len(rows)
        return found

    def upload(self, name, mp3):
        self.req("POST","/storage/v1/object/"+BUCKET+"/"+name,data=mp3.read_bytes(),headers={"Content-Type":"audio/mpeg","x-upsert":"true","cache-control":"max-age=0"})

    def download(self, name, destination):
        r = self.req("GET","/storage/v1/object/authenticated/"+BUCKET+"/"+name)
        destination.write_bytes(r.content)
        if destination.stat().st_size<1024: raise RuntimeError("Invalid reference")

    def catalog(self):
        data = self.rpc("director")
        records = [e for e in (data.get("config") or {}).get("endings",[]) if not e.get("final")]
        if len(records)!=625 or any(not isinstance(e.get("text"),str) or not e["text"].strip() for e in records):
            raise RuntimeError("Optional ending catalog incomplete")
        gift = self.rpc("director-final-preview").get("gift") or {}
        if not gift: raise RuntimeError("Finale unavailable")
        lines = {}
        def add(scope,text):
            if isinstance(text,str) and text.strip(): lines[path_for(scope,text)] = text
        raw = (ROOT/"everlasting/room/voice-ready.js").read_text().strip()
        prefix = "export const roomVoiceFiles = "
        if not raw.startswith(prefix) or not raw.endswith(";"): raise RuntimeError("Public line manifest format changed")
        for line in json.loads(raw[len(prefix):-1]): add("ending",line)
        add("ending","The narrator has been given a microphone. This was a mistake.")
        for e in records: add("ending",e["text"])
        final_lines = gift.get("narration") or [INTRO]
        if isinstance(final_lines,str): final_lines=[final_lines]
        for line in final_lines: add("final",line)
        scenes = gift.get("scenes") or {}
        if sum(isinstance(v.get("narration"),str) and bool(v["narration"].strip()) for v in scenes.values())<14:
            raise RuntimeError("Finale scene catalog incomplete")
        for scene in scenes.values(): add("final",scene.get("narration"))
        keepsake = (gift.get("content") or {}).get("roomKeepsake") or {}
        add("final", (keepsake.get("roomIntro") or {}).get("narration"))
        add("final", (keepsake.get("roomAfterword") or {}).get("narration"))
        for page in ("letter", "timeline", "memories", "next"):
            add("final", (keepsake.get("pageNarration") or {}).get(page))
        for room in (keepsake.get("rooms") or {}).values():
            add("final", room.get("narration"))
            for prop in room.get("objects") or []:
                add("final", prop.get("narration"))
        if len(lines)<700: raise RuntimeError("Unexpectedly small voice catalog")
        return lines

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("mode",choices=["prepare","render","finalize"])
    parser.add_argument("--shard",type=int,default=0)
    parser.add_argument("--shards",type=int,default=16)
    args=parser.parse_args()
    password=os.environ.pop("OHANA_DIRECTOR_PASSWORD","")
    director=Director(password) if password else None
    del password
    ref_key=path_for("ending",REF_KEY)
    marker=path_for("ending",READY)
    if args.mode=="prepare":
        authorized=False
        shards=1
        if director:
            lines=director.catalog(); present=director.existing()
            if not set(lines).issubset(present):
                if ref_key not in present:
                    if marker in present or set(lines)&present:
                        raise RuntimeError("Private voice reference missing")
                    with tempfile.TemporaryDirectory() as tmp:
                        ref=pathlib.Path(tmp)/"private-reference.mp3"
                        design_reference(ref)
                        director.upload(ref_key,ref)
                # Recent personalizations need only a few missing lines. Keep
                # the current complete library available during these additions.
                missing_count=len(set(lines)-present)
                shards=min(4, max(1, (missing_count+4)//5)) if marker in present else 16
                authorized=True
                print("Private reference confirmed; rendering only missing clips.")
            elif marker not in present:
                if ref_key not in present: raise RuntimeError("Private voice reference missing")
                authorized=True  # verify and activate an already-rendered library
            else:
                print("Studio library already complete.")
        else:
            print("No Director secret set. Rendering a non-private synthetic audition only.")
            design_reference(pathlib.Path("studio-audition.mp3"))
        with open(os.environ["GITHUB_OUTPUT"],"a") as f:
            f.write("authorized="+str(authorized).lower()+"\n")
            f.write("matrix="+json.dumps(list(range(shards)))+"\n")
            f.write("shards="+str(shards)+"\n")
        return
    if not director: raise RuntimeError("Director secret required")
    lines=director.catalog(); present=director.existing()
    if args.mode=="finalize":
        missing=set(lines)-present
        if missing: raise RuntimeError(str(len(missing))+" clips still missing; rerun failed jobs")
        if marker not in present:
            with tempfile.TemporaryDirectory() as tmp:
                ref=pathlib.Path(tmp)/"ready.mp3"
                director.download(ref_key,ref); director.upload(marker,ref)
        if marker not in director.existing(): raise RuntimeError("Activation marker not verified")
        print("COMPLETE: "+str(len(lines))+" private clips verified and studio activated.")
        return
    if ref_key not in present: raise RuntimeError("Private voice reference missing")
    if not 0<=args.shard<args.shards: raise RuntimeError("Invalid shard")
    keys=sorted(lines)[args.shard::args.shards]
    todo=[k for k in keys if k not in present]
    print(f"Batch {args.shard+1}/{args.shards}: {len(keys)-len(todo)}/{len(keys)} already uploaded.",flush=True)
    if not todo:return
    start=time.monotonic()
    with tempfile.TemporaryDirectory() as tmp:
        ref=pathlib.Path(tmp)/"reference.mp3"; out=pathlib.Path(tmp)/"clip.mp3"
        director.download(ref_key,ref)
        with quiet(),torch.inference_mode():
            m=model(BASE); prompt=clone_prompt(m,ref)
        failed = 0
        uploaded = len(keys)-len(todo)
        for i,key in enumerate(todo,1):
            if time.monotonic()-start>4.75*3600: raise RuntimeError("Batch time budget reached; rerun failed jobs to resume")
            success = False
            for clip_attempt,limit in enumerate((240,160,320)):
                try:
                    render(m,prompt,lines[key],out,limit=limit)
                    success = True
                    break
                except Exception as exc:
                    reason = str(exc) if str(exc) in ("Invalid audio","Invalid MP3 size","Sample rate mismatch","No narration") else type(exc).__name__
                    print(f"Clip {i}: generation attempt {clip_attempt+1} failed ({reason}).",flush=True)
                    gc.collect()
                    time.sleep(2**clip_attempt)
            if not success:
                failed += 1
                print(f"Clip {i}: deferred; continuing remaining recordings.",flush=True)
                continue
            director.upload(key,out)
            uploaded += 1
            print(f"Batch {args.shard+1}: uploaded {uploaded}/{len(keys)}",flush=True)
        if failed:
            raise RuntimeError(f"Audio generation failed for {failed} deferred clips; remaining successful recordings are saved.")

if __name__=="__main__":
    import numpy as np
    import soundfile as sf
    import torch
    from qwen_tts import Qwen3TTSModel
    torch.set_num_threads(min(4, os.cpu_count() or 2))
    torch.set_num_interop_threads(1)
    try: main()
    except Exception as exc:
        # Never expose tracebacks, private text, request payloads, or tokens.
        if isinstance(exc,RuntimeError) and str(exc).startswith(("Director login","Private service request","Private service unavailable","Network request","Optional ending","Finale unavailable","Public line","Finale scene","Unexpectedly small","Activated library","Partial Colab","Private voice reference","Batch time budget","Activation marker","Audio generation failed")):
            print("Stopped: "+str(exc),flush=True)
        else:
            print("Stopped: "+type(exc).__name__+". Check the runner setup and rerun this batch.",flush=True)
        raise SystemExit(1) from None
