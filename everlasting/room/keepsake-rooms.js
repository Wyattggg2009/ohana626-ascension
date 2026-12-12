import { html } from '../ui.js';
import { action } from './view.js';
import { changePropPlate, propPlate } from './scene-props.js?v=1';

const rooms = {
  hello: { label: 'September afternoon', control: 'Explore the table' },
  line: { label: 'Long-distance line', control: 'Choose a line', display: ['DIAL TONE', '16:00:00', 'CONNECTED'] },
  studio: { label: 'Paint worktable', control: 'Choose a paint' },
  baskets: { label: 'First gifts', control: 'Explore the baskets' },
  office: { label: 'Department hearing', control: 'Submit a response', display: ['NUHU', 'YAYU', 'RECEIVED'] },
  envelope: { label: 'Last transmission', control: 'At the writing desk' },
};

const button = (label, page, accent = false) => action(label, 'keepsake-page',
  'data-value="' + html(page) + '"', accent ? 'er-button--accent' : '');
const picture = (id, eager = false) => '<img src="' +
  new URL('../world-assets/keepsake/' + id + '.webp', import.meta.url).href +
  '" alt="" width="512" height="512" loading="' + (eager ? 'eager' : 'lazy') + '" decoding="async">';
const title = text => '<h3 tabindex="-1" data-er-keepsake-heading>' + html(text) + '</h3>';
const voice = (cue, label = 'Hear George') => typeof cue === 'string' && cue.trim()
  ? '<div class="er-wing-voice">' + action(label, 'keepsake-room-voice') +
    action('Stop George', 'keepsake-room-silence') +
    '<p data-er-voice-status role="status"></p></div><details class="er-wing-transcript">' +
    '<summary>Read George’s narration</summary><p>' + html(cue) + '</p></details>'
  : '';

export function wingRooms(chapter) {
  if (chapter?.version !== 3 || typeof chapter.roomIntro?.title !== 'string') return [];
  return Object.keys(rooms).filter(id => typeof chapter.rooms?.[id]?.title === 'string');
}

export function roomObjects(room) {
  return Array.isArray(room.objects) ? room.objects.filter(item =>
    typeof item?.label === 'string' && typeof item.title === 'string' && typeof item.text === 'string') : [];
}

const routeMarks = {
  hello: [29, 64, 'M-5 1Q-9-7-3-5L0-2L3-5Q9-7 5 1L0 6Z'],
  line: [86, 36, 'M-7 0H-4L-2-5L1 5L3-2L5 0H7'],
  studio: [144, 53, 'M4 0A4 4 0 1 1-4 0A4 4 0 1 1 4 0 M-7 4Q0 3 7-4'],
  baskets: [202, 27, 'M-6-1H6L4 5H-4Z M-3-1Q0-8 3-1'],
  office: [263, 52, 'M-6-4H6V3H0L-4 6V3H-6Z M-3-1H3'],
  envelope: [329, 32, 'M-6-4H6V4H-6Z M-6-4L0 1L6-4']
};

function signalMap(ids, visited) {
  const known = ids.filter(id => Object.hasOwn(routeMarks, id));
  const count = known.filter(id => visited.has(id)).length;
  const links = known.slice(1).map((id, i) => {
    const from = known[i];
    const [x1, y1] = routeMarks[from];
    const [x2, y2] = routeMarks[id];
    return '<path class="er-signal-link" data-ink="' + (visited.has(from) && visited.has(id)) +
      '" d="M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + '"/>';
  }).join('');
  const nodes = known.map(id => {
    const [x, y, icon] = routeMarks[id];
    return '<g class="er-signal-stamp" data-stamp="' + id + '" data-ink="' + visited.has(id) +
      '" transform="translate(' + x + ' ' + y + ')"><circle r="13"/><path d="' + icon + '"/></g>';
  }).join('');
  return '<aside class="er-signal-map" aria-label="Memory passport"><div class="er-signal-copy">' +
    '<p class="er-micro">OHANA-626 / MEMORY PASSPORT</p><p><strong>' + count + ' of ' + known.length +
    ' rooms stamped</strong><span>Explore in any order.' +
    (known.includes('envelope') ? ' The envelope is here when you’re ready.' : '') + '</span></p></div>' +
    '<svg viewBox="0 0 358 88" aria-hidden="true" focusable="false">' + links + nodes + '</svg></aside>';
}

function paperHandoff(isPreview) {
  return '<section class="er-paper-handoff" data-er-final-handoff aria-labelledby="er-paper-title">' +
    '<span class="er-paper-stamp" aria-hidden="true">626</span><div><p class="er-micro">' +
    (isPreview ? 'DIRECTOR REHEARSAL / PAPER ENVELOPE CUE' : 'ITEM FOUND / OUTSIDE THE STORYBOOK') +
    '</p><h4 id="er-paper-title">Open the envelope marked FOR BUNNY ONLY.</h4>' +
    '<p>No envelope yet? You can still explore the desk and see the next chapter.</p></div></section>';
}

