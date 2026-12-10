import { html } from '../ui.js';
import { action } from './view.js';

const motifs = { hello: '✦', hug: '♡', call: '◌', bunny: '❀', planet: '⊙', joke: '✧', gift: '◇', green: '✿' };
const paragraph = text => typeof text === 'string' && text.trim() ? '<p>' + html(text) + '</p>' : '';
const paragraphs = text => typeof text === 'string' ? text.split(/\n\s*\n/).map(paragraph).join('') : '';
const heading = text => '<h3 tabindex="-1" data-er-keepsake-heading>' + html(text) + '</h3>';
const go = (label, page, accent = false) =>
  action(label, 'keepsake-page', 'data-value="' + page + '"', accent ? 'er-button--accent' : '');
const actions = (...buttons) => '<div class="er-actions">' + buttons.join('') + '</div>';
const entries = value => Array.isArray(value) ? value.filter(item =>
  typeof item?.title === 'string' && typeof item.text === 'string') : [];
const symbol = motif => '<span aria-hidden="true">' + (Object.hasOwn(motifs, motif) ? motifs[motif] : '✦') + '</span>';
const cardNumber = index => 'data-memory-index="' + index + '"';

export const georgeOuttake = [
  'Several questionable engineering decisions.',
  'The button has filed a formal complaint.',
  'Wyatt, I would like to formally resign.'
];

export const keepsakePages = ['letter', 'timeline', 'memories', 'outtake', 'envelope', 'next', 'note', 'afterword'];

const georgePageNames = new Set(['letter', 'timeline', 'memories', 'next']);

export function keepsakePageCue(chapter, page) {
  if (!georgePageNames.has(page) || !Object.hasOwn(chapter?.pageNarration || {}, page)) return '';
  const cue = chapter.pageNarration[page];
  return typeof cue === 'string' ? cue.trim() : '';
}

export function keepsakePageVoice(chapter, page) {
  const cue = keepsakePageCue(chapter, page);
  if (!cue) return '';
  return '<aside class="er-wing-page-voice" aria-label="George’s commentary">' +
    actions(action('Hear George on this page', 'keepsake-page-voice', 'data-value="' + page + '"'),
      action('Stop George', 'keepsake-room-silence')) +
    '<p data-er-voice-status role="status"></p><details class="er-wing-transcript" open>' +
    '<summary>Read George’s commentary</summary>' + paragraph(cue) + '</details></aside>';
}

export function keepsakeChapter(gift) {
  const chapter = gift?.content?.roomKeepsake;
  return [1, 2, 3].includes(chapter?.version) && typeof chapter.title === 'string' && typeof chapter.letter === 'string'
    ? chapter : null;
}

export function keepsakeArt(chapter, page, seen) {
  if (chapter.version >= 2 && page === 'memories') {
    const cards = entries(chapter.memories);
    return '<aside class="er-memory-map" aria-labelledby="er-memory-map-title">' +
      '<h4 id="er-memory-map-title">Memory constellation</h4>' +
      '<div class="er-memory-stars">' + cards.map((card, index) =>
        '<button type="button" data-er="keepsake-signal" ' + cardNumber(index) + ' aria-label="' + html(card.title) +
        '" aria-controls="er-memory-' + index + '" data-seen="' + seen.has(index) + '">' + symbol(card.motif) + '</button>'
      ).join('') + '</div><p role="status" data-er-memory-count>' + memoryProgress(cards.length, seen.size) + '</p></aside>';
  }
  return '<div class="er-keepsake-orbit" aria-hidden="true"><span>✦</span><i></i><b>626</b><span>✧</span></div>';
}

export const memoryProgress = (total, opened) => opened + ' of ' + total + ' memories opened';

