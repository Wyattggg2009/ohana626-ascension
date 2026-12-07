#!/usr/bin/env python3
"""Render original comedy editions from the existing cinematic MP4s.
Uses ffmpeg and Kokoro British speech; no paid services or personal media.
"""
from pathlib import Path
import json, subprocess, tempfile, textwrap, re, hashlib
from kokoro_voice import speak, save_mp3, build_reactions, VOICE_DIR, ENGINE

ROOT=Path(__file__).resolve().parents[1]
ASSETS=ROOT/'everlasting/world-assets/films'
OUT=ASSETS/'narrator'
OUT.mkdir(exist_ok=True)
SOURCE=(ROOT/'everlasting/comedy.js').read_text()
DATA=json.loads(SOURCE.split('export const comedy = ',1)[1].split(';\nexport const anniversaryNote',1)[0])
FILMS={'bridge':'bridge','portal':'portal','grotto':'grotto','courtyard':'courtyard','lookout':'lookout','observatory':'observatory','sanctuary':'courtyard','relay':'bridge'}
BONUS={"office":"bridge","audition":"courtyard","kitchen":"grotto","court":"observatory","secret":"portal","bureaucracy":"bridge","refund":"bridge","director":"portal","fishstar":"grotto","alarm":"observatory","review":"courtyard","cake":"courtyard","pizza":"grotto","dishes":"bridge","guilty":"observatory","innocent":"observatory","apology":"grotto"}
BONUS.update({"studio":"bridge","bloopers":"portal","gameshow":"observatory","credits":"courtyard","outtake":"bridge","pause":"lookout","fishcut":"grotto","prize":"portal","quiz":"observatory","biscuit":"courtyard","creditloop":"portal","producer":"bridge","anniversary":"lookout"})
BONUS.update({"headquarters":"bridge","props":"courtyard","quizshow":"observatory","timeoffice":"portal","newsdesk":"lookout","trophy":"bridge","fishboss":"grotto","giftshop":"courtyard","scoreboard":"observatory","rules":"bridge","buzzer":"portal","rewind":"portal","future":"observatory","standoff":"lookout","weather":"lookout","interview":"grotto","correction":"bridge","farewell":"lookout"})
# Reuse the existing rendered files except for the newly authored scenes.
READY=ROOT/'everlasting/narrator-ready.js'
VOICE_MANIFEST=VOICE_DIR/'movie-voices.json'
PREVIOUS=json.loads(VOICE_MANIFEST.read_text()) if VOICE_MANIFEST.exists() else {}
completed={}
def call(*args):
    subprocess.run([str(a) for a in args],check=True)
def duration(file):
    return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(file)],text=True))
def stamp(t):
    ms=round(t*1000)
    return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}'
def timed_lines(start,end,words):
    chunks=textwrap.wrap(words,72)
    total=sum(len(c) for c in chunks)
    t=start
    for i,c in enumerate(chunks):
        stop=end if i==len(chunks)-1 else t+(end-start)*len(c)/total
        yield (t,stop,c)
        t=stop

def srt(path,parts):
    path.write_text('\n\n'.join(f'{i+1}\n{stamp(a)} --> {stamp(b)}\n'+'\n'.join(textwrap.wrap(t,48)) for i,(a,b,t) in enumerate(parts))+'\n')
for id, (title, story, quip, *_) in DATA.items():
    assert re.fullmatch('[a-z]+',id)
    dest=OUT/f'{id}.mp4'
    fingerprint=hashlib.sha256((ENGINE+json.dumps(DATA[id],ensure_ascii=False)).encode()).hexdigest()
    if PREVIOUS.get(id)==fingerprint and dest.is_file() and all((VOICE_DIR/f'{id}-{part}.mp3').is_file() for part in ('story','quip')):
        completed[id]=fingerprint
        continue
    src=ASSETS/((FILMS.get(id) or BONUS[id])+'-light.mp4') if id in FILMS or id in BONUS else ASSETS/'endings'/f'{id}.mp4'
    with tempfile.TemporaryDirectory() as tmp:
        tmp=Path(tmp)
        narration=tmp/'voice.wav'
        joke=tmp/'joke.wav'
        speak(story,narration,.90 if id in ('anniversary','farewell') else .94)
        speak(quip,joke,.90)
        save_mp3(narration,VOICE_DIR/f'{id}-story.mp3')
        save_mp3(joke,VOICE_DIR/f'{id}-quip.mp3')
        n=duration(narration); q=duration(joke)
        total=2+n+0.5+q+2
        srt(tmp/'caption.srt',[(0,2,title),*timed_lines(2,2+n,story),*timed_lines(2+n+.5,2+n+.5+q,quip),(total-1.5,total,'Choose what happens next!' if len(DATA[id])==4 else 'Happy anniversary • Thank you for playing!' if id in ('anniversary','farewell') else 'THE END • Happy anniversary!')])
        music=ROOT/'everlasting/score'/('piano.mp3' if id in ('anniversary','farewell') else 'comic.mp3')
        # Loop the moving source only as long as the narrated scene; preserve its composition.
        vf="scale=960:540:force_original_aspect_ratio=decrease,pad=960:540:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=24,subtitles="+str(tmp/'caption.srt')+":force_style='FontName=DejaVu Sans,FontSize=18,PrimaryColour=&H00FFFFFF,OutlineColour=&H00101A24,BorderStyle=3,Outline=2,Shadow=0,MarginV=20'"
        af=f"[1:a]adelay=2000:all=1[v];[2:a]adelay={round((2+n+.5)*1000)}:all=1[j];[3:a]volume=0.12[m];[v][j][m]amix=inputs=3:duration=longest:normalize=0,alimiter=limit=0.9[a]"
        dest=OUT/f'{id}.mp4'
        call('ffmpeg','-nostdin','-hide_banner','-loglevel','error','-y','-stream_loop','-1','-i',src,'-i',narration,'-i',joke,'-stream_loop','-1','-i',music,'-vf',vf,'-filter_complex',af,'-map','0:v:0','-map','[a]','-t',str(total),'-c:v','libx264','-preset','veryfast','-crf','27','-maxrate','750k','-bufsize','2000k','-threads','2','-pix_fmt','yuv420p','-c:a','aac','-b:a','96k','-movflags','+faststart',dest)
        probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(dest)]))
        assert {s['codec_type'] for s in probe['streams']} >= {'video','audio'}
        assert 0<dest.stat().st_size<20_000_000
        completed[id]=fingerprint
        print(id,round(duration(dest),1),dest.stat().st_size,flush=True)
(ROOT/'everlasting/narrator-ready.js').write_text('export const narratorMovies = '+json.dumps(list(DATA))+';\n')

VOICE_MANIFEST.write_text(json.dumps(completed,indent=2)+'\n')
build_reactions()
