import { html } from '../ui.js';
import { action } from './view.js';
import { endingReport } from './ending-report.js?v=2';

const memoryRooms = {
  hello:'hello', yes:'hello', hug:'hello', laugh:'line', ordinary:'line', sixteen:'line',
  bunny:'baskets', baskets:'baskets', planets:'studio', green:'studio', nuhu:'office', beef:'office',
  date:'envelope', dreams:'studio', ohana:'envelope', okay:'envelope', chocolate:'baskets',
  lion:'envelope', distance:'line', envelope:'envelope', movies:'line', ordinaryPlace:'hello',
};

export function relationshipMarkup(relationship) {
  if (!relationship) return '';
  const room = memoryRooms[relationship.key];
  const image = room ? '<img src="' +
    new URL('../world-assets/keepsake/' + room + '.webp', import.meta.url).href +
    '" width="512" height="512" decoding="async" alt="">' : '';
  return '<section class="er-relationship-scene" aria-label="The memory behind this ending">' +
    '<div class="er-relationship-scene-story"><h4>' + html(relationship.title) + '</h4>' +
    '<p>' + html(relationship.scene) + '</p></div><div class="er-relationship-scene-memory">' + image +
    '<div><h5>From Wyatt</h5><p>' + html(relationship.memory) + '</p></div></div></section>';
}

export function originalOutcomeMarkup(ending, relationship) {
  const text = '<p class="er-case-outcome">' + html(ending.text) + '</p>';
  return relationship ? '<details class="er-case-original"><summary>Read the original ending</summary>' + text + '</details>' : text;
}

export function reportVoiceLabel(report) {
  return report.relationship ? 'Hear George tell this story' : 'Play George’s report';
}

export function reportMarkup(ending, report = endingReport(ending)) {
  const record = 'data-record="' + html(ending.id) + '"';
  const setup = '<div class="er-case-report-setup"><p class="er-micro">' + html(report.location) + '</p>' +
    '<h4>What the equipment logged</h4><p>' + html(report.response) + '</p>' +
    '<details><summary>See the exact trigger</summary><dl class="er-case-inputs">' +
    report.inputs.map(input => '<div><dt>' + html(input.label) + '</dt><dd>' + html(input.value) + '</dd></div>').join('') +
    '</dl><p>' + html(report.reconstruction) + '</p></details></div>';
  const voice = '<div class="er-case-report-voice"><h4>George’s recording</h4>' +
    '<div class="er-actions">' + action(reportVoiceLabel(report), 'voice-report', record, 'er-button--accent') +
    action('Stop George', 'voice-report-stop') + '</div>' +
    '<p data-er-report-status role="status"></p>' +
    '<details><summary>Read George’s transcript</summary><p>' + html(report.narration) + '</p></details></div>';
  return '<section class="er-case-report' + (report.relationship ? ' er-case-report--personal' : '') +
    '" aria-label="Ending report">' + (report.relationship ? voice + setup : setup + voice) + '</section>';
}
