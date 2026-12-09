import { html } from '../ui.js';
import { action } from './view.js';

const motifs = { hello: '✦', hug: '♡', call: '◌', bunny: '❀', planet: '⊙', joke: '✧' };
const paragraph = text => typeof text === 'string' && text.trim() ? '<p>' + html(text) + '</p>' : '';
const paragraphs = text => typeof text === 'string' ? text.split(/\n\s*\n/).map(paragraph).join('') : '';
const heading = text => '<h3 tabindex="-1" data-er-keepsake-heading>' + html(text) + '</h3>';
const go = (label, page, accent = false) =>
  action(label, 'keepsake-page', 'data-value="' + page + '"', accent ? 'er-button--accent' : '');
const actions = (...buttons) => '<div class="er-actions">' + buttons.join('') + '</div>';

export function keepsakeChapter(gift) {
  const chapter = gift?.content?.roomKeepsake;
  return chapter?.version === 1 && typeof chapter.title === 'string' && typeof chapter.letter === 'string'
    ? chapter : null;
}

export function keepsakeMarkup(chapter, page, { originalScene } = {}) {
  const cards = Array.isArray(chapter.memories)
    ? chapter.memories.filter(card => typeof card?.title === 'string' && typeof card.text === 'string') : [];
  const archive = action('Return to the archive', 'archive');
  if (page === 'letter') {
    return '<p class="er-micro">OHANA-626 · FINAL TRANSMISSION</p>' + heading(chapter.title) +
      paragraph(chapter.dedication) + '<div class="er-keepsake-letter">' + paragraphs(chapter.letter) + '</div>' +
      '<div class="er-keepsake-recording" data-er-audio>' + action('Play Wyatt’s original recording', 'final-audio-retry') + '</div>' +
      actions(cards.length ? go('Open the memory cards', 'memories', true) : '',
        go('Find the green envelope', 'envelope', !cards.length),
        originalScene ? action('Original story scenes', 'final-scene', 'data-source="' + html(originalScene) + '"') : '');
  }
  if (page === 'memories') {
    return heading('The little things') + '<div class="er-keepsake-cards">' + cards.map(card =>
      '<details><summary><span aria-hidden="true">' + (Object.hasOwn(motifs, card.motif) ? motifs[card.motif] : '✦') +
      '</span>' + html(card.title) + '</summary>' + paragraph(card.text) + '</details>').join('') + '</div>' +
      actions(go('Find the green envelope', 'envelope', true), go('Back to Wyatt’s letter', 'letter'));
  }
  if (page === 'envelope') {
    return '<section class="er-keepsake-envelope" data-er-final-handoff aria-labelledby="er-handoff-title">' +
      '<div class="er-keepsake-seal" aria-hidden="true">626</div><h3 id="er-handoff-title" tabindex="-1" data-er-keepsake-heading>' +
      html(chapter.envelope?.title || 'The green envelope') + '</h3>' + paragraphs(chapter.envelope?.text) +
      '</section>' + actions(chapter.next?.title ? go('One more page', 'next', true) : '',
        go(cards.length ? 'Back to the memories' : 'Back to Wyatt’s letter', cards.length ? 'memories' : 'letter'), archive);
  }
  if (page === 'next') {
    return heading(chapter.next?.title || 'The next chapter') + paragraphs(chapter.next?.text) +
      (chapter.closing ? '<p class="er-keepsake-closing">' + html(chapter.closing) + '</p>' : '') +
      actions(go('Back to the envelope', 'envelope'), archive);
  }
  return '';
}
