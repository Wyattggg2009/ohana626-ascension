import { eventFilms, sceneFilm } from './event-films.js';
import { adventureScenes, clipPoster, playableFilmUrl, originalFilmUrl } from './film-story.js?v=narrator-3';
import { html } from './ui.js';
import { storyArt,narrationControls } from './story-voice.js?v=storybook-1';

const themeFilms = {
  signal:'bridge', facility:'courtyard', alarm:'portal', amber:'courtyard',
  cyan:'grotto', indigo:'observatory', collapse:'portal', void:'observatory',
  frost:'grotto', aurora:'lookout', blackout:'lookout'
};

export function cutFor(scene,branch,preferred=false) {
  if (scene.kind==='end') return branch?.ending ? branch : adventureScenes.lookout;
  const route = branch?.film ? (branch.ending ? adventureScenes[branch.film] : branch) : null;
  if (preferred && route) return route;
  const authored=sceneFilm(scene.world);
  if (authored) return adventureScenes[authored];
  return adventureScenes[themeFilms[scene.theme] ?? route?.film ?? 'bridge'];
}

export function cutMarkup(cut,paused=false) {
  return `<section class="ev-story-interlude" ${paused?'inert':''}>${storyArt(cut)}<p>${html(cut.story)}</p><p class="ev-comic-quip">${html(cut.quip??'')}</p>${narrationControls('data-run')}</section>`;
}

export function pathMarkup(choice) {
  if (!choice) return '';
  return `<section class="ev-path-choice" aria-label="Choose the next scene">
    <h2>Choose your path</h2>
    <p>${html(choice.story)}</p>
    <div class="ev-actions">${choice.choices.map(option=>`<button class="ev-button ev-primary" type="button"
      data-run="choose-film-path" data-next="${option.next}">${html(option.label)}</button>`).join('')}</div>
  </section>`;
}
