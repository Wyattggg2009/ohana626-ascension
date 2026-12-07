import { eventFilms, sceneFilm } from './event-films.js';
import { clipPoster, storyFilmUrl } from './film-story.js';
import { html } from './ui.js';

const themeFilms = {
  signal:'bridge', facility:'courtyard', alarm:'portal', amber:'courtyard',
  cyan:'grotto', indigo:'observatory', collapse:'portal', void:'observatory',
  frost:'grotto', aurora:'lookout', blackout:'lookout'
};

export function cutFor(scene,branch,preferred=false) {
  if (scene.kind==='end') return branch?.ending ? branch : {film:'lookout'};
  const route = branch?.film ? {film:branch.film} : null;
  if (preferred && route) return route;
  const authored=sceneFilm(scene.world);
  if (authored) return {film:authored};
  return {film:themeFilms[scene.theme] ?? route?.film ?? 'bridge'};
}

export function cutMarkup(cut,paused=false) {
  const name = cut.title ?? eventFilms[cut.film];
  return `<div class="ev-scene-video" ${paused?'inert':''}>
    <video data-scene-video controls playsinline preload="none" muted
      aria-label="${html(name)}" poster="${clipPoster(cut.film)}" src="${storyFilmUrl(cut)}"></video>
    <p role="status" data-cut-status></p>
    <button type="button" class="ev-button ev-secondary" data-run="retry-cut" hidden>Retry clip</button>
  </div>`;
}

export function pathMarkup(choice) {
  if (!choice) return '';
  return `<section class="ev-path-choice" aria-label="Choose your path">
    <h2>Choose your path</h2>
    <p>${html(choice.story)}</p>
    <div class="ev-actions">${choice.choices.map(option=>`<button class="ev-button ev-primary" type="button"
      data-run="choose-film-path" data-next="${option.next}">${html(option.label)}</button>`).join('')}</div>
  </section>`;
}