export function wingMarkup(chapter, ids, visited) {
  const intro = chapter.roomIntro;
  return '<article class="er-keepsake er-memory-wing"><header class="er-wing-heading">' +
    '<p class="er-micro">OHANA-626 · FINAL TRANSMISSION</p>' + title(intro.title) + '<p>' + html(intro.text) + '</p>' +
    '<div class="er-wing-start">' + (ids[0] ? button('Start with the first memory', 'room-' + ids[0], true) : '') +
    '</div></header>' +
    '<div class="er-wing-grid" aria-label="Memory rooms">' + ids.map(id => {
      const room = chapter.rooms[id];
      return '<button type="button" class="er-wing-door" data-room="' + id + '" data-er="keepsake-page"' +
        ' data-value="room-' + id + '" aria-label="' + html(room.title) + '">' + picture(id) +
        '<span class="er-wing-door-copy"><strong>' + html(room.title) + '</strong><span>' +
        html(room.description || rooms[id].label) + '</span>' +
        (visited.has(id) ? '<small>Visited</small>' : '') + '</span></button>';
    }).join('') + '</div>' +
    '<footer class="er-wing-extras">' + signalMap(ids, visited) + voice(intro.narration, 'Hear George’s welcome') +
    '<div class="er-wing-archive" aria-label="Other memories">' + button('Read Wyatt’s letter', 'letter') +
    button('Open the memory cards', 'memories') +
    (chapter.roomAfterword?.title ? button('George’s final transmission', 'afterword') : '') +
    action('Return to the archive', 'archive') + '</div></footer></article>';
}

function instrument(id, index) {
  const value = rooms[id].display?.[index];
  if (id === 'line' || id === 'office') return '<span class="er-wing-instrument" data-er-wing-instrument>' + html(value || '') + '</span>';
  if (id === 'studio') return '<span class="er-wing-planet"></span>';
  if (id === 'envelope') return '<span class="er-wing-wax">626</span>';
  return '';
}

export function wingRoomMarkup(id, room, selectedIndex = -1, { handoff = false, preview = false, nextRoom = '' } = {}) {
  const objects = roomObjects(room);
  const selected = objects[selectedIndex];
  return '<article class="er-keepsake er-wing-room" data-er-wing-room data-room="' + id + '" data-choice="' + selectedIndex + '">' +
    '<div class="er-wing-photo" aria-hidden="true">' + picture(id, true) + instrument(id, selectedIndex) + propPlate(id, selectedIndex) + '</div>' +
    '<div class="er-finale-copy er-wing-copy"><p class="er-micro">' + html(rooms[id].label) + '</p>' + title(room.title) +
    '<p>' + html(room.description || '') + '</p>' + (id === 'envelope' && handoff ? paperHandoff(preview) : '') +
    '<fieldset class="er-wing-props"><legend>' + html(rooms[id].control) + '</legend><div>' +
    objects.map((item, index) => action(item.label, 'keepsake-room-prop',
      'data-index="' + index + '" aria-pressed="' + (index === selectedIndex) + '"')).join('') +
    '</div></fieldset><section class="er-wing-reveal" data-er-wing-reveal aria-live="polite"' + (selected ? '' : ' hidden') + '>' +
    '<h4>' + html(selected?.title || '') + '</h4><p>' + html(selected?.text || '') + '</p>' +
    '<blockquote' + (selected?.narration ? '' : ' hidden') + '>' + html(selected?.narration || '') + '</blockquote>' +
    '<div data-er-prop-replay' + (selected?.narration ? '' : ' hidden') + '>' +
    action('Replay George’s prop line', 'keepsake-prop-voice') + '</div></section>' +
    (id === 'envelope' ? '<div class="er-actions">' + button('See the next chapter', 'next', true) + '</div>' : '') +
    (nextRoom ? '<div class="er-actions er-wing-next">' + button('Next memory room', 'room-' + nextRoom, true) + '</div>' : '') +
    voice(room.narration) + '<nav class="er-wing-archive" aria-label="Finale room navigation">' +
    button('All memory rooms', 'wing') + button('Read Wyatt’s letter', 'letter') + '</nav></div></article>';
}

export function selectWingProp(container, id, index, item) {
  container.dataset.choice = String(index);
  changePropPlate(container, id, index);
  for (const control of container.querySelectorAll('[data-er="keepsake-room-prop"]')) {
    control.setAttribute('aria-pressed', String(Number(control.dataset.index) === index));
  }
  const indicator = container.querySelector('[data-er-wing-instrument]');
  if (indicator) indicator.textContent = rooms[id].display[index] || '';
  const reveal = container.querySelector('[data-er-wing-reveal]');
  reveal.querySelector('h4').textContent = item.title;
  reveal.querySelector('p').textContent = item.text;
  const caption = reveal.querySelector('blockquote');
  caption.textContent = item.narration || '';
  caption.hidden = !item.narration;
  reveal.querySelector('[data-er-prop-replay]').hidden = !item.narration;
  reveal.hidden = false;
}
