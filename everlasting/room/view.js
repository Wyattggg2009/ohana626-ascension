import { html } from '../ui.js';
import { classificationLabels, numbered, TOTAL_ENDINGS, OPTIONAL_ENDINGS, hintFor } from './engine.js?v=hintmaster1';

export const gear = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" aria-hidden="true"><path d="M10 3h4l.5 2.5 1.8 1 2.5-.7 2 3.4-1.8 1.8v2l1.8 1.8-2 3.4-2.5-.7-1.8 1-.5 2.5h-4l-.5-2.5-1.8-1-2.5.7-2-3.4L5 13v-2L3.2 9.2l2-3.4 2.5.7 1.8-1z"/><circle cx="12" cy="12" r="3"/></svg>';
const photograph = '<svg viewBox="0 0 108 82" aria-hidden="true"><defs><linearGradient id="er-photo-sky" x2="0" y2="1"><stop stop-color="#a4986e"/><stop offset="1" stop-color="#534f37"/></linearGradient></defs><rect width="108" height="82" fill="url(#er-photo-sky)"/><circle cx="74" cy="18" r="10" fill="#cebb87"/><path d="M0 59l15-11 12 7 18-28 13 21 16-7 18 12 16-8v37H0z" fill="#4f573e"/><path d="M0 66l24-9 17 5 15 5 15-7 38 3v19H0z" fill="#343d30"/><path d="M54 51l5 19m6-20-1 19m-8-19h9" fill="none" stroke="#242b23" stroke-width="2"/><circle cx="56" cy="46" r="3" fill="#242b23"/><circle cx="64" cy="45" r="3" fill="#242b23"/></svg>';

// All gameplay actions are keyboard-accessible native controls styled as in-world objects.
const objectTypes = {
  close:'handle', service:'handle', archive:'folder', replay:'file', memories:'folder',
  'final-replay':'cassette', 'final-gift':'envelope', 'final-scene':'paper',
  'voice-opening':'cassette', 'voice-test':'cassette', 'voice-ending':'cassette',
  personal:'cassette', certificate:'paper', tune:'switch', commit:'switch',
  reset:'switch', fullscreen:'switch', rotate:'detent', load:'switch'
};
export const action = (label, id, attr = '', style = '') => {
  const kind = objectTypes[id];
  return '<button type="button" class="er-button ' + style + (kind ? ' er-object-control er-control--' + kind : '') + '" data-er="' + html(id) + '" ' + attr + '>' +
    (kind ? '<span class="er-control-art" aria-hidden="true"><i></i><i></i><i></i></span><span class="er-control-label">' + html(label) + '</span>' : html(label)) + '</button>';
};
export const labelled = (name, body) => '<label class="er-field"><span>' + html(name) + '</span>' + body + '</label>';

// The final relay does not require every optional discovery. Preserve all other private letter copy.
export function finaleLetter(text) {
  if (typeof text !== 'string') return '';
  return text.replace(/\bYou made it through them all,\s+Bunny\./i, 'You found your way to the final transmission, Bunny.');
}

