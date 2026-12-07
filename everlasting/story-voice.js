import { voiceFiles } from './voice-ready.js?v=george-complete-1';
import { clipPoster } from './film-story.js?v=storybook-1';
import { html } from './ui.js';
const folder='./world-assets/narration/';
export function narrationFiles(scene,reply=''){
 const files=[];
 if(Object.hasOwn(voiceFiles,reply))files.push(voiceFiles[reply]);
 if(scene?.id&&/^[a-z]+$/.test(scene.id))files.push(scene.id+'-story.mp3',scene.id+'-quip.mp3');
 return files;
}
export class StoryVoice {
 constructor(){this.audio=null;this.generation=0;}
 stop(){this.generation++;if(this.audio){this.audio.pause();this.audio.removeAttribute('src');this.audio.load();this.audio=null;}}
 play(files,report=()=>{}){
  this.stop();const token=this.generation;let index=0;
  const next=()=>{
   if(token!==this.generation)return;
   if(index>=files.length){this.audio=null;report('Narration complete.');return;}
   const audio=new Audio(new URL(folder+files[index++],import.meta.url).href);
   this.audio=audio;audio.preload='auto';
   audio.addEventListener('ended',next,{once:true});
   const failed=()=>{if(token!==this.generation||this.audio!==audio)return;this.stop();report('Audio unavailable or blocked. Tap Listen again. The story is still readable.');};
   audio.addEventListener('error',failed,{once:true});
   report('George is speaking…');audio.play().catch(failed);
  };next();
 }
}
const palettes={bridge:'violet',portal:'violet',courtyard:'amber',grotto:'cyan',lookout:'rose',observatory:'blue'};
export function storyArt(scene){
 const mood=palettes[scene.film]??'violet';
 return `<figure class="ev-story-art" data-mood="${mood}"><img src="${clipPoster(scene.film)}" alt="" loading="eager" decoding="async"><div class="ev-story-sparkles" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><figcaption><span>OHANA–626 · ${scene.ending?'ENDING FOUND':'STORY WORLD'}</span><strong>${html(scene.title)}</strong></figcaption></figure>`;
}
export function narrationControls(actionAttribute='data-adventure'){
 return `<div class="ev-story-audio"><span class="ev-voice-indicator" aria-hidden="true">◉</span><div><strong>GEORGE · BRITISH NARRATOR</strong><p role="status" data-story-audio-status>Ready to listen.</p></div><button type="button" class="ev-button ev-primary" ${actionAttribute}="listen-story">▶ Listen</button><button type="button" class="ev-button ev-secondary" ${actionAttribute}="stop-story">Stop</button></div>`;
}
