import { eventFilms, filmUrl } from './event-films.js';
import { html, stationHeader } from './ui.js';

export const adventureScenes = {
  bridge:{
    film:'bridge', title:'Signal Bridge',
    story:'The last relay wakes and sends two signals. One reaches the portal ahead. The other sinks into the water below.',
    choices:[
      { label:'Follow the signal through the gate', next:'portal' },
      { label:'Follow the echo below the bridge', next:'grotto' }
    ]
  },
  portal:{
    film:'portal', title:'Through the Gate',
    story:'The portal leaves a warm spark in your hands. You can see lanterns in a quiet courtyard and blue lights along a mountain trail.',
    choices:[
      { label:'Carry the spark to the lanterns', next:'courtyard' },
      { label:'Take the mountain trail', next:'lookout' }
    ]
  },
  grotto:{
    film:'grotto', title:'Tideglass Grotto',
    story:'Three chimes answer your steps. Their high note reaches a telescope above the water. The low note rolls toward the valley.',
    choices:[
      { label:'Track the high note to the telescope', next:'observatory' },
      { label:'Follow the low note to the valley', next:'lookout' }
    ]
  },
  lookout:{
    film:'lookout', title:'Valley of Light',
    story:'A light rises over the ridge. The wind is strong enough to carry it into the sky, or you can shelter it all the way to the courtyard.',
    choices:[
      { label:'Release the light into the sky', next:'constellation' },
      { label:'Keep it safe until you reach the court', next:'courtyard' }
    ]
  },
  courtyard:{
    film:'courtyard', title:'The Lantern Court',
    story:'You set the spark inside the last lantern. One by one, the lamps light a path for anyone still finding their way home.',
    ending:'Keeper of the Lanterns'
  },
  observatory:{
    film:'observatory', title:'Farline Observatory',
    story:'You line up the telescope with the source of the chime. Across the rings, a small station blinks back. Someone heard you.',
    ending:'First Contact'
  },
  constellation:{
    title:'The light travels on',
    story:'Your light joins a trail above the ridge. At dusk it will appear again, a little star that points the way across the valley.',
    ending:'The New Constellation'
  }
};

const clipPoster = id => new URL('./world-assets/films/' + id + '-poster.webp',import.meta.url).href;

export function mountAdventure(host) {
  const stop = new AbortController();
  const { signal } = stop;
  const trail=['bridge'];
  const found=new Set();
  let muted=true;
  let clip;

  function releaseVideo() {
    if (!clip) return;
    clip.pause();
    clip.removeAttribute('src');
    clip.load();
    clip=null;
  }

  function render({ focus=false, play=false } = {}) {
    releaseVideo();
    const scene=adventureScenes[trail.at(-1)];
    host.innerHTML=`<main class="ev ev-command ev-adventure">
      ${stationHeader('#/everlasting','Premiere station',false)}
      <section class="ev-workspace">
        <header class="ev-adventure-head">
          <div><p class="ev-small ev-purple">INTERACTIVE VIDEO</p><h1 tabindex="-1">Choose your transmission</h1></div>
          <div class="ev-actions">
            ${trail.length>1?'<button type="button" class="ev-button ev-secondary" data-adventure="back">Back one choice</button>':''}
            <button type="button" class="ev-button ev-secondary" data-adventure="restart">Restart adventure</button>
          </div>
        </header>
        <div class="ev-adventure-layout">
          ${scene.film?`<div class="ev-adventure-screen">
            <video controls playsinline preload="none" aria-label="${html(eventFilms[scene.film])}" poster="${clipPoster(scene.film)}"></video>
            <div class="ev-actions"><button type="button" class="ev-button ev-secondary" data-adventure="read">Read the scene instead</button>
              <button type="button" class="ev-button ev-secondary" data-adventure="retry" hidden>Retry video</button></div>
            <p role="status" data-adventure-status></p>
          </div>`:''}
          <section class="ev-desk-card ev-adventure-story">
            <h2 tabindex="-1">${html(scene.title)}</h2>
            <p data-adventure-story ${scene.film?'hidden':''}>${html(scene.story)}</p>
            <div class="ev-adventure-choice" data-adventure-choice ${scene.film?'hidden':''}></div>
            <p data-adventure-prompt ${scene.film?'':'hidden'}>Your next choices appear after the clip.</p>
          </section>
        </div>
        <p class="ev-adventure-endings">Endings discovered <strong data-adventure-total>${found.size} / 3</strong></p>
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
        host.querySelector('[data-adventure-total]').textContent=found.size+' / 3';
        choice.innerHTML=`<p class="ev-adventure-ending">${html(scene.ending)}</p>`;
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
    const start=()=>{
      status.textContent='';
      retry.hidden=true;
      current.src=filmUrl(scene.film,'720p');
      current.defaultMuted=muted;
      current.muted=muted;
    };
    current.addEventListener('ended',()=>{
      status.textContent=scene.ending?'The ending is ready.':'Your next choices are ready.';
      showStory();
    },{signal});
    current.addEventListener('volumechange',()=>{ if (clip===current) muted=current.muted; },{signal});
    current.addEventListener('error',()=>{
      retry.hidden=false;
      status.textContent='This clip could not load. Retry it or continue with the scene text.';
      showStory();
    },{signal});
    retry.addEventListener('click',()=>{
      start();
      current.play().catch(()=>{});
    },{signal});
    host.querySelector('[data-adventure="read"]').addEventListener('click',()=>{
      current.pause();
      showStory({announce:true});
    },{signal});
    start();
    if (play) current.play().catch(()=>{});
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