export function shell(preview) {
  return `<main class="er er--boot" aria-label="Project Everlasting control room">
    <div class="er-scenery">
      <header class="er-rail er-cinema-rail"><div class="er-brand"><span class="er-brand-mark" aria-hidden="true">✿</span><span><strong>OHANA-626</strong><small>// EVERLASTING PREMIERE</small></span></div><nav class="er-cinema-nav" aria-label="Facility navigation"><button type="button" data-er="close" aria-current="page">Command</button><button type="button" data-er="service" data-er-destinations disabled aria-label="Access chambers">Chambers <small data-er-access>LOCKED</small></button><button type="button" data-er="archive" aria-label="Open record archive">Endings</button></nav><span class="er-rail-right"><span>${preview ? 'DIRECTOR / REHEARSAL' : 'BUNNY / FACILITY 626'}<small>THE FINAL TRANSMISSION</small></span></span></header>
      <p class="er-landscape-hint">↻ Turn your phone sideways for a wider console.</p>
      <div class="er-light-fixture" aria-hidden="true"><div class="er-tube"></div></div>
      <div class="er-station">
        <div class="er-aside">
          <button type="button" class="er-sign" data-er="inspect" data-source="plate" aria-label="Inspect the warning poster"><span class="er-sign-inner"><span class="er-sign-mark" aria-hidden="true">!</span><b>NO UNAUTHORISED<br>CONTACT</b><span>Operational notice 626</span></span></button>
          <button type="button" class="er-vent" data-er="inspect" data-source="vent" aria-label="Inspect the ventilation grate"><span></span><span></span><span></span><span></span><span></span></button>
        </div>
        <section class="er-console" aria-label="Main control console">
          <div class="er-console-top"><span class="er-badge">CONTROL UNIT <em>MK–626</em></span><button type="button" class="er-gear" data-er="settings" aria-label="Settings">${gear}</button></div>
          <div class="er-instruments">
            <div class="er-crt">
              <div class="er-screen" data-er-screen><canvas class="er-monitor-feed" data-er-monitor width="640" height="360" role="img" aria-label="Facility monitor"></canvas>
                <div class="er-screen-kicker" data-er-kicker>OHANA INDUSTRIES / FACILITY 626</div>
                <h1 data-er-heading>Please do not<br>touch anything.</h1>
                <p class="er-readout" data-er-readout>PROJECT EVERLASTING<br>SYSTEM STATUS: QUESTIONABLE<br>OPERATOR: BELLA / DIRECTOR: WYATT</p>
              </div>
              <div class="er-monitor-edge"><span>PHOSPHOR TERMINAL / TYPE 06</span><button type="button" data-er="inspect" data-source="monitor" aria-label="Inspect monitor corner">SER</button></div>
            </div>
            <div class="er-right-deck">
              <div class="er-button-well"><small>PRIMARY INPUT</small><div class="er-red-base"><button type="button" class="er-red" data-er="red" aria-label="Press the red button"></button></div><small>ACTIVATE / MANUAL</small></div>
              <div class="er-right-tools"><button type="button" class="er-speaker" data-er="inspect" data-source="speaker" aria-label="Inspect the speaker"><span aria-hidden="true"></span></button><button type="button" class="er-alarm" data-er="inspect" data-source="light" aria-label="Inspect the emergency light"><span aria-hidden="true"></span></button></div>
            </div>
          </div>
          <div class="er-console-bottom">
            <button type="button" class="er-drawer" data-er="inspect" data-source="drawer"><span>Maintenance drawer</span><b aria-hidden="true"></b></button>
            <div class="er-hatch" data-er-hatch><span>Service hatch</span><div class="er-screws"><button type="button" class="er-screw" data-er="inspect" data-source="screw" aria-label="Inspect service fastener"><i aria-hidden="true"></i></button><button type="button" class="er-screw" data-er="inspect" data-source="screw" aria-label="Inspect second fastener"><i aria-hidden="true"></i></button></div>${action('Open', 'service', 'data-er-service hidden')}</div>
          </div>
        </section>
        <div class="er-aside">
          <button type="button" class="er-clock" data-er="inspect" data-source="clock" aria-label="Inspect the clock"><b aria-hidden="true">12</b><b aria-hidden="true">6</b><i aria-hidden="true"></i><i aria-hidden="true"></i></button>
          <button type="button" class="er-photo" data-er="inspect" data-source="photo" aria-label="Inspect the pinned photograph">${photograph}<small>FIELD PHOTO</small></button>
        </div>
      </div>
      <footer class="er-footer">
        ${action('Record archive', 'archive', '', 'er-archive-link')}
        <p class="er-caption" data-er-caption role="status"></p>
        <span class="er-chips"><small>ENDINGS DISCOVERED</small><b data-er-count>000</b> / ${TOTAL_ENDINGS}<br><span data-er-save>Local archive</span></span>
      </footer>
    </div>
    <section class="er-layer er-game-scene" data-er-scene hidden aria-labelledby="er-layer-title">
      <header class="er-layer-head er-cinema-scene-rail"><div class="er-scene-identity"><small>OHANA-626 // EVERLASTING</small><h2 id="er-layer-title" tabindex="-1"></h2></div><nav class="er-scene-nav" aria-label="Scene navigation"><button type="button" data-er="service" data-er-scene-destinations disabled aria-label="Return to destinations">Chambers</button><button type="button" data-er="archive" aria-label="Open ending records">Endings</button><button type="button" data-er="settings" aria-label="Scene settings">Settings</button></nav>${action('← Back to room', 'close', 'aria-label="Close panel"', 'er-close')}</header>
      <section class="er-layer-body" data-er-body></section><p class="er-caption er-modal-caption" data-er-layer-caption role="status"></p>
    </section>
  </main>`;
}

