import { html } from './ui.js';

const screenKinds = new Set(['story','response','archive','credits','museum']);
export const isFilmScene = scene => screenKinds.has(scene.kind) && scene.pace?.layout !== 'map';
export const linesFor = scene => [scene.caption, ...(scene.beats ?? [])].filter(Boolean);

export function captionDuration(scene,index) {
  const authored = scene.pace?.cue_ms?.[index];
  if (Number.isFinite(authored)) return Math.max(1600,Math.min(35000,authored));
  const text = linesFor(scene)[index] ?? '';
  return Math.max(3400, Math.min(25000, 1050 + text.trim().split(/\s+/).length * 340));
}

export function transcript(scene) {
  const lines = linesFor(scene);
  if (lines.length < 2) return '';
  return `<details class="ev-transcript"><summary>Read scene transcript</summary><div>${lines.map(line => '<p>' + html(line) + '</p>').join('')}</div></details>`;
}

export function lights(scene, selected) {
  const options = scene.options ?? [];
  return `<div class="ev-light-path" role="group" aria-label="${html(scene.objective ?? 'Memory lights')}">
    ${options.map((option,index) => `<button type="button" class="ev-memory-light" data-run="light" data-node="${html(option.id)}"
      aria-pressed="${selected.includes(option.id)}" style="--light-index:${index}">
      <span class="ev-memory-prism" aria-hidden="true"><i></i></span><b>${html(option.label)}</b>
    </button>`).join('')}
  </div>`;
}

export function dateDials() {
  const months = Array.from({length:12},(_,index) => ({
    value:index+1,
    label:new Intl.DateTimeFormat('en-US',{month:'long',timeZone:'UTC'}).format(Date.UTC(2026,index,1))
  }));
  return `<div class="ev-date-dials">
    <label>Month<select name="month" required><option value="">Month</option>${months.map(month => '<option value="' + month.value + '">' + month.label + '</option>').join('')}</select></label>
    <label>Day<select name="day" required><option value="">Day</option>${Array.from({length:31},(_,index) => '<option>' + (index+1) + '</option>').join('')}</select></label>
  </div>`;
}
