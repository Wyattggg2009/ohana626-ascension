import { cutFor, cutMarkup, pathMarkup } from './event-cut.js?v=narrator-3';
import { comedy, anniversaryNote } from './comedy.js?v=narrator-3';
import { choiceReaction,restartReaction } from './narrator.js?v=narrator-3';
import { adventureScenes, nextFilmChoice, validTrail } from './film-story.js?v=narrator-3';
import { premiereAccess } from './entry.js';
import { eventFilms, sceneFilm, showFilm } from './event-films.js';
import { expeditionArt, expeditionImage } from './expedition-media.js';
import { Atmosphere, Soundstage } from './atmosphere.js?v=expedition';
import { calendar, downloadCertificate, sceneObjects, visualLayer } from './presentation.js';
import { captionDuration, dateDials, isFilmScene, lights, linesFor, transcript } from './cinema.js';
import { difficulties, html, preferences, savePreferences, settingsPanel } from './ui.js?v=locations';

const pad = value => String(value).padStart(2, '0');
const safeArt = new Set(['signal','facility','alarm','amber','cyan','indigo','collapse','void','frost','aurora','blackout']);
const worldModes = new Set(['gate','crossing','horizon','afterglow','courtyard']);
const focusTitle = host => host.querySelector('[data-scene-title]')?.focus({ preventScroll:true });
const paragraph = value => value ? `<p>${html(value)}</p>` : '';
const buttons = (command, label, primary = false, more = '') => `<button type="button" class="ev-button ${primary ? 'ev-primary' : 'ev-secondary'}" data-run="${command}" ${more}>${label.replace(/ ↗$/,' <span aria-hidden="true">↗</span>')}</button>`;

