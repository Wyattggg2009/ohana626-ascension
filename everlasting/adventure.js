import { anniversaryNote } from './comedy.js';
import { html, stationHeader } from './ui.js';

import { adventureScenes, clipPoster, endingCount, playableFilmUrl, originalFilmUrl } from './film-story.js';

export function mountAdventure(host) {
  const stop = new AbortController();
  const { signal } = stop;
  const trail=['bridge'];
  const found=new Set();
  let muted=false;
  let sceneAbort;
  let clip;

  function releaseVideo() {
    sceneAbort?.abort();
    if (!clip) return;
    clip.pause();
    clip.removeAttribute('src');
    clip.load();
    clip=null;
  }

  function render({ focus=false, play=false } = {}) {
    releaseVideo();
    sceneAbort=new AbortController();
    const clipSignal=sceneAbort.signal;
    const scene=adventureScenes[trail.at(-1)];
    host.innerHTML=`<main class="ev ev-command ev-adventure">
      ${stationHeader('#/everlasting','Premiere station',false)}
      <section class="ev-workspace">
        <header class="ev-adventure-head">
          <div><p class="ev-small ev-purple">INTERACTIVE VIDEO</p><h1 tabindex="-1">Operation: Maximum Chaos</h1></div>
          <div class="ev-actions">
            ${trail.length>1?'<button type="button" class="ev-button ev-secondary" data-adventure="back">Back one choice</button>':''}
            <button type="button" class="ev-button ev-secondary" data-adventure="restart">Restart adventure</button>
          </div>
        </header>
        <div class="ev-adventure-layout">
          ${scene.film?`<div class="ev-adventure-screen">
            <video controls playsinline preload="metadata" aria-label="${html(scene.title)}" poster="${clipPoster(scene.film)}"></video>
            <div class="ev-actions"><button type="button" class="ev-button ev-primary" data-adventure="play">▶ Play movie</button><button type="button" class="ev-button ev-secondary" data-adventure="read">Skip video / show choices</button>
              <button type="button" class="ev-button ev-secondary" data-adventure="retry" hidden>Retry video</button></div>
            <p role="status" data-adventure-status></p><p class="ev-comic-quip">${html(scene.quip)}</p>
          </div>`:''}
          <section class="ev-desk-card ev-adventure-story">
            <h2 tabindex="-1">${html(scene.title)}</h2>
            <p data-adventure-story ${scene.film?'hidden':''}>${html(scene.story)}</p>
            <div class="ev-adventure-choice" data-adventure-choice ${scene.film?'hidden':''}></div>
            <p data-adventure-prompt ${scene.film?'':'hidden'}>Watch the clip, then decide what happens. No wrong choices (just questionable ones).</p>
          </section>
        </div>
        <p class="ev-adventure-endings">Endings discovered <strong data-adventure-total>${found.size} / ${endingCount}</strong></p>
      </section>
    </main>`;
    const title=host.querySelector('h2');
    if (focus) title.focus();
    const choice=host.querySelector('[data-adventure-choice]');
    const showStory=({ announce=false } = {})=>{
      if (!choice.hidden && choice.hasChildNodes()) return;
      host.querySelector('[data-adventure-story]').hidden=false;
      host.querySelector('[data-adventure-prompt]').hidden=true;
      choice.hidden=false;
      if (scene.ending) {
        found.add(scene.ending);
        host.querySelector('[data-adventure-total]').textContent=found.size+' / '+endingCount;
        choice.innerHTML=`<p class="ev-adventure-ending">${html(scene.ending)}</p><p>${html(anniversaryNote)}</p><button type="button" class="ev-button ev-primary" data-adventure="restart">Watch another ridiculous ending</button>`;
      } else {
        choice.innerHTML=`<h3>What do you do?</h3>${scene.choices.map(option=>
          `<button type="button" class="ev-button ev-primary" data-adventure="choose" data-next="${option.next}">${html(option.label)}</button>`).join('')}`;
      }
      if (announce) (choice.querySelector('button')??title).focus();
    };
    if (!scene.film) {
      showStory();
      return;
    }

    clip=host.querySelector('video');
    const current=clip;
    const status=host.querySelector('[data-adventure-status]');
    const retry=host.querySelector('[data-adventure="retry"]');
    let fallback=false;
    const playButton=host.querySelector('[data-adventure="play"]');
    const tryPlay=()=>current.play().catch(()=>{ if (clip===current) status.textContent='Tap Play movie to start with sound.'; });
    const start=()=>{
      status.textContent='';
      retry.hidden=true;
      fallback=false;
      current.src=playableFilmUrl(scene);
      current.defaultMuted=muted;
      current.muted=muted;
    };
    playButton.addEventListener('click',tryPlay,{signal:clipSignal});
    current.addEventListener('playing',()=>{playButton.textContent='▶ Resume movie';status.textContent='';},{signal:clipSignal});
    current.addEventListener('waiting',()=>{status.textContent='Buffering movie… you can still skip to the choices.';},{signal:clipSignal});
    current.addEventListener('ended',()=>{
      status.textContent=scene.ending?'The ending is ready.':'Your next choices are ready.';
      showStory();
    },{signal:clipSignal});
    current.addEventListener('volumechange',()=>{ if (clip===current) muted=current.muted; },{signal:clipSignal});
    current.addEventListener('error',()=>{
      const original=originalFilmUrl(scene);
      if (!fallback && current.src!==original) { fallback=true; current.src=original; tryPlay(); return; }
      retry.hidden=false;
      status.textContent='This clip could not load. Retry it or continue with the scene text.';
      showStory();
    },{signal:clipSignal});
    retry.addEventListener('click',()=>{
      start();
      tryPlay();
    },{signal:clipSignal});
    host.querySelector('[data-adventure="read"]').addEventListener('click',()=>{
      current.pause();
      showStory({announce:true});
    },{signal:clipSignal});
    start();
    if (play) tryPlay();
  }

  host.addEventListener('click',event=>{
    const button=event.target.closest('[data-adventure]');
    if (!button) return;
    if (button.dataset.adventure==='back') {
      trail.pop();
      render({focus:true});
    }
    if (button.dataset.adventure==='restart') {
      trail.splice(1);
      render({focus:true});
    }
    if (button.dataset.adventure==='choose') {
      const scene=adventureScenes[trail.at(-1)];
      if (!scene.choices?.some(choice=>choice.next===button.dataset.next)) return;
      trail.push(button.dataset.next);
      render({focus:true,play:true});
    }
  },{signal});

  render();
  return ()=>{ stop.abort(); releaseVideo(); };
}
