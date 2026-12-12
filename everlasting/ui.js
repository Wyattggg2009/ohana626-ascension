export const html = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

// The private player vault is the actual gate. This is the matching public schedule.
export const launchDefault = '2026-12-12T03:30:00Z';
export const premiereDayStart = Date.parse('2026-12-11T05:00:00Z');
export const premiereDate = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York', month: 'long', day: 'numeric'
}).format(new Date(launchDefault));
export const easternTime = timestamp => new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York', month: 'long', day: 'numeric', year: 'numeric',
  hour: 'numeric', minute: '2-digit', timeZoneName: 'short'
}).format(new Date(timestamp));

export const difficulties = ['Very Easy', 'Easy', 'Medium', 'Hard', 'Extreme / Impossible'];
export const qualities = ['Low', 'Medium', 'High', 'Cinematic'];
export const icon = symbol => '<span aria-hidden="true" class="ev-icon">' + symbol + '</span>';

export function preferences() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const low = reduced || (navigator.deviceMemory ?? 8) <= 4 || (navigator.hardwareConcurrency ?? 8) <= 4;
  const defaults = { quality: low ? 'Low' : 'High', reduced, music: 0.35, effects: 0.5, voice: 0.8, narration: false, autoCaptions: true, cinema3d: true };
  try {
    const saved = JSON.parse(localStorage.getItem('everlasting-preferences'));
    return { ...defaults, ...saved };
  } catch {
    return defaults;
  }
}

export function savePreferences(settings) {
  try { localStorage.setItem('everlasting-preferences', JSON.stringify(settings)); } catch {}
}

export function stationHeader(link, label, readiness = true, signOut = false) {
  return `<header class="ev-header">
    <a href="#/everlasting" class="ev-brand"><span class="ev-mark" aria-hidden="true"><i></i></span>
      <span><strong>OHANA<span class="ev-brand-accent">–626</span></strong><small>PROJECT EVERLASTING</small></span>
    </a>
    <div class="ev-header-center"><span></span> FEDERATION NETWORK <span></span></div>
    <div class="ev-top-actions">${readiness ? '<button type="button" class="ev-top-link" data-ev="readiness">Readiness</button>' : ''}
      <a class="ev-button ev-button-small ev-secondary" href="${html(link)}">${html(label)} <span aria-hidden="true">↗</span></a>${signOut ? '<button type="button" class="ev-button ev-button-small ev-secondary" data-act="logout">Sign out</button>' : ''}</div>
  </header>`;
}

export function settingsPanel(settings, forceLow, participation) {
  return `<div class="ev-settings" id="ev-settings" hidden>
    <h3>Playback settings</h3>
    <label for="ev-quality">Graphics quality</label>
    <select id="ev-quality" data-pref="quality" ${forceLow ? 'disabled' : ''}>
      ${qualities.map(level => `<option ${level === (forceLow ? 'Low' : settings.quality) ? 'selected' : ''}>${level}</option>`).join('')}
    </select>
    <label class="ev-check"><input type="checkbox" data-pref="reduced" ${settings.reduced ? 'checked' : ''}> Reduce motion and effects</label>
    <label class="ev-check"><input type="checkbox" data-pref="cinema3d" ${settings.cinema3d && !forceLow ? 'checked' : ''} ${forceLow ? 'disabled' : ''}> Use 3D scenes when supported</label>
    <label class="ev-check"><input type="checkbox" data-pref="autoCaptions" ${settings.autoCaptions ? 'checked' : ''}> Advance dialogue captions at reading pace</label>
    <label class="ev-check"><input type="checkbox" data-pref="narration" ${settings.narration ? 'checked' : ''}> Narrate captions using an available local voice</label>
    ${participation ? `<fieldset><legend>Live participation</legend>
      <label class="ev-check"><input type="checkbox" data-participation="share" ${participation.share ? 'checked' : ''}> Share my gameplay and connection status with the Director</label>
      <label class="ev-check"><input type="checkbox" data-participation="standalone" ${participation.standalone ? 'checked' : ''}> Play in standalone mode</label>
    </fieldset>` : ''}
    ${['music', 'effects', 'voice'].map(name => `<label class="ev-volume">${name}
      <input type="range" min="0" max="1" step=".05" value="${settings[name]}" data-pref="${name}"></label>`).join('')}
  </div>`;
}
