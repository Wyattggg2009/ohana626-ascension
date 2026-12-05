import { Atmosphere, Soundstage } from './atmosphere.js';
import { difficulties, html, preferences, savePreferences, settingsPanel } from './ui.js';

const pad = value => String(value).padStart(2, '0');
const safeArt = new Set(['signal','facility','alarm','amber','cyan','indigo','collapse','void','frost','aurora','blackout']);
const focusTitle = host => host.querySelector('[data-scene-title]')?.focus({ preventScroll:true });
const paragraph = value => value ? `<p>${html(value)}</p>` : '';
const locationHref = (mode, section = 'play') => '#/everlasting/' + (mode === 'preview' ? 'rehearse' : section);
const buttons = (command, label, primary = false, more = '') => `<button type="button" class="ev-button ${primary ? 'ev-primary' : 'ev-secondary'}" data-run="${command}" ${more}>${label}</button>`;

export function noticePage(host, title, copy, links = '') {
  host.innerHTML = `<main class="ev ev-notice"><div><span class="ev-small ev-purple">OHANA–626 / PROJECT EVERLASTING</span>
    <h1>${html(title)}</h1><p>${html(copy)}</p><div class="ev-actions">${links}</div></div></main>`;
}

class EventRun {
  constructor(host, options) {
    Object.assign(this, options);
    this.host = host;
    this.settings = preferences();
    this.sound = new Soundstage(this.settings);
    this.paused = false;
    this.beat = 0;
    this.selected = [];
    this.point = { x: 49, y: 80 };
    this.abort = new AbortController();
    const { signal } = this.abort;
    host.addEventListener('click', event => this.click(event), { signal });
    host.addEventListener('submit', event => this.form(event), { signal });
    host.addEventListener('change', event => this.change(event), { signal });
    window.addEventListener('keydown', event => this.key(event), { signal });
    window.addEventListener('online', () => this.reload(), { signal });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) this.world?.pause(this.isPaused);
    }, { signal });
    this.poll = setInterval(() => {
      if (!document.hidden && !this.busy) this.reload(true);
    }, 8000);
    this.reload();
  }
  get closed() { return this.abort.signal.aborted; }
  get isPaused() { return this.paused || this.state?.paused; }
  get scene() { return this.state?.scene; }
  get options() { return this.scene.options ?? this.scene.nodes ?? []; }
  get quality() { return this.state?.safe ? 'Low' : this.settings.quality; }
  get field() { return this.scene?.kind === 'field'; }
  get isReplay() { return Number.isInteger(this.replay); }
  async api(action, payload = {}) {
    const result = await this.request(action, { mode:this.mode, ...payload });
    if (result?.rate_limited) throw new Error('Too many requests. Try again in a moment.');
    return result;
  }
  async reload(quiet = false) {
    if (this.closed || this.loading || this.busy || (quiet && this.isReplay)) return;
    this.loading = true;
    try {
      if (this.pending && !this.isReplay) {
        await this.send(this.pending);
        return;
      }
      const jump = Number.isInteger(this.previewPosition) && !this.state;
      const operation = this.isReplay ? 'replay' : jump ? 'preview_jump' : 'read';
      const query = this.isReplay ? { position:this.replay } : jump ? { position:this.previewPosition } : {};
      const state = await this.api(operation, query);
      if (this.closed) return;
      if (!state?.scene) {
        const msg = state?.sealed
          ? 'Complete Day 20, unseal the final Storybook, and return at the authorized premiere time.'
          : 'The Director can prepare the event in OHANA Director Command.';
        this.state = null;
        this.world?.destroy();
        this.sound.stopVoice();
        noticePage(this.host, state?.sealed ? 'Transmission sealed' : 'Transmission on standby', msg,
          `<a class="ev-button ev-primary" href="#/${this.mode === 'preview' ? 'everlasting/command' : 'everlasting'}">Return to station</a>
            ${this.mode === 'live' ? '<a class="ev-button ev-secondary" href="#/vault">Open Storybook ↗</a>' : ''}`);
        return;
      }
      this.link(false);
      const previous = this.state;
      if (!previous || previous.position !== state.position || previous.revision !== state.revision
        || previous.difficulty !== state.difficulty || previous.safe !== state.safe || previous.paused !== state.paused
        || previous.scene?.letter !== state.scene.letter || previous.scene?.caption !== state.scene.caption) {
        this.take(state, !previous || previous.position !== state.position || previous.difficulty !== state.difficulty
          || previous.revision !== state.revision && !state.effect);
      }
    } catch (error) {
      if (this.closed) return;
      if (!this.scene && this.mode === 'preview' && ['PGRST202','42883'].includes(error.code)) {
        clearInterval(this.poll);
        noticePage(this.host, 'Everlasting rehearsal setup pending',
          'The new site build is available. Its private rehearsal needs the Everlasting Supabase migration and scene package.',
          '<a class="ev-button ev-primary" href="#/legacy-finale-rehearsal">Open the original rehearsal ↗</a><a class="ev-button ev-secondary" href="#/admin">Director deck</a>');
        return;
      }
      if (this.scene) this.link(true, this.pending ? 'Checkpoint queued. Reconnecting…' : 'Connection interrupted. Reconnecting…');
      else noticePage(this.host, 'Signal interrupted', 'The secure event connection is unavailable. This page will retry automatically.',
        `<a class="ev-button ev-secondary" href="#/everlasting">Return to station</a>`);
    } finally {
      this.loading = false;
    }
  }
  link(offline, message = '') {
    const status = this.host.querySelector('[data-link-state]');
    if (status) {
      status.textContent = offline ? message : this.isReplay ? 'Replay' : 'Checkpoint linked';
      status.classList.toggle('ev-offline', offline);
    }
  }
  take(state, reset = true) {
    if (this.closed) return;
    this.state = state;
    if (reset) {
      this.beat = 0;
      this.selected = [];
      this.point = { x:49, y:80 };
      clearTimeout(this.round);
      this.feedback = '';
      this.sound.stopVoice();
    }
    this.render(reset);
    if (reset && this.entered) this.sound.speak(this.scene, this.asset);
    if (state.effect === 'dialogue' && this.entered) this.sound.speak(this.scene, this.asset);
    if (state.effect === 'effect' || state.effect === 'cinematic') this.pulse();
  }
  pulse() {
    this.sound.cue('impact');
    const stage = this.host.querySelector('.ev-stage');
    if (!stage || this.settings.reduced) return;
    stage.classList.remove('ev-impact');
    requestAnimationFrame(() => stage.classList.add('ev-impact'));
  }
  render(focus = false) {
    this.world?.destroy();
    const { scene } = this.state;
    const theme = safeArt.has(scene.theme) ? scene.theme : 'signal';
    this.sound.mood(theme, theme === 'blackout' || scene.kind === 'end');
    this.sound.pause(this.isPaused);
    if (scene.kind === 'end') {
      this.host.innerHTML = `<main class="ev ev-end" data-scene-title tabindex="-1">${[scene.title, ...(scene.beats ?? [])].map((text,index) => index===2
        ? `<p><a href="#/everlasting/${this.mode === 'preview' ? 'command' : 'archive'}">${html(text)}</a></p>`
        : `<p>${html(text)}</p>`).join('')}</main>`;
      if (focus) focusTitle(this.host);
      return;
    }
    const title = html(scene.title);
    const chapter = Number(scene.chapter) || 1;
    const cues = [scene.caption, ...(scene.beats ?? [])].filter(Boolean);
    const note = cues[Math.min(this.beat, cues.length - 1)] ?? '';
    const previousOption = this.settingsOpen;
    this.host.innerHTML = `<main class="ev ev-run" data-theme="${theme}" data-reduced="${this.settings.reduced}" data-quality="${html(this.quality)}">
      <header class="ev-run-bar"><a class="ev-run-exit" href="#/${this.mode === 'preview' ? 'everlasting/command' : this.isReplay ? 'everlasting/archive' : 'everlasting'}">← Exit</a>
      <span class="ev-small">OHANA–626 <span aria-hidden="true">/</span> ${this.mode === 'preview' ? 'DIRECTOR REHEARSAL' : 'PROJECT EVERLASTING'}</span>
      <div class="ev-run-tools">${buttons('pause', this.paused ? 'Resume' : 'Pause')}${buttons('settings', 'Settings', false, 'aria-controls="ev-settings" aria-expanded="' + Boolean(previousOption) + '"')}
      <button type="button" class="ev-run-full" data-run="fullscreen" aria-label="Toggle fullscreen" ${document.fullscreenEnabled ? '' : 'hidden'}>⛶</button></div></header>
      <section class="ev-stage">
        <div class="ev-stage-back"></div><canvas class="ev-canvas" aria-hidden="true"></canvas>
        <div class="ev-stage-top">
          <div class="ev-small ev-purple">CHAPTER ${pad(chapter)} / 10 ${scene.section ? ' <span aria-hidden="true">·</span> ' + html(scene.section) : ''}</div>
          <span class="ev-connection" data-link-state>${this.isReplay ? 'Replay' : 'Checkpoint linked'}</span>
        </div>
        <div class="ev-stage-layout ${this.field ? 'ev-field-layout' : ''}" ${this.isPaused ? 'inert' : ''}>
          <div class="ev-briefing">
            <h1 data-scene-title tabindex="-1">${title}</h1>
            ${scene.speaker ? '<p class="ev-small ev-speaker">' + html(scene.speaker) + '</p>' : ''}
            ${note ? '<p class="ev-caption" data-caption>' + html(note) + '</p>' : ''}
            ${cues.length > 1 ? `<span class="ev-caption-index" data-caption-index>Line ${this.beat + 1} of ${cues.length}</span>` : ''}
            ${scene.audio || this.settings.narration ? '<button type="button" class="ev-text-button" data-run="voice">Play narration ↗</button>' : ''}
            ${this.field ? this.fieldKey() : ''}
          </div>
          ${this.scenePanel()}
        </div>
        <footer class="ev-stage-foot"><progress aria-label="Event progress" value="${this.state.position}" max="${Math.max(1,this.state.total-1)}"></progress>
          <span>${pad(this.state.position+1)} / ${pad(this.state.total)}</span>
          ${this.state.fragments?.length ? '<span class="ev-inventory" aria-label="Recovered fragments">' + this.state.fragments.map(html).join(' · ') + '</span>' : ''}
          <span class="ev-run-difficulty">${difficulties[this.state.difficulty]}</span></footer>
        ${this.isPaused ? `<div class="ev-pause"><div><h2>${this.state.paused ? 'Transmission paused' : 'Playback paused'}</h2>
          ${this.state.paused ? '<p>Waiting for the Director to resume the event.</p>' : buttons('pause','Resume playback',true)}</div></div>` : ''}
      </section>
      ${settingsPanel(this.settings, this.state.safe)}
      <p class="ev-run-status" role="status" data-run-status>${html(this.feedback ?? '')}</p>
    </main>`;
    const panel = this.host.querySelector('#ev-settings');
    panel.hidden = !previousOption;
    const canvas = this.host.querySelector('canvas');
    this.world = new Atmosphere(canvas, theme, this.quality, this.settings.reduced);
    this.world.pause(this.isPaused);
    this.loadMedia();
    if (focus) focusTitle(this.host);
  }
  fieldKey() {
    return `<p class="ev-controls-hint">Tap a station or use <kbd>W A S D</kbd> or arrows to move, then <kbd>E</kbd> to interact.</p>
      <ul class="ev-field-log">${(this.scene.nodes ?? []).map(node => `<li><span>${html(node.label)}</span> ${html(node.note)}</li>`).join('')}</ul>`;
  }
  scenePanel() {
    const scene = this.scene;
    let panel = '';
    if (this.field) {
      panel = `<div class="ev-field" role="group" aria-label="Facility exploration map">
        <div class="ev-field-geometry" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
        <div class="ev-avatar" aria-hidden="true" style="--x:${this.point.x}%;--y:${this.point.y}%"><span></span></div>
        ${(scene.nodes ?? []).map(node => `<button type="button" data-run="node" data-node="${html(node.id)}" class="ev-node"
          style="--x:${Number(node.x) || 0}%;--y:${Number(node.y) || 0}%" aria-pressed="${this.selected.includes(node.id)}">
          <span class="ev-node-light" aria-hidden="true">◇</span><span>${html(node.label)}</span></button>`).join('')}
      </div>`;
    }
    if (scene.kind === 'puzzle' && scene.mechanic !== 'cipher') {
      panel = '<div class="ev-options">' + this.options.map(option => `<button type="button" class="ev-option"
        data-run="node" data-node="${html(option.id)}" aria-pressed="${this.selected.includes(option.id)}">
        <b>${html(option.label)}</b>${option.note ? '<small>' + html(option.note) + '</small>' : ''}</button>`).join('') + '</div>';
    }
    if (['cipher','evidence'].includes(scene.mechanic) || scene.kind === 'response') {
      panel += `<form class="ev-answer" data-ev-answer>
        <label for="ev-answer-field">${scene.kind === 'response' ? 'Your response' : 'Enter the recovered key'}</label>
        ${scene.kind === 'response'
          ? '<textarea id="ev-answer-field" rows="4" maxlength="1500" required></textarea>'
          : '<input id="ev-answer-field" required maxlength="120" autocomplete="off" spellcheck="false" placeholder="Recovered key">'}
        <button type="submit" class="ev-button ev-primary">${scene.kind === 'response' ? 'Send response' : 'Verify key'} ↗</button>
      </form>`;
    }
    const evidence = scene.evidence?.length ? `<div class="ev-evidence">${scene.evidence.map(item => `<span>DAY ${pad(item.day)} <b>${html(item.stamp ?? '—')}</b></span>`).join('')}</div>` : '';
    if (scene.kind === 'archive') {
      panel = `<div class="ev-letter">${paragraph(scene.letter)}${paragraph(scene.envelope)}
        ${(scene.photos ?? []).map(photo => `<figure><img loading="lazy" alt="${html(photo.alt)}" data-asset="${html(photo.path)}"><figcaption>${html(photo.alt)}</figcaption></figure>`).join('')}
        ${scene.unlock ? buttons('certificate', 'Download certificate ↗') : ''}</div>`;
    }
    if (scene.timeline?.length) panel += `<ol class="ev-timeline">${scene.timeline.map(entry => `<li><b>${html(entry.date)}</b> ${html(entry.label)}</li>`).join('')}</ol>`;
    if (scene.kind === 'credits') panel = `<div class="ev-credits">${(scene.credits ?? []).map(paragraph).join('')}</div>`;
    const interactive = ['field','puzzle'].includes(scene.kind) && !['cipher','evidence'].includes(scene.mechanic);
    const lock = this.selected.length !== (scene.size ?? 1) ? 'disabled' : '';
    const controls = interactive
      ? `<div class="ev-selected" data-selected></div><div class="ev-actions">
        ${buttons('verify', 'Verify sequence ↗', true, lock)}
        ${buttons('clear', 'Clear')}${this.isReplay ? '' : buttons('hint','Hint')}</div>`
      : ['cipher','evidence'].includes(scene.mechanic)
        ? (this.isReplay ? '' : buttons('hint','Hint'))
        : scene.kind === 'response' ? '' : this.storyControls();
    return `<div class="ev-scene-panel ${panel || scene.objective ? 'ev-panel-bg' : ''}">
      ${scene.objective ? '<p class="ev-small ev-purple">OBJECTIVE</p><h2>' + html(scene.objective) + '</h2>' : ''}
      ${scene.clue ? '<p class="ev-clue">' + html(scene.clue) + '</p>' : ''}
      ${interactive ? '<p class="ev-controls-hint">' + (scene.size === 1 ? 'Select the last step described in the clue.' : 'Select ' + scene.size + ' stations in order.') + '</p>' : ''}
      ${evidence}${panel}${controls}
      ${this.state.hint ? '<p class="ev-hint" role="status">' + html(this.state.hint) + '</p>' : ''}
    </div>`;
  }
  storyControls() {
    const more = this.beat < (this.scene.beats?.length ?? 0);
    const controls = more ? buttons('beat', 'Continue ↗', true)
      : buttons('next', this.scene.next_label ? html(this.scene.next_label) + ' ↗' : this.entered ? 'Continue ↗' : 'Begin transmission ↗', true);
    return `<div class="ev-actions" data-story-controls>${controls}
      ${this.scene.kind === 'credits' ? buttons('credits-replay','Replay credits') + buttons('next','Skip credits') : ''}
      ${this.scene.kind === 'museum' && this.state.completed && !this.isReplay ? '<a class="ev-button ev-secondary" href="#/everlasting/archive">Open archive</a>' : ''}</div>`;
  }
  async loadMedia() {
    const wrapper = this.host.querySelector('.ev-stage');
    const assets = [...this.host.querySelectorAll('[data-asset]')].map(img => [img.dataset.asset,img]);
    if (this.scene.art) assets.push([this.scene.art, null]);
    await Promise.all(assets.map(async ([path, image]) => {
      try {
        const url = await this.asset(path);
        if (this.closed || !wrapper?.isConnected) return;
        if (image) image.src = url;
        else {
          wrapper.classList.add('ev-stage-art');
          wrapper.querySelector('.ev-stage-back').style.backgroundImage = `linear-gradient(90deg,#0b0913d9,transparent),url("${encodeURI(url)}")`;
        }
      } catch {
        if (image?.isConnected) image.replaceWith(document.createTextNode(image.alt));
      }
    }));
  }
  say(message) {
    this.feedback = message;
    const area = this.host.querySelector('[data-run-status]');
    if (area) area.textContent = message;
  }
  updateSelection() {
    this.host.querySelectorAll('[data-node]').forEach(el => el.setAttribute('aria-pressed', this.selected.includes(el.dataset.node)));
    const work = this.host.querySelector('[data-selected]');
    if (work) work.textContent = this.selected.map(id => this.options.find(option => option.id === id)?.label ?? id).join(' → ');
    const verify = this.host.querySelector('[data-run="verify"]');
    if (verify) verify.disabled = this.selected.length !== (this.scene.size ?? 1);
  }
  node(id) {
    const option = this.options.find(item => item.id === id);
    if (!option || this.isPaused) return;
    if (this.field) this.move(Number(option.x), Number(option.y));
    if (this.scene.size === 1) this.selected = [id];
    else if (this.selected.length < this.scene.size) this.selected.push(id);
    this.sound.cue();
    this.updateSelection();
    this.say(option.note ?? '');
    if (this.scene.window && !this.round && this.selected.length === 1) {
      this.round = setTimeout(() => {
        this.round = null;
        if (this.isPaused || this.closed || this.pending) return;
        this.selected = [];
        this.updateSelection();
        this.say('Relay window expired. Rebuild the sequence and try again.');
      }, this.scene.window * 1000);
    }
  }
  move(x, y) {
    this.point = { x: Math.min(95, Math.max(5, x)), y: Math.min(95, Math.max(5, y)) };
    const avatar = this.host.querySelector('.ev-avatar');
    avatar?.style.setProperty('--x', this.point.x + '%');
    avatar?.style.setProperty('--y', this.point.y + '%');
  }
  key(event) {
    if (event.target?.closest?.('input,textarea,select,button,a')) return;
    if (event.key === 'Escape' && this.scene?.kind === 'end') {
      location.hash = this.mode === 'preview' ? '#/everlasting/command' : '#/everlasting/archive';
      return;
    }
    if (!this.field || this.isPaused) return;
    const key = event.key.toLowerCase();
    const vectors = { arrowup:[0,-3], w:[0,-3], arrowdown:[0,3], s:[0,3], arrowleft:[-3,0], a:[-3,0], arrowright:[3,0], d:[3,0] };
    const vector = vectors[key];
    if (vector) {
      event.preventDefault();
      this.move(this.point.x + vector[0], this.point.y + vector[1]);
    }
    if (key === 'e') {
      const nearby = this.options.find(node => Math.hypot(node.x - this.point.x, node.y - this.point.y) < 14);
      if (nearby) this.node(nearby.id);
      else this.say('Move closer to a station.');
    }
  }
  async click(event) {
    const target = event.target.closest('[data-run]');
    if (!target || !this.scene) return;
    const action = target.dataset.run;
    if (!this.entered) { this.entered = true; this.sound.enable(); }
    if (action === 'settings') {
      this.settingsOpen = !this.settingsOpen;
      target.setAttribute('aria-expanded', this.settingsOpen);
      this.host.querySelector('#ev-settings').hidden = !this.settingsOpen;
      if (this.settingsOpen) this.host.querySelector('#ev-settings select')?.focus();
    }
    if (action === 'fullscreen') {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await this.host.requestFullscreen();
      } catch { this.say('Fullscreen is unavailable on this device.'); }
    }
    if (action === 'pause') {
      this.paused = !this.paused;
      clearTimeout(this.round);
      this.round = null;
      this.render();
      return;
    }
    if (this.isPaused || this.pending || this.busy) return;
    if (action === 'voice') this.sound.speak(this.scene, this.asset);
    if (action === 'node') this.node(target.dataset.node);
    if (action === 'clear') {
      this.selected = [];
      clearTimeout(this.round);
      this.round = null;
      this.updateSelection();
      this.say('');
    }
    if (action === 'beat' || action === 'credits-replay') {
      this.beat = action === 'beat' ? this.beat + 1 : 0;
      const cues = [this.scene.caption, ...(this.scene.beats ?? [])].filter(Boolean);
      const caption = this.host.querySelector('[data-caption]');
      if (caption) caption.textContent = cues[this.beat] ?? '';
      const index = this.host.querySelector('[data-caption-index]');
      if (index) index.textContent = 'Line ' + (this.beat + 1) + ' of ' + cues.length;
      const controls = this.host.querySelector('[data-story-controls]');
      if (controls) {
        controls.outerHTML = this.storyControls();
        this.host.querySelector('[data-story-controls] button')?.focus();
      }
      if (action === 'credits-replay') {
        const credits = this.host.querySelector('.ev-credits');
        credits?.getAnimations().forEach(animation => { animation.currentTime = 0; animation.play(); });
      }
    }
    if (action === 'verify' || action === 'next') {
      const answer = action === 'verify' ? this.selected.slice() : null;
      await this.act(answer);
    }
    if (action === 'hint') {
      try {
        const state = await this.api('hint', { revision:this.state.revision });
        if (state.scene) {
          this.state = state;
          let hint = this.host.querySelector('.ev-hint');
          if (!hint) {
            hint = document.createElement('p');
            hint.className = 'ev-hint';
            hint.setAttribute('role','status');
            this.host.querySelector('.ev-scene-panel')?.append(hint);
          }
          hint.textContent = state.hint || 'No additional hint for this objective.';
        } else if (state.conflict || state.paused) await this.reload();
      } catch (error) { this.say(error.message); }
    }
    if (action === 'certificate') this.download();
  }
  async form(event) {
    if (!event.target.matches('[data-ev-answer]')) return;
    event.preventDefault();
    if (!this.isPaused && !this.busy && !this.pending) {
      const value = event.target.querySelector('#ev-answer-field').value.trim();
      const answer = this.scene.mechanic === 'evidence' ? value.toUpperCase().split(/[\s,]+/).filter(Boolean)
        : this.scene.mechanic === 'cipher' ? value.toLowerCase().replace(/[^a-z0-9]/g,'') : value;
      await this.act(answer);
    }
  }
  change(event) {
    const { pref } = event.target.dataset;
    if (!pref) return;
    const value = event.target.type === 'checkbox' ? event.target.checked
      : event.target.type === 'range' ? Number(event.target.value) : event.target.value;
    this.settings[pref] = value;
    savePreferences(this.settings);
    this.sound.apply();
    if (pref === 'quality' || pref === 'reduced') {
      this.render();
      this.host.querySelector('[data-pref="' + pref + '"]')?.focus();
      if (!this.isReplay) this.api('telemetry',{ quality:this.quality }).catch(() => {});
    }
  }
  async act(answer) {
    if (this.busy || this.pending || this.isPaused) return;
    if (this.isReplay) {
      this.busy = true;
      try {
        const reply = await this.api('replay_check', { position:this.replay, answer });
        if (!this.closed && reply.correct) location.hash = '#/everlasting/replay/' + (this.replay + 1);
        else this.say('That sequence does not match. Check the clue and try again.');
      } catch (error) { this.say(error.message); }
      finally { this.busy = false; }
      return;
    }
    const request = crypto.randomUUID();
    this.pending = { revision:this.state.revision, difficulty:this.state.difficulty, request, answer, quality:this.quality };
    this.host.querySelectorAll('[data-run="next"],[data-run="verify"],[data-ev-answer] button').forEach(el => { el.disabled = true; });
    await this.send(this.pending);
  }
  async send(payload) {
    this.busy = true;
    try {
      const result = await this.request('act', { mode:this.mode, ...payload });
      if (this.closed) return;
      this.pending = null;
      if (result.correct === false || result.rate_limited) {
        this.host.querySelectorAll('[data-run="next"],[data-run="verify"],[data-ev-answer] button').forEach(el => { el.disabled = false; });
        this.say(result.rate_limited ? 'Too many attempts. Wait a moment and try again.' : 'That combination does not match. Check the clue and try again.');
        this.sound.cue('impact');
      } else if (result.conflict || result.paused || result.sealed) {
        this.busy = false;
        this.loading = false;
        await this.reload();
      } else if (result.scene) {
        clearTimeout(this.round);
        this.round = null;
        this.take(result);
        this.sound.cue();
      }
    } catch (error) {
      if (this.closed) return;
      if (error.code && error.code !== 'NETWORK') {
        this.pending = null;
        this.say(error.message);
        this.host.querySelectorAll('[data-run="next"],[data-run="verify"],[data-ev-answer] button').forEach(el => { el.disabled = false; });
      } else {
        this.link(true, 'Checkpoint queued. Reconnecting…');
        this.say('Your last action is queued on this page and will retry when the connection returns.');
      }
    } finally {
      this.busy = false;
    }
  }
  download() {
    downloadReport('ohana-626-certificate.txt', this.scene.unlock + '\n');
  }
  destroy() {
    this.abort.abort();
    clearInterval(this.poll);
    clearTimeout(this.round);
    this.sound.destroy();
    this.world?.destroy();
    if (document.fullscreenElement === this.host) document.exitFullscreen?.().catch(() => {});
  }
}

export function downloadReport(filename, content) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([content], { type:'text/plain;charset=utf-8' }));
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

export function mountRun(host, options) {
  noticePage(host,'Acquiring transmission','Verifying event authorization and checking your last checkpoint.');
  const run = new EventRun(host, options);
  return () => run.destroy();
}