function expeditionPostcards() {
  return `<section class="ev-postcards" aria-label="Expedition postcards">
    ${Object.entries(expeditionArt).map(([location,{name,alt}])=>`<figure>
      <img src="${expeditionImage(location,true)}" alt="${html(alt)}" width="768" height="256">
      <figcaption><a class="ev-button ev-secondary" download="OHANA-626-${location}.webp"
        href="${expeditionImage(location,false)}">Download ${html(name)} artwork</a></figcaption>
    </figure>`).join('')}
  </section>`;
}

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
    this.pathKey='everlasting-video-path-v1-'+this.mode;
    this.trail=['bridge'];
    if (this.filmStory) {
      try { this.trail=validTrail(JSON.parse(localStorage.getItem(this.pathKey))); } catch {}
    }
    const { signal } = this.abort;
    host.addEventListener('click', event => this.click(event), { signal });
    host.addEventListener('submit', event => this.form(event), { signal });
    host.addEventListener('change', event => this.change(event), { signal });
    window.addEventListener('keydown', event => this.key(event), { signal });
    window.addEventListener('online', () => this.reload(), { signal });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.cut?.pause();
      this.world?.pause(Boolean(this.cinema || this.filmDialog) || document.hidden || this.isPaused);
      this.cinema?.pause(Boolean(this.filmDialog) || document.hidden || this.isPaused || !this.entered);
      this.sound.pause(Boolean(this.filmDialog) || document.hidden || this.isPaused);
      this.scheduleCaption();
      if (!document.hidden) this.reload(true);
    }, { signal });
    if (this.practiceScenes) {
      this.takePractice(this.practiceStart ?? 0);
      return;
    }
    this.poll = setInterval(() => {
      if (!document.hidden && !this.busy) this.reload(true);
    }, 8000);
    this.clock = setInterval(() => this.refreshCounter(), 15000);
    this.reload();
  }
  takePractice(position) {
    this.take({
      scene:this.practiceScenes[position], position, revision:position,
      total:this.practiceScenes.length, difficulty:0, modern:true
    });
  }
  get station() {
    return this.mode === 'preview' ? '#/everlasting/command' : this.isReplay ? '#/everlasting/archive' : '#/everlasting';
  }
  get eventVideo() { return !this.practiceScenes; }
  get filmStory() { return this.eventVideo && !this.isReplay; }
  get pathChoice() {
    if (!this.filmStory || !this.scene) return undefined;
    return nextFilmChoice(this.trail,this.state.position,this.state.total,this.scene.kind==='end');
  }
  saveFilmPath() {
    try { localStorage.setItem(this.pathKey,JSON.stringify(this.trail)); } catch {}
  }
  get statusLabel() {
    return this.practiceScenes ? 'Device practice' : this.isReplay ? 'Replay' : 'Checkpoint linked';
  }
  get closed() { return this.abort.signal.aborted; }
  get isPaused() { return this.paused || this.state?.paused; }
  get scene() { return this.state?.scene; }
  get options() { return this.scene.options ?? this.scene.nodes ?? []; }
  get quality() { return this.state?.safe ? 'Low' : this.settings.quality; }
  get tidePuzzle() { return this.scene?.mechanic==='sequence' && this.scene.world?.location==='grotto'; }
  get field() { return this.scene?.kind === 'field'; }
  get gesture() { return this.scene?.mechanic === 'gesture'; }
  get dial() { return this.scene?.pace?.interaction === 'date' && this.state?.difficulty !== 4; }
  get isReplay() { return Number.isInteger(this.replay); }
  async api(action, payload = {}) {
    const result = await this.request(action, { mode:this.mode, ...payload });
    if (result?.rate_limited) throw new Error('Too many requests. Try again in a moment.');
    return result;
  }
  async reload(quiet = false) {
    if (this.practiceScenes || this.closed || this.loading || this.busy || (quiet && this.isReplay)) return;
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
        this.filmDialog?.close();
        this.filmDialog = null;
        this.stopCut();
        if (!state?.sealed && !state?.unconfigured) throw Error('Unexpected event response');
        this.state = null;
        this.world?.destroy();
        this.world = undefined;
        this.cinema?.destroy();
        this.cinema = undefined;
        this.sound.stopVoice();
        this.sound.pause(true);
        await this.showStandby(state);
        return;
      }
      this.link(false);
      const previous = this.state;
      this.syncClock(state);
      this.refreshCounter();
      if (!previous || previous.position !== state.position || previous.revision !== state.revision
        || previous.difficulty !== state.difficulty || previous.safe !== state.safe || previous.paused !== state.paused
        || previous.share !== state.share || previous.standalone !== state.standalone
        || previous.music !== state.music || previous.message !== state.message
        || previous.scene?.letter !== state.scene.letter || previous.scene?.caption !== state.scene.caption) {
        this.take(state, !previous || previous.position !== state.position || previous.difficulty !== state.difficulty
          || previous.revision !== state.revision && !state.effect);
      }
    } catch (error) {
      if (this.closed) return;
      if (!this.scene && this.isReplay && error.code === '42501') {
        noticePage(this.host,'Replay sealed','Complete the final transmission before replaying scenes.',
          '<a class="ev-button ev-primary" href="#/everlasting/play">Return to the event ↗</a>');
        return;
      }
      if (!this.scene && this.mode === 'preview' && ['PGRST202','42883'].includes(error.code)) {
        clearInterval(this.poll);
        noticePage(this.host, 'Everlasting rehearsal setup pending',
          'The new site build is available. Its private rehearsal needs the Everlasting Supabase migration and scene package.',
          '<a class="ev-button ev-primary" href="#/legacy-finale-rehearsal">Open the original rehearsal ↗</a><a class="ev-button ev-secondary" href="#/admin">Director deck</a>');
        return;
      }
      if (this.scene) this.link(true, this.pending ? 'Checkpoint queued. Reconnecting…' : 'Connection interrupted. Reconnecting…');
      else noticePage(this.host,'Signal interrupted','The secure event connection is unavailable. This page will retry automatically.',
        buttons('retry-link','Retry connection',true)+'<a class="ev-button ev-secondary" href="#/everlasting">Return to station</a>');
    } finally {
      this.loading = false;
    }
  }
  async showStandby(state) {
    const links = '<a class="ev-button ev-secondary" href="#/everlasting">Return to station</a>';
    if (this.isReplay) {
      noticePage(this.host,'Replay sealed','Complete the final transmission before replaying scenes.',links);
      return;
    }
    if (this.mode === 'preview') {
      noticePage(this.host,'Rehearsal on standby','Publish a scene package to rehearsal in Director Command.',
        '<a class="ev-button ev-primary" href="#/everlasting/command">Director Command ↗</a>');
      return;
    }
    if (state.unconfigured) {
      noticePage(this.host,'Premiere on standby','The Director is preparing the premiere release.',links);
      return;
    }
    if (this.getStatus && (!this.checkedSignalAt || performance.now()-this.checkedSignalAt>30000)) {
      this.checkedSignalAt=performance.now();
      this.premiereSignal=await this.getStatus().catch(()=>null);
    }
    if (this.closed) return;
    const { title,copy }=premiereAccess(this.premiereSignal);
    const options = '<a class="ev-button ev-primary" href="#/everlasting/adventure">Play the interactive video ↗</a>'
      + '<a class="ev-button ev-secondary" href="#/vault">Open Storybook ↗</a>' + links;
    if (this.host.querySelector('.ev-notice h1')?.textContent !== title) noticePage(this.host,title,copy,options);
    else this.host.querySelector('.ev-notice p').textContent=copy;
  }
  syncClock(state) {
    const time = Date.parse(state.server_time);
    if (Number.isFinite(time)) this.serverClock = time - performance.now();
  }
  link(offline, message = '') {
    const status = this.host.querySelector('[data-link-state]');
    if (status) {
      status.textContent = offline ? message : this.statusLabel;
      status.classList.toggle('ev-offline', offline);
    }
  }
  take(state, reset = true) {
    if (this.closed) return;
    if (this.state?.position !== state.position) {
      this.explore3d=false;
      this.branchCutPosition=undefined;
      this.narratorReply='';
      this.suspendedCut=undefined;
    }
    const newEffect = state.revision !== this.state?.revision ? state.effect : undefined;
    this.state = state;
    if (reset) {
      this.cinemaPosition = null;
      this.beat = 0;
      this.object = undefined;
      this.selected = [];
      this.point = { x:49, y:80 };
      clearTimeout(this.round);
      this.round = null;
      this.feedback = '';
      this.sound.stopVoice();
    }
    this.syncClock(state);
    this.render(reset);
    if (this.entered && (reset || ['dialogue','narration'].includes(newEffect)) && (!this.cut || this.cut.paused)) this.playVoice();
    if (newEffect === 'effect' || newEffect === 'cinematic') this.pulse();
  }
  pulse() {
    this.sound.cue('impact');
    const stage = this.host.querySelector('.ev-stage');
    if (!stage || this.settings.reduced) return;
    stage.classList.remove('ev-impact');
    requestAnimationFrame(() => stage.classList.add('ev-impact'));
  }
  render(focus = false) {
    this.filmDialog?.close();
    this.filmDialog = null;
    const previousCut=this.stopCut();
    this.world?.destroy();
    this.world = undefined;
    if (this.cinema && this.cinemaPosition === this.state.position) this.cinemaPose = this.cinema.pose();
    else if (this.cinemaPosition !== this.state.position) this.cinemaPose = undefined;
    this.cinema?.destroy();
    this.cinema = undefined;
    const { scene } = this.state;
    clearTimeout(this.captionTimer);
    const film = isFilmScene(scene);
    const canExplore = worldModes.has(scene.world?.mode) && this.settings.cinema3d && !this.state.safe;
    const videoFirst = this.eventVideo && (!this.explore3d || !canExplore);
    const branch = this.filmStory && this.trail.length>1 ? adventureScenes[this.trail.at(-1)] : null;
    const cut = videoFirst ? cutFor(scene,branch,this.branchCutPosition===this.state.position) : null;
    const narratorReply=this.narratorReply ? `<aside class="ev-narrator-panel" role="status"><p class="ev-small ev-purple">THE NARRATOR</p><p>${html(this.narratorReply)}</p></aside>` : '';
    const quip = cut?.quip ?? comedy[cut?.film ?? 'bridge']?.[2];
    const hasWorld = !videoFirst && canExplore;
    const hasBridge = hasWorld && this.gesture && Boolean(scene.world.relays?.length);
    const hasLocation = hasBridge || hasWorld && Array.isArray(scene.world.points) && scene.world.points.length>0;
    const theme = safeArt.has(scene.theme) ? scene.theme : 'signal';
    this.updateSceneSound();
    this.sound.pause(this.isPaused);
    if (scene.kind === 'end') {
      const destination = this.mode === 'live' ? '#/everlasting/archive' : this.station;
      const label = this.practiceScenes ? 'Return to premiere station'
        : this.mode === 'preview' ? 'Return to Director Command' : 'Open the private collection';
      this.host.innerHTML = `<main class="ev ev-end" data-reduced="${this.settings.reduced}" data-scene-title tabindex="-1">
        <h1>${html(scene.title)}</h1>${(scene.beats ?? []).map(paragraph).join('')}
        ${this.practiceScenes ? expeditionPostcards() : ''}
        ${narratorReply}${cut ? cutMarkup(cut,this.isPaused) : ''}
        ${this.pathChoice ? pathMarkup(this.pathChoice) : branch?.ending ? `<section class="ev-path-ending">
          <h2>${html(branch.ending)}</h2><p>${html(branch.story)}</p><p>${html(anniversaryNote)}</p>${buttons('rechoose-path','Try a different ending')}${branch.id!=='anniversary'?buttons('anniversary-cut','Watch the real anniversary finale'):''}</section>` : ''}
        <section class="ev-end-films" aria-labelledby="ev-end-films-title">
          <h2 id="ev-end-films-title">Event cinematics</h2>
          <a class="ev-button ev-secondary" href="#/everlasting/adventure">Play the interactive video ↗</a>
          <div class="ev-actions">${Object.entries(eventFilms).map(([id,name])=>
            buttons('scene-film',html(name),false,`data-film="${id}"`)).join('')}</div>
        </section>
        <a class="ev-button ev-primary" href="${destination}">${label} ↗</a>
      </main>`;
      if (cut) this.mountCut(previousCut);
      if (focus) focusTitle(this.host);
      return;
    }
    const title = html(scene.title);
    const chapter = Number(scene.chapter) || 1;
    const egg = scene.egg;
    const seenEgg = Boolean(egg && this.state.eggs?.includes(egg.id));
    const eggPosition = value => Math.max(8, Math.min(94, Number(value) || 80));
    const cues = linesFor(scene);
    const note = cues[Math.min(this.beat, cues.length - 1)] ?? '';
    const previousOption = this.settingsOpen;
    const filmId = sceneFilm(scene.world);
    this.host.innerHTML = `<main class="ev ev-run ${film ? 'ev-film' : ''} ${this.gesture ? 'ev-gesture' : ''}" data-framing="${html(scene.pace?.layout ?? '')}" data-theme="${theme}" data-reduced="${this.settings.reduced}" data-quality="${html(this.quality)}">
      <header class="ev-run-bar"><a class="ev-run-exit" href="${this.station}">← Exit</a>
      <span class="ev-small">OHANA–626 <span aria-hidden="true">/</span> ${this.practiceScenes ? 'DEVICE PRACTICE' : this.mode === 'preview' ? 'DIRECTOR REHEARSAL' : 'PROJECT EVERLASTING'}</span>
      <div class="ev-run-tools">${buttons('pause', this.paused ? 'Resume' : 'Pause')}${buttons('settings', 'Settings', false, 'aria-controls="ev-settings" aria-expanded="' + Boolean(previousOption) + '"')}
      <button type="button" class="ev-run-full" data-run="fullscreen" aria-label="Toggle fullscreen" ${document.fullscreenEnabled ? '' : 'hidden'}>⛶</button></div></header>
      ${this.practiceScenes ? `<nav class="ev-rehearsal-tools" aria-label="Rehearsal controls">
        <a class="ev-button ev-secondary" href="#/everlasting/practice/scenes">Scene picker</a>
        ${buttons('restart-practice','Restart scene')}
      </nav>` : ''}
      <section class="ev-stage${videoFirst?' ev-video-stage':''}${hasLocation?' ev-location-stage':''}${hasBridge?' ev-bridge-stage':''}" ${this.gesture ? 'style="--settled:' + (this.selected.length/Math.max(1,this.options.length)) + '"' : ''}>
        <div class="ev-stage-back"></div>${videoFirst?'':'<canvas class="ev-canvas" aria-hidden="true"></canvas>'}
        ${hasWorld ? '<div class="ev-world-surface" data-world-surface><canvas aria-hidden="true"></canvas><div class="ev-world-flare"></div></div>' : ''}
        ${hasLocation ? this.locationMarkers(hasBridge) : ''}
        ${visualLayer(scene)}
        ${egg ? `<button type="button" class="ev-egg" data-run="egg" data-shape="${egg.shape === 'constellation' ? 'constellation' : 'point'}" style="--egg-x:${eggPosition(egg.x)}%;--egg-y:${eggPosition(egg.y)}" aria-label="${html(egg.label ?? 'Inspect unusual signal')}">${seenEgg ? '✦' : '·'}</button>` : ''}
        ${film || this.gesture ? '<div class="ev-film-shade" aria-hidden="true"></div>' : ''}
        <div class="ev-stage-top">
          <div class="ev-small ev-purple">CHAPTER ${pad(chapter)}${this.state.modern ? '' : ' / 10'} ${scene.section ? ' <span aria-hidden="true">·</span> ' + html(scene.section) : ''}</div>
          <span class="ev-connection" data-link-state>${this.statusLabel}</span>
        </div>
        ${hasWorld ? `<div class="ev-world-controls" data-world-controls hidden ${this.isPaused ? 'inert' : ''}>
          ${this.entered ? '' : buttons('world-play','Play with sound',true)}
          ${hasLocation ? `<div role="group" aria-label="Move through the scene">
            ${buttons('walk-back','↓',false,'aria-label="Step back"')}${buttons('walk-forward','↑',false,'aria-label="Step forward"')}
          </div>` : ''}
          <div role="group" aria-label="3D camera">${buttons('pan-left','←',false,'aria-label="Look left"')}${buttons('pan-reset','Center view')}${buttons('pan-right','→',false,'aria-label="Look right"')}</div>
          ${scene.world.light ? buttons('cast-light','Send a light') : ''}
        </div>` : ''}
        ${cut ? cutMarkup(cut,this.isPaused) : ''}
        ${quip && !cut?.quip ? `<p class="ev-comic-quip">${html(quip)}</p>` : ''}
        ${this.isPaused ? '' : pathMarkup(this.pathChoice)}
        <div class="ev-stage-layout ${this.field ? 'ev-field-layout' : ''} ${film && scene.kind === 'story' && !scene.timeline ? 'ev-film-dialogue' : ''}" ${this.isPaused ? 'inert' : ''}>
          <div class="ev-briefing">
            <h1 data-scene-title tabindex="-1">${title}</h1>
            ${scene.speaker ? '<p class="ev-small ev-speaker">' + html(scene.speaker) + '</p>' : ''}
            ${note ? '<p class="ev-caption" data-caption aria-live="polite">' + html(note) + '</p>' : ''}
            ${film && cues.length > 1 ? `<span class="ev-caption-index" data-caption-index aria-label="Caption ${this.beat + 1} of ${cues.length}">${this.beat + 1} / ${cues.length}</span>` : ''}
            ${scene.audio || this.settings.narration ? '<button type="button" class="ev-text-button" data-run="voice">Play narration ↗</button>' : ''}
            ${scene.counter_since ? '<p class="ev-clock" data-relationship-clock></p>' : ''}
            ${this.state.message ? '<p class="ev-director-note" role="status">Director · ' + html(this.state.message) + '</p>' : ''}
            ${this.field ? this.fieldKey() : ''}
            ${this.eventVideo && canExplore ? buttons('toggle-explore',videoFirst?'Explore in 3D':'Return to video') : ''}
            ${!videoFirst && filmId ? buttons('scene-film','Watch cinematic') : ''}
            ${branch && !branch.ending && !this.pathChoice ? `<p class="ev-branch-caption">${html(branch.story)}</p>` : ''}
            ${film || this.gesture ? transcript(scene) : ''}
          </div>
          ${this.scenePanel()}
        </div>
        <footer class="ev-stage-foot"><progress aria-label="Event progress" value="${this.state.position}" max="${Math.max(1,this.state.total-1)}"></progress>
          <span class="ev-scene-index">${pad(this.state.position+1)} / ${pad(this.state.total)}</span>
          ${this.state.fragments?.length ? '<span class="ev-inventory" aria-label="Recovered fragments">' + this.state.fragments.map(html).join(' · ') + '</span>' : ''}
          ${this.practiceScenes ? '' : '<span class="ev-run-difficulty">' + difficulties[this.state.difficulty] + '</span>'}</footer>
        ${this.isPaused ? `<div class="ev-pause"><div><h2>${this.state.paused ? 'Transmission paused' : 'Playback paused'}</h2>
          ${this.state.paused ? '<p>Waiting for the Director to resume the event.</p>' +
            (this.state.modern ? buttons('solo','Continue in standalone mode') : '') : buttons('pause','Resume playback',true)}</div></div>` : ''}
      </section>
      ${settingsPanel(this.settings, this.state.safe, this.state.modern && this.mode === 'live' && !this.isReplay ? this.state : null)}
      ${this.tidePuzzle ? '' : `<p class="ev-run-status" role="status" data-run-status>${html(this.feedback ?? '')}</p>`}
    </main>`;
    const panel = this.host.querySelector('#ev-settings');
    panel.hidden = !previousOption;
    const canvas = this.host.querySelector('.ev-canvas');
    if (canvas) {
      this.world = new Atmosphere(canvas,theme,this.quality,this.settings.reduced);
      this.world.pause(this.isPaused);
    }
    if (cut) this.mountCut(previousCut);
    this.loadMedia();
    if (hasWorld) this.loadCinema(scene.world);
    else this.showExpeditionArt(this.host.querySelector('.ev-stage'));
    this.refreshCounter();
    this.scheduleCaption();
    if (focus) {
      window.scrollTo(0,0);
      focusTitle(this.host);
    }
  }
  stopCut() {
    const video=this.cut;
    if (!video) return undefined;
    const previous={ position:this.cutPosition,src:video.getAttribute('src'),time:video.currentTime,playing:!video.paused&&!video.ended,muted:video.muted };
    this.cut=null;
    video.pause();
    video.removeAttribute('src');
    video.load();
    return previous;
  }
  mountCut(previous) {
    const video=this.host.querySelector('[data-scene-video]');
    this.cut=video;
    this.cutPosition=this.state.position;
    const sameCut=previous?.position===this.cutPosition && previous.src===video.getAttribute('src');
    if (this.isPaused && sameCut && previous.playing) this.suspendedCut=previous;
    const suspended=this.suspendedCut?.position===this.cutPosition &&
      this.suspendedCut.src===video.getAttribute('src') ? this.suspendedCut : null;
    if (!this.isPaused) this.suspendedCut=undefined;
    const resume=suspended ?? (sameCut ? previous : null);
    const retry=this.host.querySelector('[data-run="retry-cut"]');
    const status=this.host.querySelector('[data-cut-status]');
    const playable=()=>!this.closed&&this.cut===video;
    video.muted=previous?.muted ?? this.videoMuted ?? false;
    let fallback=false;
    video.addEventListener('volumechange',()=>{ if (playable()) this.videoMuted=video.muted; });
    video.addEventListener('play',()=>{
      if (!playable() || this.isPaused) { video.pause(); return; }
      this.videoStarted=true;
      const start=!this.entered;
      this.begin();
      if (start && this.scene.kind!=='end' && !video.src.includes('/films/narrator/')) this.playVoice();
      if(video.src.includes('/films/narrator/'))this.sound.stopVoice();
      this.showCaption(this.beat);
    });
    video.addEventListener('playing',()=>{if(playable()) status.textContent='';});
    video.addEventListener('waiting',()=>{if(playable()) status.textContent='Buffering movie… scene controls remain available.';});
    video.addEventListener('ended',()=>{ if (playable()) this.scheduleCaption(); });
    video.addEventListener('error',()=>{
      if (!playable()) return;
      if (!fallback && video.dataset.originalSrc && video.src!==video.dataset.originalSrc) {
        fallback=true; video.src=video.dataset.originalSrc; video.play().catch(()=>{status.textContent='Tap Play movie to continue.';}); return;
      }
      status.textContent='This clip could not load. The captions and scene controls are available below.';
      retry.hidden=false;
      this.scheduleCaption();
    });
    if (resume?.time>0) video.addEventListener('loadedmetadata',()=>{
      if (playable() && resume.time<video.duration) video.currentTime=resume.time;
    },{once:true});
    if (!this.isPaused && !document.hidden && (resume?.playing ?? this.videoStarted)) video.play().catch(()=>{if(playable())status.textContent='Tap Play movie to start with sound.';});
  }
  updateSceneSound() {
    const {scene}=this.state;
    const theme=safeArt.has(scene.theme)?scene.theme:'signal';
    const points=scene.world?.points;
    const selection=Array.isArray(points)?points.find(point=>point.id===String(this.object)):null;
    const cue=this.state.music??selection?.cue??scene.cue;
    const silent=theme==='blackout'||scene.kind==='end'||scene.pace?.quiet===true||cue==='quiet';
    this.sound.mood(theme,silent,cue,scene.world?.ambience);
  }
  locationMarkers(bridge) {
    const objects=this.scene.objects ?? [];
    const useObjects=objects.length>0 && !bridge;
    const action=bridge?'light':useObjects?'object':'node';
    const options=useObjects?objects:this.options;
    const allowed=new Set((bridge?this.scene.world.relays:this.scene.world.points).map(point=>point.id));
    return `<div class="ev-location-markers" role="group" aria-label="${bridge?'Bridge relays':'Explore the location'}" ${this.isPaused?'inert':''}>
      ${options.map((option,index)=>{
        const id=useObjects?String(index):option.id;
        if (!allowed.has(id)) return '';
        const pressed=useObjects?this.object===index:this.selected.includes(id);
        return `<button type="button" data-run="${action}" data-world-point="${html(id)}" ${bridge?'data-world-relay':''}
          ${useObjects?'data-object':'data-node'}="${html(id)}" aria-pressed="${pressed}" hidden>${html(option.label)}</button>`;
      }).join('')}
    </div>`;
  }
  refreshCounter() {
    const counter = this.host.querySelector('[data-relationship-clock]');
    if (!counter || !this.scene?.counter_since) return;
    const now = Number.isFinite(this.serverClock) ? this.serverClock + performance.now() : Date.now();
    const clock = calendar(this.scene.counter_since, now);
    if (clock) counter.textContent = clock.elapsed;
  }
  playVoice() {
    this.sound.speak(this.scene, this.asset, () => this.say('The recording is unavailable. Its transcript is still here.'));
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
    if (scene.kind === 'puzzle' && !this.gesture && !['cipher','evidence'].includes(scene.mechanic)) {
      panel = '<div class="ev-options">' + this.options.map(option => `<button type="button" class="ev-option"
        data-run="node" data-node="${html(option.id)}" aria-pressed="${this.selected.includes(option.id)}">
        <b>${html(option.label)}</b>${option.note ? '<small>' + html(option.note) + '</small>' : ''}</button>`).join('') + '</div>';
    }
    if (this.gesture) panel = lights(scene,this.selected);
    if (['cipher','evidence'].includes(scene.mechanic) || scene.kind === 'response') {
      panel += `<form class="ev-answer" data-ev-answer>
        ${this.dial ? dateDials() : `<label for="ev-answer-field">${scene.kind === 'response' ? 'An optional reflection for yourself' : 'Enter the recovered key'}</label>
        ${scene.kind === 'response'
          ? '<textarea id="ev-answer-field" rows="3" maxlength="1500" autocomplete="off" aria-describedby="ev-reflection-note"></textarea><small id="ev-reflection-note">This field clears when you continue. Only your checkpoint is saved.</small>'
          : '<input id="ev-answer-field" required maxlength="120" autocomplete="off" spellcheck="false" placeholder="Recovered key">'}`}
        <div class="ev-actions"><button type="submit" class="ev-button ev-primary">${scene.kind === 'response' ? 'Continue' : this.dial ? 'Set the clock' : 'Verify key'} <span aria-hidden="true">↗</span></button></div>
      </form>`;
    }
    const evidence = scene.evidence?.length ? `<div class="ev-evidence">${scene.evidence.map(item => `<span>DAY ${pad(item.day)} <b>${html(item.stamp ?? '—')}</b></span>`).join('')}</div>` : '';
    if (scene.kind === 'archive') {
      panel = `<div class="ev-letter">${paragraph(scene.letter)}${paragraph(scene.envelope)}
        ${scene.unlock ? buttons('certificate', 'Download certificate ↗') : ''}</div>`;
    }
    if (scene.photos?.length) panel += '<div class="ev-archive-photos">' + scene.photos.map(photo =>
      `<figure><img loading="lazy" alt="${html(photo.alt)}" data-asset="${html(photo.path)}"><figcaption>${html(photo.alt)}</figcaption></figure>`).join('') + '</div>';
    panel += sceneObjects(scene.objects, this.object);
    if (scene.choice) {
      panel += `<div class="ev-choice-extra" data-choice-extra hidden></div>`;
    }
    if (scene.timeline?.length) panel += `<ol class="ev-timeline">${scene.timeline.map(entry => `<li><b>${html(entry.date)}</b> ${html(entry.label)}</li>`).join('')}</ol>`;
    if (scene.kind === 'credits') panel = `<div class="ev-credits">${(scene.credits ?? []).map(paragraph).join('')}</div>`;
    const interactive = ['field','puzzle'].includes(scene.kind) && !['cipher','evidence','gesture'].includes(scene.mechanic);
    const lock = this.selected.length !== (scene.size ?? 1) ? 'disabled' : '';
    const controls = this.gesture
      ? `<p class="ev-gesture-status" data-gesture-status role="status">${this.selected.length === this.options.length ? html(scene.pace?.after ?? 'Ready to carry forward.') : ''}</p><div class="ev-actions ev-gesture-actions">
        ${buttons('light-complete', html(scene.next_label ?? 'Carry it forward') + ' ↗',true,this.selected.length === this.options.length ? '' : 'disabled')}
        ${buttons('light-alternative','Continue with captions')}</div>`
      : interactive
      ? `${scene.window ? `<p class="ev-controls-hint" data-relay-clock>Relay window opens at your first selection · ${scene.window} seconds.</p>` : ''}
        <div class="ev-selected" data-selected></div><div class="ev-actions">
        ${buttons('verify', 'Verify sequence ↗', true, lock)}
        ${buttons('clear', 'Clear')}${this.isReplay ? '' : buttons('hint','Hint')}</div>
        ${this.tidePuzzle ? `<p class="ev-tide-feedback" role="status" data-run-status>${html(this.feedback ?? '')}</p>` : ''}`
      : ['cipher','evidence'].includes(scene.mechanic)
        ? (this.isReplay ? '' : buttons('hint','Hint'))
        : scene.kind === 'response' ? '' : this.storyControls();
    return `<div class="ev-scene-panel ${panel || scene.objective ? 'ev-panel-bg' : ''}">
      ${scene.objective ? (this.gesture ? '' : '<p class="ev-small ev-purple">OBJECTIVE</p>') + '<h2>' + html(scene.objective) + '</h2>' : ''}
      ${scene.clue ? '<p class="ev-clue">' + html(scene.clue) + '</p>' : ''}
      ${interactive ? '<p class="ev-controls-hint">' + (scene.size === 1 ? 'Select the last step described in the clue.' : 'Select ' + scene.size + ' stations in order.') + '</p>' : ''}
      ${evidence}${panel}${controls}
      ${this.state.hint ? '<p class="ev-hint" role="status">' + html(this.state.hint) + '</p>' : ''}
    </div>`;
  }
  storyControls() {
    const last = this.beat >= linesFor(this.scene).length-1;
    const label = this.scene.next_label ? html(this.scene.next_label) + ' ↗' : 'Continue ↗';
    const waiting = !this.entered && isFilmScene(this.scene);
    const control = waiting
      ? buttons('begin', this.state.position ? 'Play scene ↗' : 'Begin the film ↗', true)
      : last ? buttons('next',label,true) : buttons('beat','Next line ↗',true);
    return `<div class="ev-actions ev-film-controls" data-story-controls>${control}
      ${!waiting && !last && this.scene.kind==='story' ? buttons('finish-lines','Show last line') : ''}
      ${this.scene.kind === 'credits' ? buttons('credits-replay','Replay credits') + buttons('next','Skip credits') : ''}
      ${this.scene.kind === 'museum' && this.state.completed && !this.isReplay ? '<a class="ev-button ev-secondary" href="#/everlasting/archive">Open archive</a>' : ''}</div>`;
  }
  scheduleCaption() {
    clearTimeout(this.captionTimer);
    if (this.filmDialog || !this.scene || !isFilmScene(this.scene) || !this.entered || this.isPaused || this.pending
      || document.hidden || !this.settings.autoCaptions) return;
    if (this.beat < linesFor(this.scene).length-1) {
      this.captionTimer = setTimeout(() => this.showCaption(this.beat+1),captionDuration(this.scene,this.beat));
    } else {
      const delay = this.scene.pace?.advance_ms;
      if (!this.pathChoice && (!this.cut || this.cut.paused) &&
        this.scene.kind === 'story' && !this.scene.objects?.length && Number.isFinite(delay)) {
        this.captionTimer = setTimeout(() => this.act(null), Math.min(35000,Math.max(1800,delay)));
      }
    }
  }
  showCaption(index, focus = false) {
    if (this.closed || this.isPaused || !this.scene) return;
    const lines = linesFor(this.scene);
    this.beat = Math.max(0, Math.min(index,lines.length-1));
    const caption = this.host.querySelector('[data-caption]');
    if (caption) {
      caption.textContent = lines[this.beat] ?? '';
      if (!this.settings.reduced) caption.animate?.([{opacity:.52},{opacity:1}],{duration:490,easing:'ease-out'});
    }
    const indicator = this.host.querySelector('[data-caption-index]');
    if (indicator) {
      indicator.textContent = (this.beat+1) + ' / ' + lines.length;
      indicator.setAttribute('aria-label','Caption ' + (this.beat+1) + ' of ' + lines.length);
    }
    const controls = this.host.querySelector('[data-story-controls]');
    if (controls) {
      const restore = focus || controls.contains(document.activeElement);
      controls.outerHTML = this.storyControls();
      if (restore) this.host.querySelector('[data-story-controls] button')?.focus({preventScroll:true});
    }
    this.scheduleCaption();
  }
  begin() {
    if (this.entered) return;
    this.entered = true;
    this.sound.enable();
    this.host.querySelector('[data-run="world-play"]')?.remove();
    this.cinema?.pause(this.isPaused || document.hidden);
  }
  showExpeditionArt(stage) {
    if (!stage || stage.classList.contains('ev-stage-art')) return;
    const image=expeditionImage(this.scene.world?.location,this.quality==='Low');
    if (!image) return;
    stage.classList.add('ev-expedition-art');
    stage.querySelector('.ev-stage-back').style.setProperty('--ev-expedition-image',`url("${image}")`);
  }
  async loadCinema(spec) {
    const stage=this.host.querySelector('.ev-stage');
    const surface=stage.querySelector('[data-world-surface]');
    const controls=stage.querySelector('[data-world-controls]');
    const canvas=surface.querySelector('canvas');
    const fallback=()=>{
      if (!stage.isConnected) return;
      this.cinema?.destroy();
      this.cinema=undefined;
      stage.classList.remove('ev-has-3d');
      controls.hidden=true;
      this.showExpeditionArt(stage);
      this.world.pause(this.isPaused || document.hidden);
    };
    try {
      const {CinemaWorld}=await import('./cinema-world.js?v=expedition');
      if (this.closed || !stage.isConnected) return;
      stage.classList.add('ev-has-3d');
      controls.hidden=false;
      this.cinema=new CinemaWorld(canvas,spec,{
        quality:this.quality,reduced:this.settings.reduced,pose:this.cinemaPose,
        markers:new Map([...stage.querySelectorAll('[data-world-point]')].map(button=>[button.dataset.worldPoint,button])),
        selected:this.selected,
        activeSpot:Number.isInteger(this.object)?String(this.object):this.selected.at(-1),
        lightStatus:state=>this.say(state==='arrived' ? 'The constellation is glowing.' : 'Follow the light to the sky.'),
        cue:name=>this.sound.cue(name),fallback
      });
      this.cinemaPosition=this.state.position;
      this.world.pause(true);
      this.cinema.pause(Boolean(this.filmDialog) || this.isPaused || document.hidden || !this.entered);
    } catch { fallback(); }
    let last;
    surface.addEventListener('pointerdown',event=>{
      if (!this.cinema || this.isPaused || !event.isPrimary) return;
      last=event.clientX;
      surface.setPointerCapture(event.pointerId);
    });
    surface.addEventListener('pointermove',event=>{
      if (last===undefined || this.isPaused) return;
      this.cinema?.pan((last-event.clientX)/230);
      last=event.clientX;
    });
    surface.addEventListener('lostpointercapture',()=>{ last=undefined; });
  }
  touchLight(id) {
    const option=this.options.find(item=>item.id===id);
    if (this.selected.includes(id) || !option) return;
    this.selected.push(id);
    this.cinema?.repairRelay(id);
    const done = this.selected.length === this.options.length;
    const stage = this.host.querySelector('.ev-stage');
    stage?.style.setProperty('--settled',this.selected.length/this.options.length);
    stage?.classList.toggle('ev-lights-complete',done);
    this.host.querySelectorAll('[data-run="light"]').forEach(item =>
      item.setAttribute('aria-pressed',this.selected.includes(item.dataset.node)));
    const next = this.host.querySelector('[data-run="light-complete"]');
    if (next) next.disabled = !done;
    const status = this.host.querySelector('[data-gesture-status]');
    if (status) status.textContent = done ? this.scene.pace?.after ?? 'Ready to carry forward.' : option.note ?? '';
    this.sound.cue(done ? 'resolve' : 'soft');
  }
  async loadMedia() {
    const wrapper = this.host.querySelector('.ev-stage');
    if (this.scene.audio) this.asset(this.scene.audio).catch(() => {});
    const assets = [...this.host.querySelectorAll('[data-asset]')].map(img => [img.dataset.asset,img]);
    if (this.scene.art) assets.push([this.scene.art, null]);
    await Promise.all(assets.map(async ([path, image]) => {
      try {
        const url = await this.asset(path);
        if (this.closed || !wrapper?.isConnected) return;
        if (image) {
          image.addEventListener('error', () => image.replaceWith(document.createTextNode(image.alt)), { once:true });
          image.src = url;
        } else {
          const still = new Image();
          await new Promise((resolve,reject) => {
            still.onload = resolve;
            still.onerror = reject;
            still.src = url;
          });
          if (this.closed || !wrapper.isConnected) return;
          wrapper.classList.add('ev-stage-art');
          wrapper.querySelector('.ev-stage-back').style.setProperty('--ev-art-image', `url("${encodeURI(url)}")`);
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
    this.cinema?.selectStations(this.selected);
    this.host.querySelectorAll('[data-node]').forEach(el => el.setAttribute('aria-pressed', this.selected.includes(el.dataset.node)));
    const work = this.host.querySelector('[data-selected]');
    if (work) work.textContent = this.selected.map(id => this.options.find(option => option.id === id)?.label ?? id).join(' → ');
    const verify = this.host.querySelector('[data-run="verify"]');
    if (verify) verify.disabled = this.selected.length !== (this.scene.size ?? 1);
  }
  clearRelay() {
    clearTimeout(this.round);
    this.round = null;
    this.host.querySelector('[data-relay-clock]')?.classList.remove('ev-relay-running');
  }
  node(id) {
    const option = this.options.find(item => item.id === id);
    if (!option || this.isPaused || (this.practiceScenes && this.scene.solution && this.selected.includes(id))) return;
    this.cinema?.focusSpot(id);
    if (this.field) this.move(Number(option.x), Number(option.y));
    if (this.scene.size === 1) this.selected = [id];
    else if (this.selected.length < this.scene.size) this.selected.push(id);
    const points=this.scene.world?.points;
    const tone=Array.isArray(points) ? points.find(point=>point?.id===id)?.tone : undefined;
    if (Number.isFinite(tone) && tone>=100 && tone<=1600) this.sound.chime(tone);
    else this.sound.cue();
    this.updateSelection();
    this.say(option.note ?? '');
    if (this.scene.window && !this.round && this.selected.length === 1) {
      const clock = this.host.querySelector('[data-relay-clock]');
      clock?.style.setProperty('--ev-relay-duration', this.scene.window + 's');
      clock?.classList.add('ev-relay-running');
      this.round = setTimeout(() => {
        this.clearRelay();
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
    if (this.filmDialog) return;
    const key = event.key.toLowerCase();
    if (this.cinema?.explorable && !this.isPaused && !this.busy && !this.pending
      && !event.target?.closest?.('input,textarea,select')) {
      const step={w:3,arrowup:3,s:-3,arrowdown:-3}[key];
      const turn={a:-.14,arrowleft:-.14,d:.14,arrowright:.14}[key];
      if (step || turn) {
        event.preventDefault();
        this.begin();
        if (step) this.cinema.step(step);
        if (turn) this.cinema.pan(turn);
        return;
      }
    }
    if (event.target?.closest?.('input,textarea,select,button,a')) return;
    if (event.key === 'Escape' && this.scene?.kind === 'end') {
      location.hash = this.mode === 'live' ? '#/everlasting/archive' : this.station;
      return;
    }
    if (!this.field || this.isPaused) return;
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
    if (!target) return;
    const action = target.dataset.run;
    if (action === 'retry-link') {
      this.reload();
      return;
    }
    if (!this.scene) return;
    if (action === 'restart-practice' && this.practiceScenes) {
      this.paused = false;
      this.takePractice(this.state.position);
      return;
    }
    if (action === 'choose-film-path') {
      if (this.isPaused || this.busy || !this.pathChoice?.choices.some(option=>option.next===target.dataset.next)) return;
      this.narratorReply=choiceReaction(this.pathChoice.id,this.pathChoice.choices.findIndex(c=>c.next===target.dataset.next));
      this.trail.push(target.dataset.next);
      this.branchCutPosition=this.state.position;
      this.videoStarted=true;
      this.saveFilmPath();
      this.render();
      const focus=this.host.querySelector('.ev-path-choice button,[data-scene-video]');
      focus?.focus();
      return;
    }
    if (action === 'anniversary-cut' && this.filmStory && this.scene.kind==='end' && !this.isPaused) {
      this.trail=['bridge','secret','studio','anniversary'];
      this.narratorReply='No more jokes for a moment. This part matters.';
      this.videoStarted=true;
      this.saveFilmPath();this.render();this.host.querySelector('[data-scene-video]')?.focus();return;
    }
    if (action === 'rechoose-path' && this.filmStory && this.scene.kind==='end') {
      this.trail=['bridge'];
      this.narratorReply=restartReaction(this.narratorRestarts=(this.narratorRestarts??0)+1);
      this.saveFilmPath();
      this.render();
      this.host.querySelector('.ev-path-choice button')?.focus();
      return;
    }
    if (action === 'toggle-explore') {
      this.explore3d=!this.explore3d;
      this.render();
      this.host.querySelector('[data-run="toggle-explore"]')?.focus();
      return;
    }
    if (action === 'play-cut' && this.cut && !this.isPaused) {
      this.cut.play().catch(()=>{ const status=this.host.querySelector('[data-cut-status]'); if(status)status.textContent='Use the video controls to play, or retry the clip.'; });
      return;
    }
    if (action === 'retry-cut' && this.cut) {
      target.hidden=true;
      this.host.querySelector('[data-cut-status]').textContent='';
      this.cut.load();
      this.cut.play().catch(()=>{});
      return;
    }
    if (action === 'scene-film') {
      const id = this.scene.kind === 'end' ? target.dataset.film : sceneFilm(this.scene.world);
      if (!Object.hasOwn(eventFilms,id) || this.filmDialog || typeof HTMLDialogElement === 'undefined') return;
      this.cut?.pause();
      this.world?.pause(true);
      this.cinema?.pause(true);
      this.sound.pause(true);
      clearTimeout(this.captionTimer);
      const dialog = showFilm(this.host,id,()=>{
        if (this.closed || this.filmDialog !== dialog) return;
        this.filmDialog = null;
        this.world?.pause(Boolean(this.cinema) || document.hidden || this.isPaused);
        this.cinema?.pause(document.hidden || this.isPaused || !this.entered);
        this.sound.pause(document.hidden || this.isPaused);
        this.scheduleCaption();
      });
      this.filmDialog = dialog;
      return;
    }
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
      if (this.round) this.selected = [];
      this.clearRelay();
      this.render();
      return;
    }
    if (action === 'solo') {
      await this.participation({ standalone:true });
      return;
    }
    if (this.isPaused || this.pending || this.busy) return;
    if (action === 'walk-back' || action === 'walk-forward') {
      this.begin();
      this.cinema?.step(action==='walk-forward'?3:-3);
    }
    if (action === 'pan-left') this.cinema?.pan(-.22);
    if (action === 'pan-right') this.cinema?.pan(.22);
    if (action === 'pan-reset') this.cinema?.center();
    if (action === 'cast-light') {
      this.begin();
      this.cinema?.release();
      if (this.scene.world.detail!=='cinematic') {
        this.sound.cue('starlight');
        this.say('A light joined the sky.');
      }
      if (isFilmScene(this.scene)) this.showCaption(this.beat);
    }
    if (action === 'object') {
      this.object = Number(target.dataset.object);
      const detail = this.host.querySelector('.ev-object-detail');
      if (detail) detail.textContent = this.scene.objects?.[this.object]?.body ?? '';
      this.host.querySelectorAll('[data-run="object"]').forEach(button =>
        button.setAttribute('aria-pressed', String(Number(button.dataset.object) === this.object)));
      if (this.scene.world?.points?.length) {
        this.updateSceneSound();
        this.begin();
        this.cinema?.focusSpot(String(this.object));
      }
      this.sound.cue();
      if (this.scene.choice) await this.extraChoice(this.object);
      return;
    }
    if (action === 'egg') {
      await this.collect(target);
      return;
    }
    if (['begin','world-play','voice','node','light','light-complete','light-alternative','next','verify'].includes(action)) this.begin();
    if (action === 'begin' || action === 'world-play') {
      if (action==='begin' && this.cut) this.cut.play().catch(()=>{});
      this.playVoice();
      this.showCaption(this.beat,true);
      return;
    }
    if (action === 'voice') this.playVoice();
    if (action === 'keepsake-audio' && this.keepsake) {
      this.begin();
      this.sound.speak(this.keepsake,this.asset,() => this.say('The recording is unavailable. The letter is still here.'));
    }
    if (action === 'node') this.node(target.dataset.node);
    if (action === 'light') this.touchLight(target.dataset.node);
    if (action === 'light-complete' || action === 'light-alternative') {
      if (action === 'light-alternative' || this.selected.length === this.options.length) {
        await this.act(this.options.map(option => option.id));
      }
      return;
    }
    if (action === 'clear') {
      this.selected = [];
      this.cinema?.focusSpot();
      this.clearRelay();
      this.updateSelection();
      this.say('');
    }
    if (action === 'beat') this.showCaption(this.beat+1,true);
    if (action === 'finish-lines') this.showCaption(linesFor(this.scene).length-1,true);
    if (action === 'credits-replay') {
      this.begin();
      this.showCaption(0,true);
      this.host.querySelector('.ev-credits')?.getAnimations().forEach(animation => {
        animation.currentTime = 0;
        animation.play();
      });
    }
    if (action === 'verify' || action === 'next') {
      const answer = action === 'verify' ? this.selected.slice() : null;
      await this.act(answer);
    }
    if (action === 'hint') {
      if (this.practiceScenes) {
        this.say(this.scene.hints?.[0] ?? 'Look for a clue beside the stations.');
        return;
      }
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
  async extraChoice(index) {
    const panel = this.host.querySelector('[data-choice-extra]');
    if (!panel) return;
    panel.hidden = index === 0;
    panel.replaceChildren();
    if (index === 1) {
      try {
        const result = await this.api('keepsake', this.isReplay ? { position:this.replay } : {});
        if (this.closed || this.object !== index || !panel.isConnected) return;
        const keepsake = result.keepsake;
        if (!keepsake) return;
        panel.innerHTML = `<div class="ev-letter">${paragraph(keepsake.letter ?? keepsake.caption)}
          ${keepsake.audio ? buttons('keepsake-audio','Play the private recording') : ''}</div>`;
        this.keepsake = keepsake;
      } catch {
        if (panel.isConnected && this.object === index) panel.textContent = 'The letter is unavailable. Try again after reconnecting.';
      }
    }
    if (index === 2) panel.innerHTML = `<form class="ev-form" data-capsule>
      <label for="ev-capsule-title">Title</label><input id="ev-capsule-title" name="title" maxlength="120" required>
      <label for="ev-capsule-note">A letter, date idea, or hope</label><textarea id="ev-capsule-note" name="body" maxlength="3000" required></textarea>
      <label for="ev-capsule-date">Open on</label><input id="ev-capsule-date" name="opens_at" type="date" required>
      <label class="ev-check"><input type="checkbox" name="shared"> Share with the Director</label>
      <button class="ev-button ev-secondary">Save time capsule</button>
    </form>`;
  }
  async form(event) {
    if (event.target.matches('[data-capsule]')) {
      event.preventDefault();
      const button = event.target.querySelector('button');
      if (button.disabled) return;
      button.disabled = true;
      try {
        const fields = Object.fromEntries(new FormData(event.target));
        const result = await this.api('capsule', { ...fields, kind:'time capsule', shared:fields.shared === 'on',
          ...(this.isReplay ? { position:this.replay } : {}) });
        if (result.ok) event.target.reset();
        this.say(result.preview ? 'This capsule is a rehearsal.' : result.ok ? 'Time capsule sealed.' : 'The capsule was unavailable.');
      } catch (error) { this.say(error.message); }
      finally { button.disabled = false; }
      return;
    }
    if (!event.target.matches('[data-ev-answer]')) return;
    event.preventDefault();
    if (!this.isPaused && !this.busy && !this.pending) {
      this.begin();
      if (this.scene.kind === 'response') {
        await this.act('Reflection checkpoint reached.');
        return;
      }
      const values = new FormData(event.target);
      const value = this.dial ? pad(values.get('month')) + pad(values.get('day'))
        : event.target.querySelector('#ev-answer-field').value.trim();
      const answer = this.scene.mechanic === 'evidence' ? value.toUpperCase().split(/[\s,]+/).filter(Boolean)
        : this.scene.mechanic === 'cipher' ? value.toLowerCase().replace(/[^a-z0-9]/g,'') : value;
      await this.act(answer);
    }
  }
  async collect(button) {
    const egg = this.scene.egg;
    if (!egg) return;
    if (!this.state.eggs?.includes(egg.id)) {
      try {
        const result = await this.api('collect', { egg:egg.id, ...(this.isReplay ? { position:this.replay } : {}) });
        if (this.closed || !button.isConnected) return;
        if (!result.eggs?.includes(egg.id)) return;
        this.state.eggs = result.eggs;
      } catch {
        this.say('The collectible will be available when the connection returns.');
        return;
      }
    }
    button.textContent = '✦';
    this.say([egg.title, egg.body].filter(Boolean).join(' · '));
    this.sound.cue('resolve');
  }
  async participation(settings) {
    try {
      const state = await this.api('participation', settings);
      if (state.scene) this.take(state, false);
    } catch {
      this.say('Participation settings could not be saved. Try again after reconnecting.');
    }
  }
  change(event) {
    const key = event.target.dataset.participation;
    if (key) {
      this.participation({ [key]:event.target.checked });
      return;
    }
    const { pref } = event.target.dataset;
    if (!pref) return;
    const value = event.target.type === 'checkbox' ? event.target.checked
      : event.target.type === 'range' ? Number(event.target.value) : event.target.value;
    this.settings[pref] = value;
    savePreferences(this.settings);
    this.sound.apply();
    if (pref === 'autoCaptions') this.scheduleCaption();
    if (pref === 'quality' || pref === 'reduced' || pref === 'cinema3d') {
      this.render();
      this.host.querySelector('[data-pref="' + pref + '"]')?.focus();
      if (!this.isReplay && !this.practiceScenes) this.api('telemetry',{ quality:this.quality }).catch(() => {});
    }
  }
  async act(answer) {
    if (this.busy || this.pending || this.isPaused) return;
    if (this.pathChoice) {
      this.host.querySelector('.ev-path-choice button')?.focus();
      this.say('Choose your path to continue the film.');
      return;
    }
    if (this.practiceScenes) {
      const expected = this.scene.solution;
      if (expected && (!Array.isArray(answer) || expected.length !== answer.length ||
        !expected.every((id,index)=>id===answer[index]))) {
        this.selected = [];
        this.cinema?.focusSpot();
        this.updateSelection();
        this.sound.cue('impact');
        this.say('The chimes are out of order. Try the clue or ask for a hint.');
        return;
      }
      if (this.state.position < this.practiceScenes.length-1) {
        this.takePractice(this.state.position+1);
        if (expected) this.sound.cue('resolve');
      }
      return;
    }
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
    clearTimeout(this.captionTimer);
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
      if (!result?.scene && result?.correct !== false && !result?.rate_limited &&
        !result?.conflict && !result?.paused && !result?.sealed) throw Error('Unexpected checkpoint response');
      this.pending = null;
      if (result.correct === false || result.rate_limited) {
        this.host.querySelectorAll('[data-run="next"],[data-run="verify"],[data-ev-answer] button').forEach(el => { el.disabled = false; });
        this.say(result.rate_limited ? 'Too many attempts. Wait a moment and try again.' : 'The signal hasn’t settled. Take another look at the clue and try again when you’re ready.');
        this.sound.cue('impact');
      } else if (result.conflict || result.paused || result.sealed) {
        this.busy = false;
        this.loading = false;
        this.host.querySelectorAll('[data-run="next"],[data-run="verify"],[data-ev-answer] button').forEach(el => { el.disabled = false; });
        await this.reload();
      } else if (result.scene) {
        clearTimeout(this.round);
        this.round = null;
        this.take(result);
        this.sound.cue();
      }
    } catch (error) {
      if (this.closed) return;
      if (error.code && !['NETWORK','PGRST000','PGRST001','PGRST002','PGRST003','57014','57P01','57P02','57P03'].includes(error.code)) {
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
    downloadCertificate(this.scene.unlock);
  }
  destroy() {
    this.abort.abort();
    this.stopCut();
    this.filmDialog?.close();
    clearInterval(this.poll);
    clearInterval(this.clock);
    clearTimeout(this.round);
    clearTimeout(this.captionTimer);
    this.sound.destroy();
    this.world?.destroy();
    this.cinema?.destroy();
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
  if (!options.practiceScenes) noticePage(host,'Acquiring transmission','Verifying event authorization and checking your last checkpoint.');
  const run = new EventRun(host, options);
  return () => run.destroy();
}
