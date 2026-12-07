import { difficulties, easternTime, html, stationHeader } from './ui.js?v=admin-signout-1';
import { appendExpeditionScenes, sceneryPresets } from './practice.js';
import { acceptedMedia, draftMedia, uploadPlan } from './private-media.js';
import { adventureScenes, endingCount } from './film-story.js?v=finale-admin-1';
import { downloadReport, noticePage } from './event.js?v=full-film';

function action(command, name, extra = '') {
  return `<button type="button" class="ev-button ev-secondary" data-command="${command}" ${extra}>${name}</button>`;
}

function input(name, label, value) {
  return `<label class="ev-check"><input type="checkbox" name="${name}" ${value ? 'checked' : ''}> ${label}</label>`;
}

export function mountDirector(host, { request, upload, checkMedia }) {
  const stop = new AbortController();
  const { signal } = stop;
  let data;
  let selected;
  let editing = false;
  let busy = false;
  let result = '';
  let draftIndex = 0;
  let draftText;
  let draftRevision;
  let renderedRevision;
  let refreshSequence = 0;
  let sharedEntries = [];
  let uploadStatus = '';
  let uploadResults = [];
  let mediaStatus = '';
  let mediaIssues = [];
  const cueNames = [['default','Scene score'],['quiet','Silence'],['01','First signal'],['02','Pursuit'],
    ['03','Light fragments'],['04','Warm horizon'],['comic','Classified artifact'],['piano','Memory keys'],
    ['portal','Threshold'],['dawn','Afterglow'],['room','Archive room']];
  const commandGroups = [
    ['pause','Pause'],['resume','Resume'],['end','Close live access'],
    ['safe','Lightweight mode'],['letter','Release letter']
  ];
  const playerCommands = [
    ['restart_scene','Restart current scene'],['restart','Restart chapter'],['advance','Advance chapter'],
    ['jump','Jump'],['cinematic','Cue cinematic'],['narration','Play current narration'],
    ['effect','Cue effect'],['boss','Jump to encounter'],['credits','Jump to credits'],['post','Jump to post-credits'],
    ['skip','Skip objective'],['restore','Restore checkpoint']
  ];
  function render() {
    if (signal.aborted) return;
    const { settings, sessions, scenes, history } = data;
    renderedRevision = settings.revision;
    const commands = data.modern ? playerCommands : playerCommands.filter(([key]) =>
      !['restart_scene','advance','narration'].includes(key));
    selected = sessions.some(row => row.owner === selected) ? selected : sessions[0]?.owner;
    host.innerHTML = `<main class="ev ev-command">
      ${stationHeader('#/everlasting/command','Finale command',false,true)}
      <div class="ev-workspace"><div class="ev-small ev-purple">OHANA–626 / DIRECTOR CLEARANCE</div>
      <h1>Finale Director Command</h1>
      <p>December 14 · The latest interactive anniversary finale. Manage the premiere and rehearse without changing player progress.</p>
      <section class="ev-desk-card"><p class="ev-small ev-purple">CURRENT FINALE</p><h2>The Narrator Has Officially Lost the Plot</h2><p>${Object.keys(adventureScenes).length} illustrated scenes · ${endingCount} endings · 4 acts</p><div class="ev-actions"><a class="ev-button ev-primary" href="#/everlasting/anniversary-preview">▶ Preview the NEW secret anniversary gift</a><a class="ev-button ev-secondary" href="#/everlasting/adventure">Original story (decoy)</a><a class="ev-button ev-secondary" href="#/everlasting/rehearse/0">Private premiere rehearsal ↗</a><a class="ev-button ev-primary" href="#/everlasting/progress">Bella’s progress &amp; answers ↗</a><button type="button" class="ev-button ev-secondary" data-act="logout">Sign out</button></div></section>
      <div class="ev-actions"><a class="ev-button ev-primary" href="#/everlasting/rehearse">Resume rehearsal ↗</a>
        <a class="ev-button ev-secondary" href="#/everlasting/rehearse/0">Start at the opening ↗</a>
        <a class="ev-button ev-secondary" href="#/everlasting">Open teaser ↗</a>
        ${action('refresh','Refresh status')}</div>
      ${scenes.length ? `<div class="ev-actions"><label for="ev-preview-target">Rehearse a scene</label>
        <select id="ev-preview-target">${scenes.filter(item => item.kind !== 'end').map(item => `<option value="${item.position}">${item.chapter} / ${html(item.title)}</option>`).join('')}</select>
        ${action('preview_jump','Open scene ↗')}</div>` : ''}
      <p class="ev-command-result" role="status">${html(result)}</p>
      <div class="ev-desk-grid">
        <section class="ev-desk-card"><h2>Premiere controls</h2>
          <p>${html(easternTime(settings.premiere_at))} · ${settings.armed ? 'Armed' : 'Standby'} ·
            ${settings.release_id ? 'Release ' + settings.release_id : 'Awaiting a scene package'}</p>
          <form class="ev-form" data-desk="settings">
            <label for="ev-premiere">Premiere timestamp with offset</label>
            <input id="ev-premiere" name="premiere" value="${html(new Date(settings.premiere_at).toISOString())}" required
              aria-describedby="ev-time-help"><small id="ev-time-help">For Eastern time on December 14, use 2026-12-14T19:00:00-05:00 for 7 PM.</small>
            <label for="ev-level">Finale difficulty</label>
            <select id="ev-level" name="difficulty">${difficulties.map((label,i) => `<option value="${i}" ${settings.difficulty === i ? 'selected' : ''}>${label}</option>`).join('')}</select>
            ${input('sync','Apply live pause and effects',settings.sync)}
            ${input('safe','Use lightweight graphics',settings.safe)}
            ${input('live_letter','Authorize the archive letter at its checkpoint',settings.live_letter)}
            <button type="submit" class="ev-button ev-primary">Save premiere settings</button>
          </form>
          <div class="ev-actions">${commandGroups.map(([cmd,name]) => action(cmd,name)).join('')}</div>
          ${data.modern ? `<form class="ev-form ev-approval" data-desk="approval">
            <label for="ev-approval">Type ARM PREMIERE after approving the live release.</label>
            <input id="ev-approval" name="approval" required autocomplete="off" pattern="ARM PREMIERE">
            <button type="submit" class="ev-button ev-secondary" ${settings.armed ? 'disabled' : ''}>Arm premiere</button>
          </form>` : '<p>Director approval requires the finale database migration.</p>'}
        </section>
        <section class="ev-desk-card" data-session-list><h2>Player session</h2>
          ${sessions.length ? `<label for="ev-session">Authorized session</label>
            <select id="ev-session">${sessions.map((row,i) => `<option value="${html(row.owner)}" ${row.owner === selected ? 'selected' : ''}>Session ${i+1}</option>`).join('')}</select>
            <div data-session-metrics></div>
            <label for="ev-target">Target scene</label>
            <select id="ev-target"></select>
            <div class="ev-actions">${commands.map(([cmd,name]) => action(cmd,name)).join('')}</div>
            <form class="ev-form" data-desk="message">
              <label for="ev-live-message">Message or hint</label><input id="ev-live-message" name="message" maxlength="400" required>
              <div class="ev-actions"><button name="command" value="message" class="ev-button ev-secondary">Send message</button>
              <button name="command" value="player_hint" class="ev-button ev-secondary">Send hint</button></div>
            </form>
            <form class="ev-form" data-desk="music">
              <label for="ev-live-music">Live music cue</label><select id="ev-live-music" name="cue">
                ${cueNames.map(([value,label]) => `<option value="${value}">${label}</option>`).join('')}
              </select><button class="ev-button ev-secondary">Change music</button>
            </form>` : '<p>No player has opted into progress sharing.</p>'}
        </section>
        <section class="ev-desk-card"><h2>Private scene draft</h2>
          <p>Import the Director scene package or edit dialogue, scenes, clues, timing, and credits here. Publish a release to rehearse it. Existing sessions keep their scene version.</p>
          <div class="ev-form" data-scene-fields>
            <label for="ev-edit-scene">Edit a scene</label><select id="ev-edit-scene"></select>
            <div data-scene-editor></div>
          </div>
          <form class="ev-form" data-desk="draft">
            <label for="ev-package">Import a JSON scene package</label><input id="ev-package" type="file" accept=".json,application/json">
            <label for="ev-content">Scenes and validation</label>
            <textarea id="ev-content" data-content spellcheck="false" rows="12">${html(draftText ?? JSON.stringify(settings.draft,null,2))}</textarea>
            <button type="submit" class="ev-button ev-primary">Save private draft</button>
          </form>
          <div class="ev-actions">${action('publish','Publish to rehearsal')}${action('download','Export draft')}
            ${data.modern ? action('append_expedition','Add bonus expedition') : ''}</div>
        </section>
        <section class="ev-desk-card"><h2>Media and recovery</h2>
          <form class="ev-form" data-desk="media">
            <label for="ev-file">Private audio and photos</label>
            <input id="ev-file" name="files" type="file" accept="${acceptedMedia}" required multiple>
            <label for="ev-path">Destination folder or single-file path</label>
            <input id="ev-path" name="path" placeholder="narration/" required maxlength="240" aria-describedby="ev-media-help">
            <small id="ev-media-help">Upload up to 25 MB per file. Use a new folder for a new version of a recording or photo.</small>
            ${input('replace','Replace an existing file at this path (one file only)',false)}
            <button type="submit" class="ev-button ev-primary">Upload private media</button>
          </form>
          <output data-upload-status></output><ul class="ev-media-results" data-upload-results></ul>
          <div class="ev-actions">${action('check_media','Check draft media')}</div>
          <output data-media-status></output><ul class="ev-media-results" data-media-issues></ul>
          <div class="ev-actions">
            <select id="ev-rollback" aria-label="Configuration snapshot" ${history.length ? '' : 'disabled'}>
              ${history.length ? history.map(revision => '<option>' + revision + '</option>').join('') : '<option>No snapshots yet</option>'}</select>
            ${action('rollback','Restore and disarm',history.length ? '' : 'disabled')}
          </div>
          <div class="ev-actions">${action('preview_reset','Reset my rehearsal')}${action('cleanup','Clean expired rehearsal data')}</div>
        </section>
        ${data.archive_ready ? `<section class="ev-desk-card"><h2>Shared collection</h2>
          <form class="ev-form" data-desk="shared">
            <label for="ev-share-kind">Entry type</label>
            <select id="ev-share-kind" name="kind"><option value="memory">Memory or letter</option>
              <option value="favorite">Virtual gift or date idea</option><option value="time capsule">Time capsule</option></select>
            <label for="ev-share-title">Title</label><input id="ev-share-title" name="title" maxlength="120" required>
            <label for="ev-share-body">Message</label><textarea id="ev-share-body" name="body" maxlength="3000" required></textarea>
            <label for="ev-share-date">Open on (time capsules)</label><input id="ev-share-date" name="opens_at" type="date">
            <label for="ev-share-photo">Optional private photo path</label><input id="ev-share-photo" name="asset_path" maxlength="240"
              placeholder="collection/photo.webp" aria-describedby="ev-share-photo-help">
            <small id="ev-share-photo-help">Upload the photo under collection/ in Media and recovery, then enter its path here.</small>
            <button class="ev-button ev-primary">Add shared entry</button>
          </form><div data-shared-entries></div>
        </section>` : ''}
      </div></div></main>`;
    showDraftFields();
    renderMedia();
    renderShared();
    updateSession(scenes);
  }
  function parseDraft() {
    try {
      const scenes = JSON.parse(host.querySelector('#ev-content').value);
      return Array.isArray(scenes) && scenes.every(scene => scene && typeof scene === 'object' && !Array.isArray(scene)) ? scenes : [];
    } catch { return []; }
  }
  function showDraftFields() {
    const scenes = parseDraft();
    const select = host.querySelector('#ev-edit-scene');
    const fields = host.querySelector('[data-scene-editor]');
    draftIndex = Math.min(draftIndex, Math.max(0, scenes.length - 1));
    select.innerHTML = scenes.map((scene, index) => `<option value="${index}">${index + 1} · ${html(scene.title)}</option>`).join('');
    select.value = String(draftIndex);
    const scene = scenes[draftIndex];
    const editFields = [['title','Title'],['caption','Scene caption'],['beats','Transcript, one line per beat'],
      ['audio','Private narration path'],['art','Private artwork path'],['photos','Photos, as path | caption, one per line'],['letter','Letter'],
      ...(scene?.counter_since ? [['counter_since','Relationship start date']] : [])];
    const scenery = scene && scene.kind !== 'end' && !scene.world ? `
      <label for="ev-scene-world">Add 3D scenery</label>
      <select id="ev-scene-world" data-field="world"><option value="">Choose a location</option>
      ${Object.keys(sceneryPresets).map(label=>`<option>${html(label)}</option>`).join('')}</select>` : '';
    fields.innerHTML = scene ? scenery + editFields.map(([key,label]) => {
      let value = scene[key];
      if (key === 'beats' && Array.isArray(value)) value = value.join('\n');
      if (key === 'photos' && Array.isArray(value)) value = value.map(photo => (photo?.path ?? '') + ' | ' + (photo?.alt ?? '')).join('\n');
      if (key === 'counter_since') return `<label for="ev-scene-${key}">${label}</label><input id="ev-scene-${key}" data-field="${key}" type="date" value="${html(value)}">`;
      return `<label for="ev-scene-${key}">${label}</label><textarea id="ev-scene-${key}" data-field="${key}" rows="${['letter','beats','photos'].includes(key) ? 3 : 1}">${html(value)}</textarea>`;
    }).join('') : '<p>Import a scene package to edit individual scenes.</p>';
  }
  function appendExpedition() {
    const scenes=parseDraft();
    const status=host.querySelector('.ev-command-result');
    let next;
    try {
      next=appendExpeditionScenes(scenes);
    } catch (error) {
      status.textContent=error.message;
      return;
    }
    const editor=host.querySelector('#ev-content');
    editor.value=JSON.stringify(next,null,2);
    editor.dispatchEvent(new Event('input',{bubbles:true}));
    draftIndex=scenes.length-1;
    showDraftFields();
    host.querySelector('#ev-edit-scene').focus();
    status.textContent='Added the grotto and observatory before the ending. Save the draft to validate them.';
  }
  function renderMedia() {
    host.querySelector('[data-upload-status]').textContent = uploadStatus;
    host.querySelector('[data-media-status]').textContent = mediaStatus;
    for (const [selector, entries] of [
      ['[data-upload-results]',uploadResults], ['[data-media-issues]',mediaIssues]
    ]) {
      const list = host.querySelector(selector);
      list.hidden = entries.length === 0;
      list.replaceChildren(...entries.map(text => {
        const item = document.createElement('li');
        item.textContent = text;
        return item;
      }));
    }
  }
  async function verifyMedia() {
    const scenes = parseDraft();
    const references = draftMedia(scenes);
    mediaIssues = [];
    if (!scenes.length || !references.length) {
      mediaStatus = scenes.length ? 'This draft references no private media.' : 'Load a valid scene draft to check its media.';
      renderMedia();
      return;
    }
    const checkedDraft = host.querySelector('#ev-content').value;
    mediaStatus = 'Checking ' + references.length + ' private media paths…';
    renderMedia();
    try {
      const results = await checkMedia(references.map(item => item.path),signal);
      if (signal.aborted) return;
      if (host.querySelector('#ev-content').value !== checkedDraft) {
        mediaStatus = 'The draft changed during the check. Run it again.';
        return;
      }
      for (const {path,positions} of references) {
        const status = results.get(path) ?? 'Could not verify';
        if (status !== 'Available') mediaIssues.push(status + ': ' + path + ' (scenes ' + positions.join(', ') + ')');
      }
      mediaStatus = (references.length-mediaIssues.length) + ' of ' + references.length + ' paths available.';
    } catch {
      mediaStatus = 'The private media check could not reach Storage. Try again.';
    } finally {
      if (!signal.aborted) renderMedia();
    }
  }
  async function uploadMedia(form, fields) {
    uploadResults = [];
    try {
      const plan = uploadPlan([...form.elements.files.files],fields.get('path'));
      const replace = fields.has('replace');
      if (replace && plan.length !== 1) throw Error('Choose one file to replace at a time.');
      const button = form.querySelector('button[type="submit"]');
      button.disabled = true;
      let uploaded = 0;
      try {
        for (const [index,item] of plan.entries()) {
          if (signal.aborted) return;
          uploadStatus = 'Uploading ' + (index+1) + ' of ' + plan.length + '…';
          renderMedia();
          try {
            await upload(item,replace);
            uploadResults.push('Uploaded: ' + item.path);
            uploaded++;
          } catch (error) {
            uploadResults.push('Upload failed for ' + item.path + ': ' + error.message);
          }
        }
      } finally {
        button.disabled = false;
      }
      if (signal.aborted) return;
      uploadStatus = 'Uploaded ' + uploaded + ' of ' + plan.length + ' files.';
      if (uploaded) {
        mediaStatus = '';
        mediaIssues = [];
      }
      if (uploaded === plan.length) form.reset();
    } catch (error) {
      uploadStatus = error.message;
    } finally {
      if (!signal.aborted) renderMedia();
    }
  }
  function renderShared() {
    const outlet = host.querySelector('[data-shared-entries]');
    if (outlet) outlet.innerHTML = sharedEntries.map(entry => `<article class="ev-entry">
      <h3>${html(entry.title)}</h3><p>${html(entry.body ?? 'Sealed until ' + entry.opens_at)}</p></article>`).join('');
  }
  function updateSession(scenes = data.scenes) {
    const target = host.querySelector('#ev-target');
    const metrics = host.querySelector('[data-session-metrics]');
    const row = data.sessions.find(session => session.owner === selected);
    if (!metrics || !row) return;
    const matching = row.release_id === data.settings.release_id;
    const scene = matching ? scenes.find(item => item.position === row.position) : null;
    const age = Math.max(0,Date.parse(data.server_time)-Date.parse(row.seen_at));
    const elapsed = Math.floor(row.elapsed_seconds/60);
    const previousTarget = target.value;
    target.innerHTML = matching
      ? scenes.filter(item => item.kind !== 'end').map(item => `<option value="${item.position}">${item.chapter} / ${html(item.title)}</option>`).join('')
      : '<option value="">Current session uses an earlier release</option>';
    target.value = previousTarget && [...target.options].some(item => item.value === previousTarget) ? previousTarget : String(row.position);
    metrics.innerHTML = `<dl>
      <dt>Current scene</dt><dd>${html(scene?.title ?? 'Scene ' + (row.position+1))}</dd>
      <dt>Objective</dt><dd>${html(scene?.objective ?? '—')}</dd>
      <dt>Checkpoint</dt><dd>${row.checkpoint+1} ${row.complete ? '· Complete' : ''}</dd>
      <dt>Progress</dt><dd>${row.complete ? '100%' : matching ? Math.floor(100 * row.frontier / Math.max(1,scenes.length-1))+'%' : '—'}</dd>
      <dt>Hints requested</dt><dd>${row.hint_count}</dd><dt>Graphics</dt><dd>${html(row.quality ?? 'Auto')}</dd>
      <dt>Active time</dt><dd>${elapsed} min</dd><dt>Solved objectives</dt><dd>${row.solved_steps.length}</dd><dt>Last objective error</dt><dd>${html(row.last_error ?? '—')}</dd><dt>Connection</dt><dd>${age < 25000 ? 'Recently connected' : 'No recent check-in'}</dd></dl>`;
  }
  async function refresh(quiet = false) {
    const sequence = ++refreshSequence;
    try {
      const oldSessions = data?.sessions.map(row => row.owner).join();
      const next = await request('desk');
      if (signal.aborted || sequence !== refreshSequence || (quiet && busy)) return;
      data = next;
      if (quiet && host.querySelector('[data-session-metrics]') && oldSessions === data.sessions.map(row => row.owner).join()) updateSession();
      else if (quiet && editing && oldSessions !== data.sessions.map(row => row.owner).join()) {
        const status = host.querySelector('.ev-command-result');
        if (status) status.textContent = 'Player participation changed. Refresh status to update the session list.';
      }
      else if (!quiet || !editing) {
        render();
        if (data.archive_ready && !quiet) {
          try {
            const response = await request('shared_archive');
            if (!signal.aborted) { sharedEntries = response.entries; renderShared(); }
          } catch {}
        }
      }
    } catch (error) {
      if (!signal.aborted && !quiet) noticePage(host,'Director Command on standby',
        error.code === 'PGRST202' ? 'Apply the additive Project Everlasting migration to an isolated staging project, then return here.'
          : error.message, '<a class="ev-button ev-primary" href="#/everlasting/progress">Bella’s progress &amp; answers</a> <a class="ev-button ev-secondary" href="#/everlasting/command">Return to Finale Command</a> <button type="button" class="ev-button ev-secondary" data-act="logout">Sign out</button>');
    }
  }
  async function mutate(name,payload,success) {
    if (busy) return;
    busy = true;
    try {
      const feedback = await request(name,payload);
      if (feedback.rate_limited) throw Error('Too many updates. Try again shortly.');
      if (name === 'draft') {
        draftText = undefined;
        draftRevision = undefined;
      }
      result = success;
      editing = false;
      await refresh();
    } catch (error) {
      result = error.message;
      const status = host.querySelector('.ev-command-result');
      if (status) status.textContent = result;
    } finally { busy = false; }
  }
  host.addEventListener('input', event => {
    editing = true;
    const key = event.target.dataset.field;
    if (key) {
      const scenes = parseDraft();
      const scene = scenes[draftIndex];
      if (!scene) return;
      const value = event.target.value;
      if (key === 'world') {
        if (!Object.hasOwn(sceneryPresets,value)) return;
        scene.world = sceneryPresets[value];
      }
      else if (key === 'beats') scene.beats = value.split('\n').filter(Boolean);
      else if (key === 'photos') scene.photos = value.split('\n').filter(line => line.trim()).map(line => {
        const [path,...caption] = line.split('|');
        return { path:path.trim(), alt:caption.join('|').trim() };
      });
      else if (value.trim()) scene[key] = value;
      else delete scene[key];
      const json = host.querySelector('#ev-content');
      json.value = JSON.stringify(scenes,null,2);
      draftText = json.value;
      draftRevision ??= renderedRevision;
    }
    if ((key || event.target.id === 'ev-content') && mediaStatus) {
      mediaStatus = '';
      mediaIssues = [];
      renderMedia();
    }
    if (event.target.id === 'ev-content') {
      draftText = event.target.value;
      draftRevision ??= renderedRevision;
    }
  }, { signal });
  host.addEventListener('change', async event => {
    const source = event.target;
    if (source.id === 'ev-edit-scene') {
      draftIndex = Number(source.value);
      showDraftFields();
    }
    if (source.id === 'ev-content' || source.id === 'ev-scene-world') showDraftFields();
    if (source.id === 'ev-session') {
      selected = source.value;
      updateSession();
    }
    if (source.id === 'ev-package' && source.files[0]) {
      const content = await source.files[0].text();
      if (!signal.aborted) {
        host.querySelector('#ev-content').value = content;
        draftText = content;
        mediaStatus = '';
        mediaIssues = [];
        renderMedia();
        draftRevision ??= renderedRevision;
        draftIndex = 0;
        editing = true;
        showDraftFields();
        host.querySelector('.ev-command-result').textContent = 'Package loaded in the editor. Save the draft to validate it.';
      }
    }
  }, { signal });
  host.addEventListener('submit', async event => {
    const form = event.target;
    if (!form.matches('[data-desk]')) return;
    event.preventDefault();
    const fields = new FormData(form);
    const revision = renderedRevision;
    if (form.dataset.desk === 'approval') {
      await mutate('command',{ command:'start',approval:fields.get('approval') },'Premiere armed for the scheduled Eastern time.');
    }
    if (form.dataset.desk === 'message' || form.dataset.desk === 'music') {
      const music = form.dataset.desk === 'music';
      await mutate('command',{ owner:selected,command:music ? 'music' : event.submitter?.value ?? 'message',
        message:fields.get(music ? 'cue' : 'message') }, 'Live cue accepted.');
    }
    if (form.dataset.desk === 'shared') {
      await mutate('shared_entry',Object.fromEntries(fields),'Shared entry saved.');
    }
    if (form.dataset.desk === 'settings') {
      await mutate('configure', { revision, settings:{
        premiere_at:fields.get('premiere'),difficulty:Number(fields.get('difficulty')),sync:fields.has('sync'),
        safe:fields.has('safe'),live_letter:fields.has('live_letter')
      } }, 'Premiere settings saved.');
    }
    if (form.dataset.desk === 'draft') {
      let scenes;
      try { scenes = JSON.parse(form.querySelector('[data-content]').value); }
      catch { host.querySelector('.ev-command-result').textContent = 'The draft has invalid JSON.'; return; }
      await mutate('draft', { revision:draftRevision ?? revision, scenes }, 'Private scene draft saved.');
    }
    if (form.dataset.desk === 'media' && !busy) {
      busy = true;
      try { await uploadMedia(form,fields); }
      finally { busy = false; }
    }
  }, { signal });
  host.addEventListener('click', async event => {
    const command = event.target.closest('[data-command]')?.dataset.command;
    if (!command || busy) return;
    if (command === 'refresh') return refresh();
    if (command === 'append_expedition') return appendExpedition();
    if (command === 'check_media') {
      busy = true;
      try { await verifyMedia(); }
      finally { busy = false; }
      return;
    }
    if (command === 'preview_jump') { location.hash = '#/everlasting/rehearse/' + host.querySelector('#ev-preview-target').value; return; }
    if (command === 'download') return downloadReport('everlasting-draft.json',host.querySelector('#ev-content').value);
    if (command === 'publish') {
      const draft = host.querySelector('[data-content]').value;
      if (draft.trim() !== JSON.stringify(data.settings.draft,null,2)) {
        host.querySelector('.ev-command-result').textContent = 'Save the private draft before publishing it to rehearsal.';
        return;
      }
      if (data.settings.armed) {
        host.querySelector('.ev-command-result').textContent = 'Close live access before publishing a new release.';
        return;
      }
      return mutate('publish',{ revision:data.settings.revision },'Release published for rehearsal. Restart your rehearsal to load it.');
    }
    if (command === 'rollback') return mutate('rollback',{
      revision:data.settings.revision,restore:Number(host.querySelector('#ev-rollback').value)
    },'Configuration restored. Live access is disarmed.');
    if (command === 'preview_reset' || command === 'cleanup') return mutate(command,{},'Rehearsal data updated.');
    const value = host.querySelector('#ev-target')?.value;
    const position = value ? Number(value) : null;
    return mutate('command',{ command,owner:selected,position },'Command accepted.');
  }, { signal });
  noticePage(host,'Opening Director Command','Checking your Director clearance.');
  refresh();
  const timer = setInterval(() => { if (!busy && !document.hidden) refresh(true); }, 10000);
  return () => { stop.abort(); clearInterval(timer); };
}
