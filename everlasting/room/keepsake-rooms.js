import { html } from '../ui.js';
import { action } from './view.js';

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

export function wingMarkup(chapter, ids, visited) {
  const intro = chapter.roomIntro;
  return '<article class="er-keepsake er-memory-wing"><header class="er-wing-heading">' +
    '<p class="er-micro">OHANA-626 · FINAL TRANSMISSION</p>' + title(intro.title) + '<p>' + html(intro.text) + '</p>' +
    '<div class="er-wing-archive">' + button('Read Wyatt’s letter', 'letter') +
    button('Open the memory cards', 'memories') + '</div>' + voice(intro.narration, 'Hear George’s welcome') + '</header>' +
    '<div class="er-wing-grid" aria-label="Memory rooms">' + ids.map(id => {
      const room = chapter.rooms[id];
      return '<button type="button" class="er-wing-door" data-room="' + id + '" data-er="keepsake-page"' +
        ' data-value="room-' + id + '" aria-label="' + html(room.title) + '">' + picture(id) +
        '<span class="er-wing-door-copy"><strong>' + html(room.title) + '</strong><span>' +
        html(room.description || rooms[id].label) + '</span>' +
        (visited.has(id) ? '<small>Visited</small>' : '') + '</span></button>';
    }).join('') + '</div>' +
    '<div class="er-actions">' + (chapter.roomAfterword?.title ? button('George’s final transmission', 'afterword') : '') +
    action('Return to the archive', 'archive') + '</div></article>';
}

function instrument(id, index) {
  const value = rooms[id].display?.[index];
  if (id === 'line' || id === 'office') return '<span class="er-wing-instrument" data-er-wing-instrument>' + html(value || '') + '</span>';
  if (id === 'studio') return '<span class="er-wing-planet"></span>';
  if (id === 'envelope') return '<span class="er-wing-wax">626</span>';
  return '';
}

export function wingRoomMarkup(id, room, selectedIndex = -1) {
  const objects = roomObjects(room);
  const selected = objects[selectedIndex];
  return '<article class="er-keepsake er-wing-room" data-er-wing-room data-room="' + id + '" data-choice="' + selectedIndex + '">' +
    '<nav class="er-wing-archive" aria-label="Finale room navigation">' +
    button('All memory rooms', 'wing') + button('Read Wyatt’s letter', 'letter') + '</nav>' +
    '<div class="er-wing-photo" aria-hidden="true">' + picture(id, true) + instrument(id, selectedIndex) + '</div>' +
    '<div class="er-finale-copy er-wing-copy"><p class="er-micro">' + html(rooms[id].label) + '</p>' + title(room.title) +
    '<p>' + html(room.description || '') + '</p>' +
    '<fieldset class="er-wing-props"><legend>' + html(rooms[id].control) + '</legend><div>' +
    objects.map((item, index) => action(item.label, 'keepsake-room-prop',
      'data-index="' + index + '" aria-pressed="' + (index === selectedIndex) + '"')).join('') +
    '</div></fieldset><section class="er-wing-reveal" data-er-wing-reveal aria-live="polite"' + (selected ? '' : ' hidden') + '>' +
    '<h4>' + html(selected?.title || '') + '</h4><p>' + html(selected?.text || '') + '</p>' +
    '<blockquote' + (selected?.narration ? '' : ' hidden') + '>' + html(selected?.narration || '') + '</blockquote></section>' +
    (id === 'envelope' ? '<div class="er-actions">' + button('See the next chapter', 'next', true) + '</div>' : '') +
    voice(room.narration) + '</div></article>';
}

export function selectWingProp(container, id, index, item) {
  container.dataset.choice = String(index);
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
  reveal.hidden = false;
}
