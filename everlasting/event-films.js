import { html } from './ui.js';

export const eventFilms = {
  bridge:'Signal Bridge',
  portal:'Through the Gate',
  lookout:'Valley of Light',
  courtyard:'The Lantern Court',
  grotto:'Tideglass Grotto',
  observatory:'Farline Observatory'
};

export function sceneFilm(world) {
  if (!world) return undefined;
  if (world.location === 'grotto' || world.location === 'observatory') return world.location;
  if (world.mode === 'crossing') return 'portal';
  if (world.location === 'bridge') return 'bridge';
  if (world.location === 'valley') return 'lookout';
  if (world.mode === 'courtyard') return 'courtyard';
  return undefined;
}

export function filmUrl(id, quality) {
  if (typeof id !== 'string' || !Object.hasOwn(eventFilms,id)) return null;
  return new URL('./world-assets/films/' + id + (quality === '4k' ? '' : '-light') + '.mp4',import.meta.url).href;
}

export function showFilm(host, id, onClose) {
  const dialog = document.createElement('dialog');
  dialog.className = 'ev-film-player';
  dialog.setAttribute('aria-labelledby','ev-film-title');
  dialog.innerHTML = `<div class="ev-film-player-head">
    <h2 id="ev-film-title">${html(eventFilms[id])}</h2>
    <button type="button" class="ev-button ev-secondary" autofocus>Return to scene</button>
  </div>
  <video controls playsinline preload="metadata" aria-label="${html(eventFilms[id])} cinematic"></video>
  <div class="ev-film-player-options">
    <label>Video quality <select>
      <option value="720p">720p</option><option value="4k">4K UHD</option>
    </select></label>
    <p role="status"></p>
  </div>`;
  dialog.querySelector('button').addEventListener('click',()=>dialog.close());
  const video = dialog.querySelector('video');
  const quality = dialog.querySelector('select');
  const status = dialog.querySelector('[role="status"]');
  video.defaultMuted = false;
  video.muted = false;
  // Assign only the requested stream when the player opens the film.
  video.src = filmUrl(id,quality.value);
  quality.addEventListener('change',()=>{
    const time = video.currentTime;
    const playing = !video.paused;
    status.textContent = '';
    video.addEventListener('loadedmetadata',()=>{
      if (time > 0 && time < video.duration) video.currentTime = time;
      if (playing) video.play().catch(()=>{});
    },{once:true});
    video.src = filmUrl(id,quality.value);
  });
  video.addEventListener('error',()=>{
    status.textContent = 'Video could not load. Try 720p or return to the scene.';
  });
  dialog.addEventListener('close',()=>{
    video.pause();
    video.removeAttribute('src');
    video.load();
    dialog.remove();
    onClose();
  },{once:true});
  host.append(dialog);
  dialog.showModal();
  video.play().catch(()=>{status.textContent='Tap the video play button to start.';});
  return dialog;
}
