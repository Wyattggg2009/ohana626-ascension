import { guideRows, guideMarkup, downloadGuide } from './master-guide.js?v=1';
import { mountGiftViewer } from './gift-watch.js?v=2';
import { html, easternTime, stationHeader } from '../ui.js';
import { countdownMarkup, mountCountdown } from '../countdown.js';
import { expandEquipment } from './equipment.js?v=parts-1';
import { paintEndingMonitor } from './ending-monitor.js?v=parts-1';
import { directorAudioSlots, directorAudioPath, directorAudioBucket, checkDirectorAudio, uploadDirectorAudio } from '../director-audio.js';
import { buildRegistry, classificationLabels, numbered, solutionFor, validateRegistry } from './engine.js?v=parts-1';
import { RoomNarrator } from './narration.js?v=ending-reports-1';
import { georgeResolver } from './george-recordings.js?v=studio-2';
import { roomClient, defaults } from './connection.js';
import { action, labelled } from './view.js';
import { endingReport } from './ending-report.js?v=2';
import { originalOutcomeMarkup, relationshipMarkup, reportMarkup, reportVoiceLabel } from './ending-report-view.js?v=2';

const filters = (key, options, all) => '<select data-director-filter="' + key + '"><option value="">' + all +
  '</option>' + options.map(([value, name]) => '<option value="' + html(value) + '">' + html(name) + '</option>').join('') + '</select>';