const dateFormat = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'America/New_York' });
const recordedOn = value => Number.isFinite(Date.parse(value)) ? dateFormat.format(Date.parse(value)) : value;

export function archiveMarkup(registry, found, completed, { category, sort, search, hint }) {
  const entries = registry.filter(e => Object.hasOwn(found, e.id)
    && (category === 'all' || e.category === category) && (e.title + ' ' + numbered(e.number)).toLowerCase().includes(search.toLowerCase()));
  if (sort === 'recent') entries.sort((a, b) => found[b.id].localeCompare(found[a.id]));
  if (sort === 'title') entries.sort((a, b) => a.title.localeCompare(b.title));
  const total = Object.keys(found).length + Number(completed);
  const matches = new Set(entries.map(e => e.id));
  const first = registry.find(e => e.id === hint && !Object.hasOwn(found, e.id)) ?? registry.find(e => !Object.hasOwn(found, e.id));
  const grid = Array.from({ length: OPTIONAL_ENDINGS }, (_, i) => {
    const record = registry[i];
    if (!record) return '<li data-unwritten></li>';
    const unlocked = Object.hasOwn(found, record.id);
    return '<li ' + (unlocked ? 'data-found' : '') + (unlocked && !matches.has(record.id) ? ' data-hidden' : '') + ' title="' + html(unlocked ? record.title : 'Record ' + numbered(i + 1)) + '">' + (unlocked ? '<button type="button" data-er="replay" data-record="' + html(record.id) + '" aria-label="Open record ' + numbered(i+1) + '"></button>' : '') + '</li>';
  }).join('');
  const options = Object.entries(classificationLabels).filter(([key]) => registry.some(e => e.category === key && Object.hasOwn(found, e.id)));
  return `<p><b>${total} / ${TOTAL_ENDINGS}</b> records · ${(total / TOTAL_ENDINGS * 100).toFixed(1)}%</p>
  <ol class="er-grid" aria-label="Physical record index">${grid}</ol>
  <section class="er-classified"><p class="er-micro">RECORD 626</p>${completed ? action('Replay final transmission', 'final-replay') : '<b>CLASSIFIED</b>'}</section>
  ${total === TOTAL_ENDINGS ? action('Download completion certificate', 'certificate') : ''}
  <div class="er-actions">${labelled('Filter ', '<select data-er-archive="category"><option value="all">Discovered records</option>' + options.map(([key, label]) => '<option value="' + key + '" ' + (category === key ? 'selected' : '') + '>' + html(label) + '</option>').join('') + '</select>')}
  ${labelled('Sort ', '<select data-er-archive="sort"><option value="number">Record number</option><option value="recent" ' + (sort === 'recent' ? 'selected' : '') + '>Most recent</option><option value="title" ' + (sort === 'title' ? 'selected' : '') + '>Title</option></select>')}
  <label>Search <input data-er-archive="search" type="search" value="${html(search)}" placeholder="Title or record number"></label></div>
  <ul class="er-archive-list">${entries.map(e => '<li>' + action(numbered(e.number) + ' · ' + e.title, 'replay', 'data-record="' + html(e.id) + '"') + '<small>' + html(classificationLabels[e.category] + ' · ' + e.difficulty + ' · ' + recordedOn(found[e.id])) + '</small></li>').join('')}</ul>
  ${!entries.length ? '<p>No discovered records match.</p>' : ''}
  ${first ? `<details><summary>Optional field clue</summary>${labelled('Record number', '<select data-er-archive="hint">' + registry.filter(e => !Object.hasOwn(found, e.id)).map(e => '<option value="' + html(e.id) + '" ' + (e.id === first.id ? 'selected' : '') + '>' + numbered(e.number) + '</option>').join('') + '</select>')}<p>${html(hintFor(first))}</p></details>` : ''}`;
}

export function certificate(registry, found, complete) {
  if (!complete || registry.length !== OPTIONAL_ENDINGS || !registry.every(e => Object.hasOwn(found, e.id))) return;
  const date = dateFormat.format(new Date());
  const url = URL.createObjectURL(new Blob([`OHANA INDUSTRIES / FACILITY 626\nPROJECT EVERLASTING\n\nCertificate of completion\nBella discovered all 626 records.\nVerified ${date}.\n`], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = 'ohana-626-certificate.txt'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