export function keepsakeMarkup(chapter, page, { originalScene, seen = new Set(), draft = '', wing = false } = {}) {
  const cards = entries(chapter.memories);
  const timeline = entries(chapter.timeline);
  const ideas = entries(chapter.next?.ideas);
  const full = chapter.version >= 2;
  const archive = action('Return to the archive', 'archive');
  if (page === 'letter') {
    return '<p class="er-micro">OHANA-626 · FINAL TRANSMISSION</p>' + heading(chapter.title) +
      paragraph(chapter.dedication) + '<div class="er-keepsake-letter">' + paragraphs(chapter.letter) + '</div>' +
      '<section class="er-keepsake-recording">' + paragraph(chapter.recordingNote) +
      '<div data-er-audio>' + action('Play Wyatt’s original recording', 'final-audio-retry') + '</div></section>' +
      actions(timeline.length ? go('Look back at our timeline', 'timeline', true) : '',
        cards.length ? go('Open the memory cards', 'memories', !timeline.length) : '',
        go('Find the green envelope', wing ? 'room-envelope' : 'envelope', !cards.length && !timeline.length),
        originalScene ? action('Original story scenes', 'final-scene', 'data-source="' + html(originalScene) + '"') : '');
  }
  if (page === 'timeline') {
    return heading(chapter.timelineTitle || 'How we got here') +
      '<ol class="er-keepsake-timeline">' + timeline.map(item =>
        '<li>' + (item.label ? '<p class="er-micro">' + html(item.label) + '</p>' : '') +
        '<h4>' + html(item.title) + '</h4>' + paragraphs(item.text) + '</li>'
      ).join('') + '</ol>' +
      actions(cards.length ? go('Open the memory cards', 'memories', true) : '',
        go('Find the green envelope', wing ? 'room-envelope' : 'envelope'), go('Back to Wyatt’s letter', 'letter'));
  }
  if (page === 'memories') {
    return heading(chapter.memoriesTitle || 'The little things') + paragraph(chapter.memoriesIntro) +
      '<div class="er-keepsake-cards">' + cards.map((card, index) =>
        '<details id="er-memory-' + index + '" ' + cardNumber(index) + ' data-seen="' + seen.has(index) + '">' +
        '<summary>' + symbol(card.motif) + html(card.title) + '</summary>' +
        (card.label ? '<p class="er-micro">' + html(card.label) + '</p>' : '') +
        paragraphs(card.text) + '</details>').join('') + '</div>' +
      actions(go('Find the green envelope', wing ? 'room-envelope' : 'envelope', true),
        chapter.outtake?.title ? go('Read George’s incident log', 'outtake') : '',
        timeline.length ? go('Back to the timeline', 'timeline') : go('Back to Wyatt’s letter', 'letter'));
  }
  if (page === 'outtake' && chapter.outtake?.title) {
    return heading(chapter.outtake.title) + '<div class="er-keepsake-letter er-george-log">' +
      paragraphs(chapter.outtake.text) + '</div>' +
      actions(action('Play George’s outtake', 'keepsake-outtake')) +
      '<p data-er-voice-status role="status"></p><details class="er-keepsake-transcript" open><summary>Read George’s transcript</summary>' +
      georgeOuttake.map(paragraph).join('') + '</details>' +
      actions(go('Back to the memories', 'memories'), go('Find the green envelope', wing ? 'room-envelope' : 'envelope', true));
  }
  if (page === 'envelope') {
    const envelope = chapter.envelope;
    const reveal = typeof envelope?.message === 'string' && envelope.message.trim()
      ? '<details class="er-keepsake-envelope-fold"><summary>Open the digital note</summary>' + paragraphs(envelope.message) + '</details>'
      : '';
    return '<section class="er-keepsake-envelope" data-er-final-handoff aria-labelledby="er-handoff-title">' +
      '<div class="er-keepsake-seal" aria-hidden="true">626</div><h3 id="er-handoff-title" tabindex="-1" data-er-keepsake-heading>' +
      html(envelope?.title || 'The green envelope') + '</h3>' + paragraphs(envelope?.text) + reveal +
      '</section>' + actions(chapter.next?.title ? go('One more page', 'next', true) : '',
        go(cards.length ? 'Back to the memories' : 'Back to Wyatt’s letter', cards.length ? 'memories' : 'letter'), archive);
  }
  if (page === 'next') {
    return heading(chapter.next?.title || 'The next chapter') + paragraphs(chapter.next?.text) +
      (ideas.length ? '<div class="er-keepsake-cards er-date-ideas">' + ideas.map(idea =>
        '<details><summary>' + html(idea.title) + '</summary>' + paragraphs(idea.text) + '</details>'
      ).join('') + '</div>' : '') +
      (chapter.closing ? '<p class="er-keepsake-closing">' + html(chapter.closing) + '</p>' : '') +
      actions(chapter.note?.title ? go('Add my own page', 'note', true) : '',
        full ? action('Download the keepsake', 'keepsake-download') : '',
        chapter.roomAfterword?.title ? go('George’s final transmission', 'afterword') : '',
        go('Back to the envelope', wing ? 'room-envelope' : 'envelope'), archive);
  }
  if (page === 'note' && chapter.note?.title) {
    return heading(chapter.note.title) + paragraphs(chapter.note.text) +
      '<label class="er-keepsake-note">Your page<textarea data-er-keepsake-note maxlength="800" rows="6">' + html(draft) +
      '</textarea></label><p>Only on this page until you close the finale. Download it to keep a copy.</p>' +
      actions(action('Download my page', 'keepsake-download-note', draft.trim() ? '' : 'disabled', 'er-button--accent'),
        go('Back to the next chapter', 'next'));
  }
  if (page === 'afterword' && chapter.roomAfterword?.title) {
    const afterword = chapter.roomAfterword;
    const beats = entries(afterword.beats);
    return heading(afterword.title) + '<div class="er-keepsake-letter">' + paragraphs(afterword.text) + '</div>' +
      (beats.length ? '<div class="er-keepsake-cards er-date-ideas">' + beats.map(beat =>
        '<details><summary>' + html(beat.title) + '</summary>' + paragraphs(beat.text) + '</details>'
      ).join('') + '</div>' : '') +
      actions(action('Hear George’s final transmission', 'keepsake-afterword-voice', '', 'er-button--accent'),
        action('Stop George', 'keepsake-room-silence')) +
      '<p data-er-voice-status role="status"></p><details class="er-keepsake-transcript" open>' +
      '<summary>Read George’s final transcript</summary>' + paragraphs(afterword.narration) + '</details>' +
      actions(go('Back to the next chapter', 'next'), archive);
  }
  return '';
}

export function keepsakeText(chapter) {
  const section = item => [item?.label, item?.title, item?.text].filter(Boolean).join('\n');
  return [chapter.title, chapter.dedication, chapter.letter,
    ...entries(chapter.timeline).map(section), ...entries(chapter.memories).map(section),
    ...Object.values(chapter.rooms || {}).flatMap(room => [room.title, ...entries(room.objects).map(section)]),
    section(chapter.outtake), section(chapter.envelope), chapter.envelope?.message,
    section(chapter.next), ...entries(chapter.next?.ideas).map(section), chapter.closing,
    section(chapter.roomAfterword), ...entries(chapter.roomAfterword?.beats).map(section), chapter.roomAfterword?.narration]
    .filter(Boolean).join('\n\n') + '\n';
}