export function mountRoomDirector(host, { client, onLegacy }) {
  const call = roomClient(client, 'preview');
  let active = true, data, registry, masterRows, root, stream, frame, stopCountdown, serial = 0;
  let term = '', category = '', difficulty = '', stopGiftViewer;
  const sound = new RoomNarrator(
    text => { const result = root?.querySelector('[data-director-caption]'); if (result) result.textContent = text; },
    text => { const status = root?.querySelector('[data-er-report-status]'); if (status) status.textContent = text; },
    () => defaults, georgeResolver(client));
  const header = stationHeader('#/everlasting', 'Premiere station', false, true);
  const notice = (heading, text) => {
    stopCountdown?.(); stopGiftViewer?.(); stopGiftViewer=null;
    host.innerHTML = '<main class="ev ev-command">' + header + '<section class="ev-workspace"><h1>' +
      html(heading) + '</h1><p>' + html(text) + '</p>' + action('Retry', 'director-load') + '</section></main>';
  };

  async function load() {
    notice('Checking Director clearance', 'Contacting the private anniversary vault.');
    try {
      const result = await call('director');
      if (!active) return;
      if (!result?.config) { notice('Director room sealed', 'An authorized Director account and rehearsal record are required.'); return; }
      data = result;
      const expanded = expandEquipment(data.config);
      registry = buildRegistry(expanded);
      masterRows = guideRows(registry, expanded.controls);
      render();
    } catch (err) {
      if (!active) return;
      if (err.code === 'PGRST202' && onLegacy) { onLegacy(); return; }
      notice('Director room unavailable', 'The vault could not verify your access.');
    }
  }

  function render() {
    const release = data.release;
    const errors = validateRegistry(expandEquipment(data.config));
    const launch = release.opensAt ? easternTime(Date.parse(release.opensAt)) : 'Account release unavailable';
    host.innerHTML = '<main class="ev ev-command">' + header + '<section class="ev-workspace er er-replica">' +
      '<div class="er-layer-body"><p class="er-micro">ANNIVERSARY PREMIERE · AUTHORIZED DIRECTOR</p><h1>Everlasting command</h1>' +
      '<p>Scheduled player access ' + html(launch) + ' · ' + (release.enabled ? 'Player room selected' : 'Room rehearsal selected') + '</p>' +
      (release.opensAt ? countdownMarkup() : '') +
      '<div class="er-actions"><a class="er-button er-button--accent" href="#/everlasting/anniversary-preview">Enter isolated rehearsal</a>' +
      '<a class="er-button" href="#/everlasting/progress">Storybook progress</a>' + action('Refresh', 'director-load') + '</div>' +
      '<div data-director-gift-watch></div>' +
      '<details><summary>Release controls</summary><p>Use the release checklist to verify the private gift and player path. The account’s scheduled launch remains in force.</p><div class="er-actions">' +
      action(release.enabled ? 'Return to rehearsal' : 'Select player room', 'director-release', 'data-value="' + (release.enabled ? 'hold' : 'open') + '"') +
      '</div><p data-director-release-status role="status"></p></details>' +
      '<details><summary>Progress and save diagnostics</summary><p>Values cover this room only. Preview runs are isolated.</p>' +
      '<div data-director-sessions>' + sessionsMarkup(data.sessions) + '</div>' +
      '<p>' + (errors.length ? html(errors.length + ' registry validation errors') : 'Registry structure and triggers validated.') + '</p>' +
      (errors.length ? '<ul>' + errors.slice(0, 12).map(e => '<li>' + html(e) + '</li>').join('') + '</ul>' : '') + '</details>' +
      '<details><summary>Puzzle dependencies</summary><ol><li>Maintenance drawer → screwdriver → service hatch.</li><li>Warning plate, CRT and clock → signal relay.</li><li>Service diagram and ventilation grate → contact relay.</li><li>Photo sleeve and clock → memory reader.</li><li>All three relays → private transmission.</li></ol><p>Optional records and progress have their own archive.</p></details>' +
      '<details><summary>Wyatt’s recordings and asset verification</summary><div class="er-actions">' +
      action('Verify all ten recordings', 'director-audio-check') +
      '</div><p data-director-audio-status role="status"></p><div class="er-settings">' +
      directorAudioSlots.map(slot => '<div class="er-field"><input type="file" accept=".mp3,audio/mpeg" aria-label="Upload ' + html(slot) + '" data-director-audio-upload="' + html(slot) + '">' +
        action('Play ' + slot, 'director-audio', 'data-value="' + html(slot) + '"') + '</div>').join('') +
      '</div><div data-director-player></div></details>' +
      '<section><h2>Private Master Guide · 626 endings</h2><p>Three progressive hints for every record. Start with Hint 1; keep the final answer to yourself. Download the searchable offline guide, or expand individual hints below.</p>'+action('Download full private master guide', 'director-guide-download')+'<div class="er-actions">' +
      labelled('Search', '<input type="search" data-director-filter="term" placeholder="Title, hint, solution or number">') +
      labelled('Category', filters('category', Object.entries(classificationLabels), 'All categories')) +
      labelled('Difficulty', filters('difficulty', [...new Set(registry.map(e => e.difficulty))].map(x => [x,x]), 'All difficulties')) +
      '</div><div data-director-results class="er-director-results"></div>' +
      '<div class="er-classified"><p>Record 626 · Private transmission</p>' +
      guideMarkup(masterRows.find(e=>e.number===626),html) + '<a class="er-button" href="#/everlasting/anniversary-finale-preview">Preview final transmission</a></div></section>' +
      '<dialog class="er-layer" aria-label="Director ending preview"><div class="er-layer-head"><h2>Ending rehearsal</h2>' +
      action('Close', 'director-close') + '</div><section class="er-layer-body" data-director-outcome></section></dialog>' +
      '</div></section></main>';
    root = host.querySelector('.er-replica');
    stopGiftViewer?.(); stopGiftViewer=mountGiftViewer(root.querySelector('[data-director-gift-watch]'),client);
    const dialog = root.querySelector('dialog');
    dialog.addEventListener('close', () => { cancelAnimationFrame(frame); sound.stop(true); });
    const timer = root.querySelector('[data-premiere-countdown]');
    if (timer) stopCountdown = mountCountdown(timer, async () => {
      const fresh = await call('director-state');
      if (!fresh?.release?.opensAt) throw Error('Release schedule unavailable.');
      if (active && root.isConnected) root.querySelector('[data-director-sessions]').innerHTML = sessionsMarkup(fresh.sessions);
      const release = fresh.release;
      return { server_time: release.serverTime, premiere_at: release.opensAt,
        on_air: release.enabled && Date.parse(release.serverTime) >= Date.parse(release.opensAt) };
    });
    results();
  }

  function sessionsMarkup(sessions) {
    return sessions?.length ? '<ul>' + sessions.map(s => '<li>' + html(
      s.mode + ' · Relay ' + (s.stage + 1) + ' · ' + s.discoveries + ' discoveries · Save revision ' + s.revision + (s.complete ? ' · complete' : '')
    ) + '</li>').join('') + '</ul>' : '<p>No sessions recorded.</p>';
  }

  function results() {
    const value = term.trim().toLowerCase();
    const chapter = data.config.decoration?.relationshipStories;
    const matches = masterRows.filter(e => e.number !== 626 && (!category || category === e.category) && (!difficulty || difficulty === e.difficulty)
      && (!value || [e.title, e.solution, ...e.hints, numbered(e.number), endingReport(e, chapter).relationship?.title || '']
        .some(text => text.toLowerCase().includes(value))));
    root.querySelector('[data-director-results]').innerHTML = '<p>' + matches.length + ' records</p>' +
      matches.map(e => '<article><h3>' + numbered(e.number) + ' · ' + html(e.title) + '</h3><p>' +
        html((classificationLabels[e.category] ?? e.category) + ' · ' + e.difficulty) + '</p>' + guideMarkup(e, html) +
        action('Preview', 'director-preview', 'data-value="' + html(e.id) + '"') + '</article>').join('');
  }

  async function checkAudio(button) {
    button.disabled = true;
    const status = root.querySelector('[data-director-audio-status]');
    status.textContent = 'Checking private recording access.';
    try {
      const list = await checkDirectorAudio(client);
      if (!active || !status.isConnected) return;
      const missing = list.filter(s => !s.available);
      status.textContent = missing.length ? 'Unavailable: ' + missing.map(r => r.slot).join(', ') : '10 / 10 recordings authorized.';
    } catch { if (status.isConnected) status.textContent = 'Recording verification unavailable.'; }
    finally { button.disabled = false; }
  }

  async function playAudio(slot) {
    const ticket = ++serial;
    const player = root.querySelector('[data-director-player]');
    stream?.pause(); sound.stop();
    player.textContent = 'Authorizing recording.';
    try {
      const { data, error } = await client.storage.from(directorAudioBucket).createSignedUrl(directorAudioPath(slot), 90);
      if (!active || ticket !== serial || !player.isConnected) return;
      if (error || !data?.signedUrl) throw Error('Unavailable');
      stream = document.createElement('audio'); stream.controls = true; stream.src = data.signedUrl;
      player.replaceChildren(stream); await stream.play().catch(() => {});
    } catch { if (player.isConnected && ticket === serial) player.textContent = 'Recording unavailable.'; }
  }

  async function updateRelease(value) {
    const text = value === 'hold' ? 'Return the player entry to the existing anniversary release?' : 'Select this room for the existing scheduled player release?';
    if (!window.confirm(text)) return;
    const status = root.querySelector('[data-director-release-status]');
    try {
      const reply = await call('director-release', { value });
      if (!reply?.ok) { status.textContent = 'The vault declined the change.'; return; }
      await load();
    } catch { if (status.isConnected) status.textContent = 'Release control unavailable.'; }
  }

  function preview(id) {
    const entry = registry.find(e => e.id === id);
    if (!entry) return;
    stream?.pause();
    const layer = root.querySelector('dialog');
    const report = endingReport(entry, data.config.decoration?.relationshipStories);
    layer.querySelector('[data-director-outcome]').innerHTML = '<article class="er-outcome"><canvas width="640" height="360" role="img" aria-label="Ending monitor"></canvas><h3>' +
      html(entry.title) + '</h3>' + relationshipMarkup(report.relationship) + originalOutcomeMarkup(entry, report.relationship) +
      reportMarkup(entry, report) + '<p data-director-caption aria-live="polite"></p></article>';
    layer.showModal();
    const context = layer.querySelector('canvas').getContext('2d');
    const start = performance.now();
    const view = { ending: entry, category: entry.legacyCategory, number: entry.number };
    const animate = now => {
      paintEndingMonitor(context, 640, 360, entry, entry.number, matchMedia('(prefers-reduced-motion: reduce)').matches ? 6.5 : (now - start) / 1000);
      if (now - start < 7500 && !matchMedia('(prefers-reduced-motion: reduce)').matches) frame = requestAnimationFrame(animate);
    };
    if (context) animate(start);
    sound.enqueue(report.relationship ? report.narration : entry.text, {
      priority: 3, replace: true, privateScope: 'ending',
      preferBundled: Boolean(report.relationship), resumeOnTap: report.relationship ? reportVoiceLabel(report) : false
    });
  }

  function click(e) {
    const target = e.target.closest('[data-er]');
    if (!target) return;
    const { er: name, value } = target.dataset;
    switch (name) {
      case 'director-load': void load(); break;
      case 'director-guide-download': if (masterRows?.length===626) downloadGuide(masterRows, html); break;
      case 'director-audio-check': void checkAudio(target); break;
      case 'director-audio': void playAudio(value); break;
      case 'director-preview': preview(value); break;
      case 'voice-report': {
        const entry = registry.find(e => e.id === target.dataset.record);
        if (!entry) break;
        const report = endingReport(entry, data.config.decoration?.relationshipStories);
        if (sound.current?.text !== report.narration || !sound.resumeBlocked()) {
          sound.enqueue(report.narration, {
            priority: 5, replace: true, privateScope: 'ending', preferBundled: true, resumeOnTap: reportVoiceLabel(report)
          });
        }
        break;
      }
      case 'voice-report-stop': sound.stop(true); break;
      case 'director-close': root.querySelector('dialog').close(); break;
      case 'director-release': void updateRelease(value); break;
    }
  }
  function filter(e) {
    switch (e.target.dataset.directorFilter) {
      case 'term': term = e.target.value; break;
      case 'category': category = e.target.value; break;
      case 'difficulty': difficulty = e.target.value; break;
      default: return;
    }
    results();
  }
  async function upload(e) {
    const input = e.target;
    if (!input.dataset.directorAudioUpload || !input.files?.[0]) return;
    const status = root.querySelector('[data-director-audio-status]');
    input.disabled = true;
    try {
      await uploadDirectorAudio(client, input.dataset.directorAudioUpload, input.files[0]);
      if (status.isConnected) status.textContent = 'The recording was saved to the private vault.';
    } catch (error) { if (status.isConnected) status.textContent = error.message || 'Upload failed.'; }
    finally { input.disabled = false; input.value = ''; }
  }

  host.addEventListener('click', click);
  host.addEventListener('input', filter);
  host.addEventListener('change', upload);
  void load();
  return () => {
    active = false; stopGiftViewer?.(); stopCountdown?.(); serial++; sound.destroy(); stream?.pause(); cancelAnimationFrame(frame);
    host.removeEventListener('click', click); host.removeEventListener('input', filter); host.removeEventListener('change', upload);
  };
}
