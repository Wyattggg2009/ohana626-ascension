import { html } from './ui.js';

const dayMs = 86400000;
const eastern = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit'
});
const dayNumber = (year, month, day) => Date.UTC(year, month - 1, day) / dayMs;
const daysIn = (year, month) => new Date(Date.UTC(year, month, 0)).getUTCDate();
const plural = (count, unit) => count + ' ' + unit + (count === 1 ? '' : 's');

function dateParts(value) {
  const fields = Object.fromEntries(eastern.formatToParts(value).map(({ type, value }) => [type, Number(value)]));
  return [fields.year, fields.month, fields.day];
}

export function calendar(since, timestamp = Date.now()) {
  if (typeof since !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(since)) return null;
  const [startYear, startMonth, startDay] = since.split('-').map(Number);
  if (startYear < 1000 || startMonth < 1 || startMonth > 12 || startDay < 1 || startDay > daysIn(startYear, startMonth)) return null;
  const [year, month, day] = dateParts(timestamp);
  const today = dayNumber(year, month, day);
  let months = Math.max(0, (year - startYear) * 12 + month - startMonth);
  function anniversaryAfterMonths(count) {
    const total = startMonth - 1 + count;
    const targetYear = startYear + Math.floor(total / 12);
    const targetMonth = total % 12 + 1;
    return dayNumber(targetYear, targetMonth, Math.min(startDay, daysIn(targetYear, targetMonth)));
  }
  if (months && anniversaryAfterMonths(months) > today) months--;
  const days = Math.max(0, today - anniversaryAfterMonths(months));
  const inYear = target => dayNumber(target, startMonth, Math.min(startDay, daysIn(target, startMonth)));
  const thisYear = inYear(year);
  const until = (thisYear >= today ? thisYear : inYear(year + 1)) - today;
  return { elapsed: plural(months, 'month') + ', ' + plural(days, 'day'), until: plural(until, 'day') };
}

export function sceneObjects(objects, selection) {
  if (!objects?.length) return '';
  const item = objects[selection];
  return `<section class="ev-objects" aria-label="Scene objects">
    <div class="ev-object-list">${objects.map((object, index) => `<button type="button" class="ev-option" data-run="object"
      data-object="${index}" aria-pressed="${index === selection}"><b>${html(object.label)}</b></button>`).join('')}</div>
    <div class="ev-object-detail" aria-live="polite">${item ? html(item.body) : ''}</div>
  </section>`;
}

export function visualLayer(scene) {
  const kind = ['portal','moonrise','incident','dark'].includes(scene.visual) ? scene.visual : '';
  if (!kind) return '';
  const shapes = kind === 'portal' ? '<i></i><i></i><i></i>'
    : kind === 'moonrise' ? '<i></i><b></b><b></b><b></b><b></b><b></b>'
    : kind === 'incident' ? '<b></b><i></i><i></i><i></i>' : '<i></i>';
  return `<div class="ev-illustration" data-visual="${kind}" aria-hidden="true">${shapes}</div>`;
}

export function downloadCertificate(certificate) {
  const safe = html(certificate);
  const markup = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
    <title>OHANA-626 certificate</title><style>
      body{margin:0;background:#161321;color:#fff5e1;font:1.1rem Georgia,serif;line-height:1.6;text-align:center}
      main{border:1px solid #d9ad68;max-width:48rem;margin:7vh auto;padding:clamp(2rem,8vw,6rem)}
      h1{font-size:clamp(2rem,6vw,4rem);line-height:1.1;font-weight:400}
      p{white-space:pre-wrap}small{color:#eac895;letter-spacing:.15em}
      @media print{body{background:white;color:black}small{color:black}}
    </style><main><small>OHANA-626</small><h1>Mission Complete</h1><p>${safe}</p></main></html>`;
  const link = document.createElement('a');
  link.download = 'ohana-626-certificate.html';
  link.href = URL.createObjectURL(new Blob([markup], { type: 'text/html;charset=utf-8' }));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href),30000);
}
