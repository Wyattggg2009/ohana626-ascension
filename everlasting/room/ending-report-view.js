import { html } from '../ui.js';
import { action } from './view.js';
import { endingReport } from './ending-report.js?v=1';

export function reportMarkup(ending) {
  const report = endingReport(ending);
  const record = 'data-record="' + html(ending.id) + '"';
  return '<section class="er-case-report" aria-label="Ending report">' +
    '<div class="er-case-report-setup"><p class="er-micro">' + html(report.location) + '</p>' +
    '<h4>What the equipment logged</h4><p>' + html(report.response) + '</p>' +
    '<details><summary>See the exact trigger</summary><dl class="er-case-inputs">' +
    report.inputs.map(input => '<div><dt>' + html(input.label) + '</dt><dd>' + html(input.value) + '</dd></div>').join('') +
    '</dl><p>' + html(report.reconstruction) + '</p></details></div>' +
    '<div class="er-case-report-voice"><h4>George’s recording</h4>' +
    '<div class="er-actions">' + action('Play George’s report', 'voice-report', record, 'er-button--accent') +
    action('Stop George', 'voice-report-stop') + '</div>' +
    '<p data-er-report-status role="status"></p>' +
    '<details><summary>Read George’s transcript</summary><p>' + html(report.narration) + '</p></details></div></section>';
}
