"""Generate original British speech with Kokoro; save reusable compressed audio."""
from pathlib import Path
import argparse
import hashlib
import json
import subprocess
from tempfile import TemporaryDirectory
import numpy as np
import soundfile as sf
import torch
from kokoro import KPipeline

ROOT=Path(__file__).resolve().parents[1]
VOICE_DIR=ROOT/'everlasting/world-assets/narration'
VOICE_DIR.mkdir(parents=True,exist_ok=True)
VOICE='bm_george'
ENGINE='kokoro-0.9.4-george-v1'
torch.set_num_threads(2)
PIPE=None

def speak(text, path, speed=.94):
    global PIPE
    if PIPE is None:
        PIPE=KPipeline(lang_code='b',repo_id='hexgrad/Kokoro-82M',device='cpu')
    # Sentence boundaries produce natural pauses while avoiding long phoneme sequences.
    chunks=[]
    for _,_,audio in PIPE(text,voice=VOICE,speed=speed):
        if audio is None: continue
        samples=audio.detach().cpu().numpy() if hasattr(audio,'detach') else np.asarray(audio)
        if samples.size: chunks.extend([samples.reshape(-1),np.zeros(2880,dtype=np.float32)])
    if not chunks: raise RuntimeError('No audio produced')
    samples=np.concatenate(chunks)
    if not np.isfinite(samples).all() or np.max(np.abs(samples))<.005: raise RuntimeError('Invalid audio')
    sf.write(str(path),samples,24000,subtype='PCM_16')

def save_mp3(wav,dest):
    subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(wav),'-c:a','libmp3lame','-b:a','64k','-ar','24000',str(dest)],check=True)
    if dest.stat().st_size<1024: raise RuntimeError('Invalid MP3')

def build_reactions():
    import tempfile
    lines=json.loads(subprocess.check_output(['node','scripts/narrator-lines.mjs'],cwd=ROOT,text=True))
    mapping={}
    with tempfile.TemporaryDirectory() as tmp:
        wav=Path(tmp)/'reaction.wav'
        for line in lines:
            name='reaction-'+hashlib.sha256((ENGINE+line).encode()).hexdigest()[:20]+'.mp3'
            dest=VOICE_DIR/name
            if not dest.exists():
                speak(line,wav,.94)
                save_mp3(wav,dest)
            mapping[line]=name
    (ROOT/'everlasting/voice-ready.js').write_text('export const voiceFiles = '+json.dumps(mapping,ensure_ascii=False)+';\n')
    print('Saved',len(mapping),'interactive voice lines',flush=True)



def build_room_reactions():
    lines = json.loads(subprocess.check_output(
        ['node', 'scripts/room-narrator-lines.mjs'], cwd=ROOT, text=True
    ))
    if not lines:
        raise RuntimeError('No control room narrator lines found')
    mapping = {}
    with TemporaryDirectory(prefix='.george-', dir=VOICE_DIR) as tmp:
        directory = Path(tmp)
        wav = directory / 'room.wav'
        for index, line in enumerate(lines, start=1):
            digest = hashlib.sha256((ENGINE + ':room:' + line).encode()).hexdigest()[:20]
            name = 'room-' + digest + '.mp3'
            dest = VOICE_DIR / name
            if not dest.exists():
                speak(line, wav)
                clip = directory / name
                save_mp3(wav, clip)
                clip.replace(dest)
                print(f'George {index}/{len(lines)}', flush=True)
            mapping[line] = name

        manifest = directory / 'voice-ready.js'
        manifest.write_text(
            'export const roomVoiceFiles = ' + json.dumps(mapping, ensure_ascii=False, indent=2) + ';\n',
            encoding='utf-8',
        )
        manifest.replace(ROOT / 'everlasting/room/voice-ready.js')
    print(f'Control room George recordings ready: {len(mapping)}', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Render Kokoro George narration')
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument('--room', action='store_true', help='Render the control room opening and reactions')
    source.add_argument('--legacy', action='store_true', help='Render original anniversary reactions')
    args = parser.parse_args()
    if args.room:
        build_room_reactions()
    else:
        build_reactions()
