import {paintSignal,desk,sync,bindDesk,tuneRecords,signalReport,sceneObjects} from './tide.js?v=1';
import { missingInventory } from '../handoff.js?v=1';
import { nextFieldNote, fieldNoteSpeech } from './field-notes.js?v=2';
import { createGiftLink } from './gift-watch.js?v=2';
import { sectionProgress, progressLabels } from './progress-index.js?v=1';
import { roomArt, roomTitle, hardwareArt } from './room-art.js?v=hardware-5';
import { html, easternTime } from '../ui.js';
import { cycleExperimentValue } from '../console-stage.js';
import { expandEquipment, equipmentGlyph } from './equipment.js?v=parts-1';
import { paintEndingMonitor as originalMonitor } from './ending-monitor.js?v=parts-1';
import { directorAudioBucket, directorAudioPath } from '../director-audio.js';
import { buildRegistry, CONTACTS, freshPuzzle, numbered, panelValues, step } from './engine.js?v=parts-1';
import { RoomNarrator, RoomSound, lineFor, opening } from './narration.js?v=ending-reports-1';
import { georgeResolver, finalGeorgeIntro } from './george-recordings.js?v=studio-2';
import { offlineRoomConfig, readLocal, readPreferences, RoomSave, roomCacheKey, roomClient, writeLocal } from './connection.js?v=relationship-stories-2';
import { action, archiveMarkup, certificate, finaleLetter, labelled, shell } from './view.js?v=console-landscape-1';
import { georgeOuttake, keepsakeArt, keepsakeChapter, keepsakeMarkup, keepsakePageCue, keepsakePageVoice, keepsakePages, keepsakeText, memoryProgress } from './keepsake.js?v=finale-stage-2';
import { roomObjects, selectWingProp, wingMarkup, wingRoomMarkup, wingRooms } from './keepsake-rooms.js?v=finale-stage-2';
import { chamberAnchors } from './chamber-anchors.js?v=1';
import { archiveSet, targets } from './archive-sets.js?v=tide1';
import { endingReport } from './ending-report.js?v=2';
import { originalOutcomeMarkup, relationshipMarkup, reportMarkup, reportVoiceLabel } from './ending-report-view.js?v=2';

const props = {
  plate: ['Operational notice', 'The warning was printed on an old calibration sheet. The side marked with three relay ticks faces the console.'],
  speaker: ['Wall speaker', 'The speaker rings softly while the machine has power. Someone has handwritten “George” on its backplate.'],
  vent: ['Ventilation grate', 'Three narrow gaps have been cut inside the grille. Each one can be distinguished by its stamped number.'],
  clock: ['Facility clock', 'The hands hold their position even with the room powered down. A tiny second dial is set into the back.'],
  note: ['Service notes', 'The relays pass a signal from the room, through the contact bank, and into the memory reader. The experiments draw from a separate bus.'],
  monitor: ['CRT serial plate', 'A fragment of an older calibration strip is lodged under the bezel.'],
  light: ['Emergency lamp', 'A protective cage covers the lamp. A local power rocker sits beneath it.'],
  photo: ['Pinned photograph', 'A photograph marks the memory reader. The dates on its sleeve matter when the reader is online.'],
  drawer: ['Maintenance drawer', 'The drawer slides out just far enough to retrieve a flathead screwdriver.'],
  screw: ['Service fastener', 'The slotted head is too tight to turn by hand.'],
  credits: ['Engraved maker mark', 'The edge inscription was cut by hand. There may be more underneath the dust.'],
};

const stageNames = ['Signal relay', 'Contact relay', 'Memory reader', 'Transmission coupler'];
const sourcesForStage = [['plate', 'monitor', 'clock'], ['note', 'vent'], ['photo', 'clock'], []];
const humanList = items => new Intl.ListFormat('en', { style: 'long', type: 'conjunction' }).format(items);
const statusError = 'The service could not confirm the change. Reconnect and try again.';

export function mountRoom(host, { client, mode = 'live', call = roomClient(client, mode), viewer, finalePreview = false, back } = {}) {
  const preview = mode === 'preview';
  const exit = back || (preview ? '#/everlasting/command' : '#/dashboard');
  let active = true, save, config, registry, preferences, preferenceKey, currentPanel = '', currentSub = '';
  let room, dialog, body, title, narrator, sound, path, finaleCheckpointKey, caption, captionText = '', bootTimer, armedAt = 0, idleTimer;
  let gift, giftBusy = false, lastSignal = '', activeAudio = null, audioSerial = 0, audioTimer, animationFrame, monitorFrame, monitorEnding;
  const seenMemories = new Set();
  const visitedRooms = new Set();
  let stageDesk,held=false,locked=false,quietTimer,guardTimer;
  let postcardTimer, depthFrame, depthStage;
  const postcardCues = new WeakMap();
  const heardPages = new Set();
  let chamberStoryAnchors = new Map();
  const consoleInserts = new Set(['prop', 'settings', 'archive', 'memories', 'share']);
  const roomSelections = new Map();
  let keepsakeDraft = '';
  let heardRoomIntro = false;
  let archive = { category: 'all', sort: 'number', search: '', hint: '' };
  let openedAt = 0, hintShown = false, firstVisit = false, returnFocus;
  const cleanups = [];
  let giftLink, shareStatus={message:'Private / not sharing',active:false,code:''};

  const get = selector => room.querySelector(selector);
  const found = () => save.value.found;
  const count = () => Object.keys(found()).length;
  const status = text => { if (active && room) get('[data-er-save]').textContent = text; };
  let voiceDetail = '';
  let displayedFieldNote = null;
  const voiceStatus = text => {
    voiceDetail = text;
    const display = active && body?.querySelector('[data-er-voice-status]');
    const reportReading = narrator?.current?.privateScope === 'ending' && narrator.current.resumeOnTap;
    if (display) display.textContent = reportReading ? '' : text;
    const reportStatus = active && body?.querySelector('[data-er-report-status]');
    if (reportStatus) reportStatus.textContent = reportReading ? text : '';
    const noteStatus = active && body?.querySelector('[data-er-note-status]');
    if (noteStatus) noteStatus.textContent = narrator?.current?.privateScope === 'field-note' ? text : '';
  };
  const updateFinalScore = (speaking = false) => {
    const recordingPlaying = activeAudio && !activeAudio.paused && !activeAudio.ended;
    if (currentPanel === 'finale') sound.update(true, speaking || recordingPlaying ? null : 'dawn');
  };
  const setCaption = text => {
    captionText = text;
    if (active && caption) {
      caption.textContent = !dialog.hidden || !preferences.captions ? '' : text;
      get('[data-er-layer-caption]').textContent = !dialog.hidden && preferences.captions ? text : '';
    }
  };
  const setReadout = (heading, text, kicker = 'OHANA INDUSTRIES / FACILITY 626') => {
    clearMonitor();
    get('[data-er-heading]').textContent = heading;
    get('[data-er-readout]').textContent = text;
    get('[data-er-kicker]').textContent = kicker;
  };
  const dismiss = () => { if (dialog && !dialog.hidden) { dialog.hidden = true; afterClose(); } };
  const motion = () => preferences.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const haltAnimation = () => { cancelAnimationFrame(animationFrame); };
  const busy = () => giftBusy || Boolean(activeAudio);
  const changePreferences = () => {
    room.classList.toggle('er--lite', preferences.graphics === 'light');
    room.dataset.motion = preferences.motion;
    const sizes = { normal: '1rem', large: '1.2rem', largest: '1.4rem' };
    room.style.setProperty('--caption-size', sizes[preferences.captionSize]);
    setCaption(captionText);
    if (currentPanel === 'finale') updateFinalScore(narrator?.speaking);
    else sound?.update(!save.value.room.power);
    if (activeAudio) activeAudio.volume = preferences.master;
  };

  function wait(title, message, retry = false, riddles = false) {
    host.innerHTML = '<main class="er er--loading"><section class="er-wait"><p>OHANA INDUSTRIES / FACILITY 626</p><h1>' + html(title) + '</h1><p>' + html(message) + '</p>' + (retry ? action('Check access again', 'load') + ' ' : '') + '<a href="' + html(riddles ? '#/cases' : !preview && retry ? '#/everlasting' : exit) + '">' + (riddles ? 'Open the Storybook chapters' : !preview && retry ? 'Back to the premiere countdown' : 'Return to OHANA') + '</a></section></main>';
  }

  async function load() {
    if (!active) return;
    wait('Checking clearance', 'Contacting the anniversary vault.');
    let uid = viewer;
    try { uid ??= (await client.auth.getSession()).data?.session?.user?.id; } catch {}
    if (!active) return;
    if (!uid) return wait('Clearance required', 'Sign in through your OHANA account to enter.', true);
    const key = roomCacheKey(mode, uid);
    let entry, online = true;
    try { entry = await call('load'); }
    catch {
      online = false;
      const cache = !preview && readLocal(key + ':accessible');
      if (cache?.config) entry = cache;
    }
    if (!active) return;
    if (!entry?.config) {
      if (entry?.requiresRiddles) return wait('Finish the Storybook riddles', 'Solve all 20 Storybook riddles to open the finale.', true, true);
      if (entry?.sealed) return wait('Release sealed', Number.isFinite(Date.parse(entry.opensAt)) ? 'Player clearance opens ' + easternTime(Date.parse(entry.opensAt)) + '.' : 'Check with the Director for access.', true);
      return wait('Room unavailable', entry?.disabled ? 'The Director has not opened this version of the control room.' : statusError, true);
    }
    if (!preview && online) writeLocal(key + ':accessible', {
      config: offlineRoomConfig(entry.config), path: entry.path, legacy: entry.legacy
    });
    config = expandEquipment(entry.config);
    registry = buildRegistry(config); tuneRecords(registry);
    chamberStoryAnchors = chamberAnchors(registry, config.decoration?.relationshipStories);
    path = entry.path ?? { stage: 0, clues: {} };
    preferenceKey = key + ':preferences';
    finaleCheckpointKey = key + ':finale-checkpoint-v1';
    save = new RoomSave({ key, catalog: registry, initial: entry, call, report: text => { status(text); if (active) renderCounters(); } });
    preferences = readPreferences(preferenceKey, save.value.preferences);
    const resuming = Boolean(save.value.updatedAt || Object.keys(save.value.found).length);
    host.innerHTML = shell(preview);
    room = host.querySelector('.er');
    stageDesk=desk(room);
    bindDesk(stageDesk,value=>held=value);
    locked=!!save.value.room.counts.sealed;
    dialog = get('[data-er-scene]');
    body = get('[data-er-body]');
    title = get('#er-layer-title');
    caption = get('[data-er-caption]');
    narrator = new RoomNarrator(setCaption, voiceStatus, () => preferences, georgeResolver(client), updateFinalScore);
    sound = new RoomSound(() => preferences);

    if(!preview) installGiftShare();
    changePreferences();
    renderCounters();
    if (!online) status('Offline · saved on this device');
    // No automatic speech on return, refresh or route remount. Start a new player's briefing only after a real gesture.
    firstVisit = !resuming && !save.value.history['voice-intro'];
    if (locked) setReadout('Record saved','RESET ↖');
    else if (!preview && firstVisit) {
      const greeting = config.decoration?.personalWelcome;
      setReadout(greeting?.title || 'Night shift', missingInventory.finding,
        missingInventory.reference + ' / ' + missingInventory.receipt);
    }
    bootTimer = setTimeout(() => room.classList.remove('er--boot'), motion() ? 0 : 1100);
    if (preview && finalePreview) {
      try {
        const reply = await call('director-final-preview');
        if (active && reply?.gift) showFinal(reply.gift, false, readLocal(finaleCheckpointKey)?.autoResume === true);
        else if (active) status('Finale rehearsal unavailable');
      } catch { status('Finale rehearsal unavailable'); }
    } else if (!preview && online && path.complete && readLocal(finaleCheckpointKey)?.autoResume === true) {
      // Reauthorize through the existing gift RPC before reading any saved room.
      void finalReplay(true);
    } else armIdle();
  }

  function installGiftShare(){
    const ui=document.createElement('div');ui.className='er-gift-share-bar';ui.dataset.sharing='false';
    ui.innerHTML='<span data-gift-state role="status">Private / not sharing</span><button type="button" data-er="gift-share">Live gift view</button><button type="button" data-er="gift-stop" hidden>Stop sharing</button>';
    room.prepend(ui);
    giftLink=createGiftLink(client,'player',{captureElement:()=>room,snapshot:()=>{
      const control=config.controls.find(c=>c.id===currentSub);
      const scene=currentPanel==='finale'?'Final transmission':currentPanel==='outcome'?'Ending discovered':currentPanel==='mechanism'?(control?.label||'Local equipment'):currentPanel==='prop'?'Inspecting equipment':({service:'Destination chambers',archive:'Ending archive',relay:'Transmission circuit',memories:'Memory dossier',settings:'Settings',share:'Sharing settings'}[currentPanel]||'Main control room');
      return {scene,skin:currentPanel==='mechanism'?control?.skin||'':'',count:count()+Number(Boolean(path?.complete)),power:save.value.room.power,open:save.value.room.open};
    },onStatus:s=>{shareStatus=s;updateGiftShare();}});
  }
  function updateGiftShare(){
    if(!room)return;
    const state=room.querySelector('[data-gift-state]');if(!state)return;
    state.parentElement.dataset.sharing=String(Boolean(shareStatus.active||shareStatus.connecting));
    state.textContent=shareStatus.active?(shareStatus.video?'LIVE OHANA VIDEO ON':'LIVE GIFT VIEW ON'):shareStatus.connecting?'Connecting…':'Private / not sharing';
    room.querySelector('.er-gift-share-bar [data-er="gift-stop"]').hidden=!(shareStatus.active||shareStatus.connecting);
    const code=body?.querySelector('[data-gift-code]');if(code)code.textContent=shareStatus.code||'—';
    const message=body?.querySelector('[data-gift-message]');if(message)message.textContent=shareStatus.message;
    for(const start of body?.querySelectorAll('[data-er="gift-start"],[data-er="gift-video"]')||[])start.disabled=Boolean(shareStatus.active||shareStatus.connecting);
  }
  function giftShare(){
    if(preview||!giftLink)return;
    layer('share','Live gift view','<section class="er-watch-box"><h3>Enjoy the gift together</h3><p>Choose what Wyatt can see. Game view sends only the current scene and progress, not your screen or typed answers. OHANA-only video shows the visible game, including anything you open in it, only after you approve the browser prompt. Neither option captures your camera, microphone or other apps. Stop at any time. Share your private code only with Wyatt.</p><div class="er-watch-actions"><button type="button" data-er="gift-start">Start sharing my game view</button><button type="button" data-er="gift-video">Approve OHANA-only video</button><button type="button" data-er="gift-stop">Stop sharing</button><button type="button" data-er="gift-copy">Copy private code</button></div><p>Private session code: <strong data-gift-code>—</strong></p><p data-gift-message role="status"></p></section>');
    updateGiftShare();
  }
  function progressMarkup(kind, key, progress) {
    const p = progress[kind]?.[key] || {done:0,total:0};
    return '<span class="er-section-progress" data-progress-kind="'+html(kind)+'" data-progress-key="'+html(key)+'"><span><b data-progress-value>'+p.done+' / '+p.total+'</b> <small>endings</small></span><progress aria-label="Endings completed" max="'+Math.max(1,p.total)+'" value="'+p.done+'"></progress></span>';
  }
  function updateSectionProgress() {
    const progress = sectionProgress(registry, config.controls, found(), Boolean(path?.complete));
    for (const el of room.querySelectorAll('[data-progress-kind]')) {
      const p = progress[el.dataset.progressKind]?.[el.dataset.progressKey] || {done:0,total:0};
      el.querySelector('[data-progress-value]').textContent = p.done+' / '+p.total;
      const bar=el.querySelector('progress');bar.max=Math.max(1,p.total);bar.value=p.done;
      el.classList.toggle('is-complete',p.total>0&&p.done===p.total);
    }
  }
  function progressOverview() {
    const progress=sectionProgress(registry,config.controls,found(),Boolean(path?.complete));
    return '<section class="er-progress-overview" aria-label="Completion by section"><h3>Section completion</h3><div class="er-progress-list">'+Object.entries(progressLabels).filter(([key])=>progress.groups[key]?.total).map(([key,label])=>'<div class="er-progress-row"><span>'+html(label)+'</span>'+progressMarkup('groups',key,progress)+'</div>').join('')+'</div></section>';
  }
  function renderCounters() {
    if (!room) return;
    get('[data-er-count]').textContent = numbered(count() + Number(Boolean(path?.complete)));
    const panel = save.value.room;
    get('[data-er-hatch]').classList.toggle('er-hatch-open', panel.open);
    get('[data-er-service]').hidden = !panel.open;
    for(const entry of room.querySelectorAll('[data-er-destinations],[data-er-scene-destinations]'))entry.disabled=locked||!panel.open;
    get('[data-er-access]').textContent=panel.open?'OPEN':'LOCKED';
    for(const counter of room.querySelectorAll('[data-er-hud-count]'))counter.textContent=numbered(count()+Number(Boolean(path?.complete)));
    const screws = get('.er-screws');
    screws.hidden = panel.open;
    room.classList.toggle('er--unpowered', !panel.power);
    get('[data-er-screen]').dataset.live = String(panel.power);
    sync(stageDesk,panel,locked,count()+Number(Boolean(path?.complete)));
    updateSectionProgress();
  }

  // History keys use letters only so existing cloud save validation accepts them.
  // Two independent 32-bit hashes identify exact dialogue without saving private text.
  function speechKey(text) {
    let a = 2166136261, b = 5381;
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      a = Math.imul(a ^ code, 16777619);
      b = Math.imul(b, 33) ^ code;
    }
    return 'spoken-' + [a,b].map(n => (n >>> 0).toString(16).padStart(8,'0')
      .replace(/[0-9a-f]/g, ch => String.fromCharCode(97 + parseInt(ch,16)))).join('');
  }
  function sayOnce(lines, options = {}) {
    const history = { ...save.value.history };
    const fresh = (Array.isArray(lines) ? lines : [lines]).filter(text => {
      if (typeof text !== 'string' || !text.trim()) return false;
      const key = speechKey(text);
      if (history[key]) return false;
      history[key] = 1;
      return true;
    });
    if (!fresh.length) return;
    save.update({ history });
    narrator.enqueue(fresh, options);
  }
  function playReaction(key, options = {}) {
    if (busy() || currentPanel === 'finale') return;
    const history = save.value.history;
    const previous = Object.hasOwn(history, key) ? history[key] : 0;
    const text = lineFor(key, previous, count(), path.complete);
    if (!text) return;
    save.update({ history: { ...history, [key]: previous + 1 } });
    sayOnce(text, { key, ...options });
  }

  function alarmIfInterrupt() {
    if (narrator.current?.priority === 0 && opening.includes(narrator.current.text)) {
      sayOnce(lineFor('interrupt', 0, count(), false), { priority: 1, replace: true });
    }
  }

  function firstGesture() {
    if (!save) return;
    if (!openedAt) {
      openedAt = performance.now();
      sound.enable();
      sound.cue('startup');
      if (firstVisit) {
        firstVisit = false;
        save.update({ history: { ...save.value.history, 'voice-intro': 1 } });
        sayOnce(opening, { priority: 0 });
      }
    }
  }

  function armIdle() {
    clearTimeout(idleTimer);
    clearTimeout(quietTimer);
    if (!active || locked || (dialog && !dialog.hidden) || document.hidden) return;
    quietTimer=setTimeout(()=>{if(active&&!locked&&dialog.hidden&&!document.hidden) signal('quiet')},30000);
    const next = registry.filter(e => e.condition.type === 'idle' && !Object.hasOwn(found(), e.id))
      .sort((a, b) => a.condition.value - b.condition.value)[0];
    if (!next) return;
    armedAt = performance.now();
    idleTimer = setTimeout(() => interact('idle', (performance.now() - armedAt + 40) / 1000), next.condition.value * 1000);
  }

  function clearMonitor() {
    cancelAnimationFrame(monitorFrame);
    monitorEnding = null;
    const screen = room?.querySelector('[data-er-screen]');
    if (screen) { screen.classList.remove('er-screen--record'); delete screen.dataset.record; }
  }
  function setMonitor(ending) {
    cancelAnimationFrame(monitorFrame);
    monitorEnding = ending;
    const screen = get('[data-er-screen]');
    const canvas = get('[data-er-monitor]');
    if (!canvas) return;
    screen.classList.add('er-screen--record');
    screen.dataset.record = numbered(ending.number);
    canvas.setAttribute('aria-label', 'Record ' + numbered(ending.number) + ': ' + (ending.title || 'Final transmission'));
    const context = canvas.getContext('2d');
    if (!context) return;
    paintEndingMonitor(context, canvas.width, canvas.height, ending, ending.number, 6.5);
  }
  function animateMonitor() {
    cancelAnimationFrame(monitorFrame);
    if (!active || !monitorEnding || !dialog.hidden || document.hidden || !save.value.room.power) return;
    const ending = monitorEnding, canvas = get('[data-er-monitor]'), context = canvas?.getContext('2d');
    if (!context) return;
    const start = performance.now();
    let previous = -Infinity;
    const tick = now => {
      if (!active || !dialog.hidden || monitorEnding !== ending || document.hidden || !save.value.room.power) return;
      if (now - previous >= 48) { paintEndingMonitor(context, canvas.width, canvas.height, ending, ending.number, motion() || preferences.graphics === 'light' ? 6.5 : (now-start)/1000); previous=now; }
      if (!motion() && preferences.graphics === 'full' && now-start < 8000) monitorFrame=requestAnimationFrame(tick);
    };
    tick(start);
  }
  function afterClose() {
    if (!active || !dialog.hidden) return;
    clearTimeout(postcardTimer);
    const wasFinale = currentPanel === 'finale';
    haltAnimation();
    currentPanel = ''; currentSub = '';
    room.classList.remove('er--detail', 'er--console-insert');
    get('.er-scenery').inert = false;
    if (returnFocus?.isConnected) returnFocus.focus({preventScroll:true});
    returnFocus = null;
    if (activeAudio) stopPersonal();
    if (wasFinale) { parkFinale(); leaveKeepsake(); }
    stopEndingReport();
    room.classList.remove('er--finale');
    setCaption(captionText);
    sound.update(!save.value.room.power);
    animateMonitor();
    armIdle();
  }

  function layer(name, heading, markup, sub = '') {
    clearTimeout(postcardTimer);
    const samePanel = !dialog.hidden && currentPanel === name && currentSub === sub;
    if (!samePanel) {
      haltAnimation();
      if (activeAudio) stopPersonal();
      if (currentPanel === 'finale') { parkFinale(); leaveKeepsake(); }
      stopEndingReport();
    }
    clearTimeout(quietTimer); clearTimeout(idleTimer);
    cancelAnimationFrame(monitorFrame);
    currentPanel = name;
    currentSub = sub;
    room.classList.toggle('er--finale', name === 'finale');
    const inset = consoleInserts.has(name);
    room.classList.toggle('er--console-insert', inset);
    dialog.className = 'er-layer er-game-scene er-scene-page' + (inset ? ' er-console-insert' : '') + (name === 'archive' ? ' er-archive' : '') + (name === 'finale' ? ' er-warm' : '');
    dialog.dataset.scene = name;
    dialog.dataset.object = sub;
    title.textContent = heading;
    dialog.dataset.skin = name === 'mechanism' ? (config.controls.find(c => c.id === sub)?.skin || (config.controls.find(c=>c.id===sub)?.label==='Reality switchboard'?'switchboard':'')) : '';
    body.innerHTML = markup;
    updateSectionProgress();
    for(const counter of body.querySelectorAll('[data-er-hud-count]'))counter.textContent=numbered(count()+Number(Boolean(path?.complete)));
    if (dialog.hidden) {
      returnFocus = document.activeElement;
      dialog.hidden = false;
      room.classList.add('er--detail');
      get('.er-scenery').inert = true;
    }
    if (!samePanel) { dialog.scrollTop = 0; if (!inset) window.scrollTo(0,0); title.focus({preventScroll:true}); }
    setCaption(captionText);
    return body;
  }

  function fieldNoteMarkup(previous){
    const note=nextFieldNote(registry,found(),previous,save.value.room,config.controls);
    displayedFieldNote=note;
    const voiceButton='<button type="button" class="er-note-play" data-er="voice-note">▶ Hear George’s clue</button><p class="er-note-status" data-er-note-status role="status"></p>';

    if(!note)return '<aside class="er-field-note"><small>FACILITY 626 / FIELD NOTE</small><h3>All optional records recovered!</h3><p>Every optional ending in this archive has been discovered. The final transmission follows its own story path.</p>'+voiceButton+'</aside>';
    return '<aside class="er-field-note" aria-label="Next ending field note"><small>FACILITY 626 / FIELD NOTE</small><h3>Next lead · Record '+numbered(note.number)+'</h3><p class="er-field-location">'+html(note.location)+'</p><p>'+html(note.hint)+'</p>'+voiceButton+'<details><summary>Need a more direct clue?</summary><p>'+html(note.solution)+'</p></details>'+(note.destination&&!locked?action('Visit equipment','mechanism','data-source="'+html(note.destination)+'"'):action('Return to control room','close'))+'</aside>';
  }
  function latestFieldNote(){
    const latest=registry.filter(e=>Object.hasOwn(found(),e.id)).sort((a,b)=>String(found()[b.id]).localeCompare(String(found()[a.id]))||b.number-a.number)[0];
    return fieldNoteMarkup(latest);
  }
  function stopEndingReport() {
    if (narrator?.current?.resumeOnTap && narrator.current.privateScope === 'ending') narrator.stop(true);
  }

  function playEndingReport(ending) {
    const report = signalReport(endingReport(ending, config.decoration?.relationshipStories),ending);
    if (narrator.current?.text === report.narration && narrator.resumeBlocked()) return;
    narrator.enqueue(report.narration, {
      priority: 5, replace: true, privateScope: 'ending', preferBundled: true, resumeOnTap: reportVoiceLabel(report)
    });
    if (!preferences.voice || !preferences.master || !preferences.narration) {
      voiceStatus('Turn on narration and audio in Settings to hear George.');
    }
  }

  function revealPostcard(outcome, focus = false) {
    if (!active || dialog.hidden || !outcome?.isConnected || !body.contains(outcome)) return;
    const card = outcome.querySelector('[data-er-postcard]');
    if (!card) return;
    clearTimeout(postcardTimer);
    if (focus && card.hidden) haltAnimation();
    card.hidden = false;
    const play = postcardCues.get(outcome);
    postcardCues.delete(outcome);
    play?.();
    outcome.querySelector('[data-er-postcard-status]').textContent = 'Postcard ready.';
    outcome.querySelector('[data-er="postcard"]').textContent = 'Go to postcard';
    if (focus) {
      card.querySelector('h3')?.focus({ preventScroll:true });
      card.scrollIntoView({block:'start',behavior:motion()?'instant':'smooth'});
    }
  }

  function afterOutcome(ending, replay = false) {
    stopEndingReport();
    clearTimeout(postcardTimer);
    if (!replay) {
      narrator.stop(true);
      locked=true;
      clearTimeout(quietTimer);
      save.update({ room:{...save.value.room,counts:{...save.value.room.counts,sealed:1}}, found: { ...found(), [ending.id]: new Date().toISOString() } });
      renderCounters();
    }
    setMonitor(ending);
    const report = signalReport(endingReport(ending, config.decoration?.relationshipStories),ending);
    const art = '<canvas width="640" height="360" role="img" aria-label="Animated monitor for record ' + numbered(ending.number) + '" data-er-ending-monitor="' + numbered(ending.number) + '"></canvas>';
    const delayedCard = !replay && !motion() && preferences.graphics === 'full';
    const resultMarkup = '<article class="er-outcome">' +
      '<div class="er-ending-screen">' + art + '<nav class="er-postcard-controls" aria-label="Ending controls">' +
      action(delayedCard ? 'Show postcard now' : 'Go to postcard', 'postcard', 'aria-controls="er-postcard-' + numbered(ending.number) + '"', 'er-button--accent') +
      (locked?action('Reset ↻','reset'):action('Return to the room', 'close')) + '<span data-er-postcard-status role="status"></span></nav></div>' +
      '<section class="er-ending-postcard" id="er-postcard-' + numbered(ending.number) + '" data-er-postcard' + (delayedCard ? ' hidden' : '') + '>' +
      '<header class="er-postcard-header"><div><p class="er-micro">OHANA POST / DISCOVERED ENDING</p><h3 tabindex="-1">' +
      html(ending.title) + '</h3><p>' + html(ending.legacyCategory || ending.category) + ' · ' + html(ending.difficulty) +
      '</p></div><span class="er-postmark" aria-label="Record ' + numbered(ending.number) + '"><small>RECORD</small><b>' +
      numbered(ending.number) + '</b><small>OHANA</small></span></header>' +
      relationshipMarkup(report.relationship) + originalOutcomeMarkup(ending, report.relationship) +
      reportMarkup(ending, report) + '</section>' + (!replay ? fieldNoteMarkup(ending) : '') +
      '<div class="er-actions">' + action('Read ending aloud', 'voice-ending', 'data-record="' + html(ending.id) + '"') +
      action('View archive', 'archive') + (locked?action('Reset ↻','reset'):action('Back to console', 'close')) + '</div><p data-er-voice-status role="status"></p></article>';
    layer('outcome', 'Record ' + numbered(ending.number), resultMarkup);
    const outcome = body.querySelector('.er-outcome');
    const canvas = outcome.querySelector('canvas'), context = canvas.getContext('2d');
    if (context) {
      const start = performance.now();
      let previous = -Infinity;
      const frame = now => {
        if (now - previous > 32) { paintEndingMonitor(context, canvas.width, canvas.height, ending, ending.number, motion() || preferences.graphics === 'light' ? 6.5 : (now - start) / 1000); previous = now; }
        if (!motion() && preferences.graphics === 'full' && now - start < 7000) animationFrame = requestAnimationFrame(frame);
      };
      frame(start);
    }
    sound.cue('ending');
    // The monitor finishes before George reads a newly discovered postcard.
    // Opening a saved card is quiet unless its own replay button is chosen.
    if (!replay) {
      postcardCues.set(outcome, () => {
        if (report.relationship || ending.signal) {
          sayOnce(report.narration, {
            priority: 3, replace: true, privateScope: 'ending', preferBundled: true, resumeOnTap: reportVoiceLabel(report)
          });
        } else {
          sayOnce(ending.text, { priority: 3, replace: true, privateScope: 'ending' });
          if (preferences.voice) narrator.enqueue(fieldNoteSpeech(displayedFieldNote), { priority: 3, privateScope: 'field-note' });
        }
      });
      if (delayedCard) postcardTimer = setTimeout(() => revealPostcard(outcome), 7000);
      else revealPostcard(outcome);
    }
  }

  function interact(type, value) {
    if (!active || locked) return false;
    clearTimeout(idleTimer);
    if (type !== 'idle') alarmIfInterrupt();
    const result = step(save.value.room, { type, value }, config, registry, found());
    if (type !== 'idle') save.update({ room: result.room });
    renderCounters();
    if (type === 'power') {
      sound.update(!result.room.power);
      if (result.room.power) setReadout('System online', 'PHOSPHOR RESTORED · CIRCUITS RETAINED');
      else setReadout('Standby', 'LOCAL POWER INTERRUPTED');
    }
    if (type === 'drawer') setReadout('Tool recovered', 'MAINTENANCE INVENTORY / FLATHEAD');
    if (type === 'screw' && result.room.open) setReadout('Service unlocked', 'AUXILIARY CONTROL BUS AVAILABLE');
    if (result.ending) { afterOutcome(result.ending); return true; }
    if (['unpowered', 'locked'].includes(result.reaction) || type === 'red' || result.reaction === 'miss') {
      if (type === 'red') setReadout('Night shift', 'CYCLE ' + numbered(result.room.counts.red || 0));
      if (result.reaction === 'miss') setReadout('Relay idle', 'NO REGISTERED OUTCOME FOR THAT INPUT');
    }
    if (!['digit','clear','dial','set-dial','select','idle'].includes(type)) {
      sound.cue(result.reaction === 'miss' ? 'miss' : type);
      playReaction(result.reaction);
    }
    armIdle();
    return false;
  }

  function inspect(source) {
    if(source==='drawer')return tray();
    if(source==='screw'&&!save.value.room.open)return tray();
    if(source!=='screw'&&interact(source))return;
    if (source === 'screw' && save.value.room.open) return service();
    const words = props[source] || [];
    if (!words.length) return;
    let clue = path.clues?.[source];
    const placard = config.decoration?.placards?.[source === 'plate' ? 'warning' : source];
    const observation = Array.isArray(placard) ? placard.join(' · ') : '';
    if (source === 'light') clue = '<p class="er-micro">Operate the rocker switch beneath the lamp.</p>';
    else clue = clue ? '<p class="er-inset">' + html(clue) + '</p>' : '';
    if (source === 'speaker') clue += '<div class="er-actions">' + action('Play George’s introduction', 'voice-opening') +
      action('Listen to the narrator', 'voice-test') +
      '</div><p data-er-voice-status role="status">' + html(voiceDetail) + '</p>';
    const artwork = {
      drawer: '<div class="er-object er-drawer-inside"><div class="er-drawer-tray"><button type="button" class="er-tool" data-er="inspect" data-source="screw" aria-label="Examine the service fastener"><i></i><b></b></button><div class="er-spare-screws"><i></i><i></i><i></i></div><span class="er-tool-label">FLATHEAD / TOOL 01</span></div><div class="er-drawer-front"><b></b></div></div>',
      screw: '<div class="er-object er-fastener-art"><i></i><span>SL–04 / SERVICE ACCESS</span></div>',
      vent: '<div class="er-object er-vent-art"><i></i><i></i><i></i><i></i><i></i></div>',
      clock: '<div class="er-object er-clock-art"><b>12</b><b>6</b><i></i><i></i><span>OHANA</span></div>',
      speaker: '<div class="er-object er-speaker-art"><i></i><span>GEORGE / VOICE CHANNEL</span></div>',
      monitor: '<div class="er-object er-monitor-art"><div>PHOSPHOR TERMINAL<br>TYPE 06 / MK–626</div></div>',
      light: '<div class="er-object er-light-art' + (save.value.room.power ? ' is-lit' : '') + '"><i></i><span>EMERGENCY POWER</span><button type="button" class="er-rocker" data-er="power" aria-label="' + (save.value.room.power ? 'Cut local power' : 'Restore local power') + '" aria-pressed="' + save.value.room.power + '"><b>I</b><b>O</b></button></div>',
      plate: '<div class="er-object er-plate-art"><b>!</b><strong>NO UNAUTHORISED<br>CONTACT</strong><span>OPERATIONAL NOTICE 626</span></div>',
      note: '<div class="er-object er-paper-art"><b>MAINTENANCE LOG</b><i></i><i></i><i></i><i></i><span>FACILITY 626</span></div>',
      credits: '<div class="er-object er-plate-art"><b>O</b><strong>OHANA INDUSTRIES</strong><span>DESIGNED BY WYATT</span></div>',
      photo: '<div class="er-object er-photo-art">' + (get('.er-photo svg')?.outerHTML || '') + '<span>FIELD PHOTO / PRIVATE</span></div>'
    }[source] || '';
    if (source === 'drawer') clue += '<p class="er-micro">Select the screwdriver to examine the service fastener.</p>';
    layer('prop', words[0], '<div class="er-object-view">' + artwork + '<section class="er-object-info"><p class="er-micro">FACILITY INSPECTION / ' + html(source) + '</p><h3>' + html(words[0]) + '</h3><p>' + html(words[1]) + '</p>' +
      (source === 'monitor' && config.decoration?.personalWelcome?.text ? '<p>' + html(config.decoration.personalWelcome.text) + '</p>' : '') +
      (observation ? '<p class="er-micro">' + html(observation) + '</p>' : '') + clue + '</section></div>', source);
  }

  function chamberSignature(id, compact = false) {
    const personal = config.decoration?.personalChambers?.[id];
    const themes = chamberStoryAnchors.get(id);
    if (!personal?.title && !themes?.length) return '';
    const label = personal?.title || (compact ? themes[0] : themes.join(' · '));
    return compact
      ? '<span class="er-chamber-signature" aria-hidden="true"><i>✦</i>' + html(label) + '</span>'
      : '<aside class="er-chamber-placard" aria-label="Personal theme"><span aria-hidden="true">✦</span><div>' +
          '<small>' + (personal?.title ? 'BUNNY’S ROOM NOTES' : 'MEMORY THEMES IN THIS ROOM') + '</small><strong>' + html(label) + '</strong>' +
          (personal?.text ? '<p>' + html(personal.text) + '</p>' : '') + '</div></aside>';
  }

  function service() {
    if (!save.value.room.open) return tray();
    const progress=sectionProgress(registry,config.controls,found(),Boolean(path?.complete));
    const hardware = (label, id, cmd, skin = '') => '<button type="button" class="er-hardware er-hardware--' + html(id) + ' er-chamber-card' + '" data-skin="' + html(skin) + '" data-er="' + html(cmd) + '" data-source="' + html(id) + '" aria-label="' + html(label) + '"' + (chamberStoryAnchors.has(id) ? ' aria-description="Memory theme: ' + html((config.decoration?.personalChambers?.[id]?.title || chamberStoryAnchors.get(id)[0])) + '"' : '') + '><span class="er-hardware-face" aria-hidden="true">' + (archiveSet(skin, true) || roomArt(skin) || hardwareArt(id)) + '</span><b>' + html(label) + '</b>' + chamberSignature(id, true) + (progress.chambers[id] ? progressMarkup('chambers',id,progress) : '') + '</button>';
    layer('service', 'Access chambers and destinations', '<div class="er-cinema-facility"><aside class="er-cinema-left"><div class="er-cinema-paper"><b>DESTINATIONS</b><p>☑ Explore<br>☐ Solve<br>☐ Collect<br>☐ Uncover<br>☐ Repeat...</p><small>FACILITY 626 / FIELD NOTES</small></div><div class="er-cinema-barcode" aria-hidden="true"></div><small class="er-cinema-tag">CLEARANCE 626–A</small><button type="button" class="er-cinema-prop" data-er="inspect" data-source="note" aria-label="Read field notes"><i></i>Maintenance log</button></aside><div class="er-service-board"><div class="er-board-rail"><span>OHANA NETWORK / DESTINATION MATRIX</span><i></i><span>ACCESS GRANTED</span></div>' + progressOverview() + '<div class="er-section-heading"><p class="er-micro">Local circuits</p>'+progressMarkup('groups','local',progress)+'</div><div class="er-hardware-grid">' +
      [['Keypad','keypad'], ['Receiver','dial'], ['Contact matrix','wire'], ['Service notes','note'], ['Maker mark','credits'], ['Set aside the cup','cup']]
         .map(([label, id]) => hardware(label, id, ['note','credits'].includes(id) ? 'inspect' : id === 'cup' ? 'cup' : 'mechanism')).join('') +
      '</div>' + ['chronology','constellation','command','portal','other'].map(family=>{
        const parts=config.controls.filter(c=>c.kind==='selector'&&(c.equipmentFamily||'other')===family);
        if(!parts.length)return '';
        const label={chronology:'Recovered specimens and workshops',constellation:'Optics and living systems',command:'Special-purpose machines',portal:'Access chambers and destinations',other:'Remaining laboratory equipment'}[family];
        return '<section class="er-equipment-zone" data-er-zone="'+family+'"><div class="er-section-heading"><p class="er-micro">'+label+'</p>'+progressMarkup('groups',family,progress)+'</div><div class="er-hardware-grid">'+parts.map(c=>hardware(c.label,c.id,'mechanism',c.skin||(c.id==='switchbank'?'switchboard':''))).join('')+'</div></section>';
      }).join('') + '<div class="er-section-heading"><p class="er-micro">Transmission circuit</p>'+progressMarkup('groups','transmission',progress)+'</div><div class="er-actions">' +
      hardware(path.complete ? 'Revisit transmission' : stageNames[path.stage] || stageNames[3], 'relay-unit', path.complete ? 'final-replay' : 'relay') +
      hardware('Memory dossier', 'dossier', 'memories') + '</div></div><aside class="er-cinema-right"><div class="er-cinema-tank" aria-hidden="true"><span>626</span><i></i><i></i><i></i><b>CONTAINMENT</b></div><div class="er-cinema-terminal"><small>FACILITY SIGNAL</small><svg viewBox="0 0 120 42" aria-hidden="true"><path d="M0 23h15l7-7 7 16 8-26 8 33 7-16h15l8-9 7 18 9-24 8 15h21" fill="none" stroke="currentColor" stroke-width="2"/></svg><b>RELAY STANDBY</b></div><button type="button" data-er="memories" class="er-cinema-prop">Memory dossier access</button></aside></div><div class="er-cinema-deck"><button type="button" class="er-cinema-dial" data-er="mechanism" data-source="dial" aria-label="Open signal receiver"><i></i><span>SIGNAL</span></button><button type="button" class="er-cinema-switch" data-er="mechanism" data-source="wire" aria-label="Open contact matrix"><i></i><span>CONTACTS</span></button><button type="button" class="er-cinema-activate" data-er="red" aria-label="Activate primary control"><i></i><span>ACTIVATE</span></button><button type="button" class="er-cinema-switch" data-er="mechanism" data-source="keypad" aria-label="Open service keypad"><i></i><span>KEYPAD</span></button><button type="button" class="er-cinema-dial" data-er="settings" aria-label="Open facility settings"><i></i><span>SETTINGS</span></button></div><footer class="er-cinema-hud"><span><b>OBJECTIVE</b> · Select a chamber and explore.</span><span>ENDINGS DISCOVERED <b data-er-hud-count>000</b> / 626</span></footer>');
    playReaction('service');
  }

  function mechanism(id) {
    if(!save.value.room.open)return tray();
    const r = save.value.room;
    let markup = '';
    const control = config.controls.find(c => c.id === id && c.kind === 'selector');
    if (id === 'keypad') markup = '<output data-er-digits aria-label="Entered code">' + html(r.code.padEnd(4, '·')) + '</output>' +
      '<div class="er-keypad">' + [...'123456789', 'CLR', '0', 'ENT'].map(d => action(d, 'keypad', 'data-value="' + d + '"')).join('') + '</div>';
    if (id === 'dial') markup = '<div class="er-radio-display"><span>FREQUENCY / KHZ</span><output data-er-radio-number>' + String(r.dial).padStart(3,'0') + '</output><div class="er-radio-scale"></div></div><div class="er-radio-dial"><div class="er-radio-wheel" aria-hidden="true" style="--radio-angle:' + (-135+r.dial*270/999) + 'deg"><i></i></div><input type="range" min="0" max="999" value="' + r.dial + '" data-er-radio-slider aria-label="Receiver tuning dial"><span class="er-micro">TURN TO SELECT FREQUENCY</span></div><div class="er-actions">' + labelled('Frequency', '<input type="number" min="0" max="999" step="1" inputmode="numeric" data-er-frequency value="' + r.dial + '">') + action('Tune', 'tune', '', 'er-button--accent') + '</div>';
    if (id === 'wire') markup = '<output data-er-wires aria-label="Contact sequence">' + html(r.sequence.join(' / ') || '— — —') + '</output><div class="er-actions">' +
      CONTACTS.map(c => action(c[0].toUpperCase() + c.slice(1), 'wire', 'data-value="' + c + '" data-contact="' + c + '"', 'er-contact')).join('') + '</div>';
    if (control && (control.skin || control.label === 'Reality switchboard')) {
      const selected = panelValues(r, control);
      const controls = control.groups.map((g, i) => '<section class="er-instrument" data-equipment-group="'+i+'"><span class="er-instrument-label">'+html(g.label)+'</span><output data-er-option="'+i+'" aria-live="polite">'+html(selected[i])+'</output><div class="er-instrument-handles">'+action('−','rotate','data-index="'+i+'" data-value="-1" aria-label="Previous '+html(g.label)+'"','er-instrument-step')+'<button type="button" class="er-instrument-knob" data-er="rotate" data-index="'+i+'" data-er-detent="'+i+'" data-value="1" style="--detent:'+(g.options.length>1?-135+Math.max(0,g.options.indexOf(selected[i]))*270/(g.options.length-1):0)+'deg" aria-label="Turn '+html(g.label)+'"><i></i></button>'+action('+','rotate','data-index="'+i+'" data-value="1" aria-label="Next '+html(g.label)+'"','er-instrument-step')+'</div><div class="er-instrument-slots">'+g.options.map(option=>'<button type="button" data-er="equipment-pick" data-index="'+i+'" data-value="'+html(option)+'" aria-pressed="'+String(selected[i]===option)+'" title="'+html(option)+'" aria-label="'+html(option)+'"><i></i><span>'+html(option)+'</span></button>').join('')+'</div></section>').join('');
      const activate = '<button type="button" class="er-world-actuator" data-er="commit" data-source="'+html(id)+'" aria-label="'+html(control.submit || 'Activate module')+'"><i></i><span>'+html(control.submit || 'Activate module')+'</span></button>';
      const channels = config.controls.filter(c => c.kind === 'selector' && (c.skin || c.id === 'switchbank'));
      const dialSelector = '<div class="er-channel-selector"><label>Chamber channel <select data-er-chamber-channel>' +
        channels.map(c => '<option value="' + html(c.id) + '"' + (c.id === id ? ' selected' : '') + '>' + html(c.label) + '</option>').join('') +
        '</select></label>' + action('Tune chamber', 'tune-chamber') + '</div>';
      const boardRail = '<div class="er-board-console-head"><div class="er-board-readout">' +
        '<small>OHANA / LIVE CIRCUIT</small><strong>' + html(control.label) + '</strong>' +
        '<output class="er-world-status" data-er-mechanism-status aria-live="polite">SYSTEM READY</output></div>' +
        '<nav aria-label="Console shortcuts">' + action('Record archive', 'archive') +
        action('← Return to corridor', 'service') + '</nav>' + dialSelector + '</div>';
      const skin=control.skin||'switchboard';
      const environment='<div class="er-world-stage tide-room" data-skin="'+html(skin)+'"><div class="tide-set">'+
        (archiveSet(skin)||roomArt(skin,true)||hardwareArt(id))+sceneObjects(control,selected,html,targets(skin))+
        '</div><div class="er-world-floor"><div class="er-world-console">'+boardRail+controls+activate+
        '<div class="er-world-progress">'+progressMarkup('chambers',id,sectionProgress(registry,config.controls,found(),Boolean(path?.complete)))+'</div></div></div>';
      layer('mechanism',control.label,environment+chamberSignature(id),id);
      return;
    }
    if (control) {
      const selected = panelValues(r, control);
      markup = (roomArt(control.skin) ? '<div class="er-built-room" data-skin="'+html(control.skin)+'"><div class="er-built-stage">'+roomArt(control.skin)+'<div class="er-room-plaque">'+html(roomTitle(control.skin))+'</div></div><div class="er-room-workbench">' : '') + '<div class="er-selector-bank'+(control.skin?' er-special-selectors':'')+'">' + control.groups.map((g, i) => {
        if (control.skin) {
          return '<section class="er-selection-tray" data-equipment-group="'+i+'"><div class="er-dial-label">'+html(g.label)+'</div><div class="er-selection-items">'+g.options.map(option=>'<button type="button" class="er-equipment-choice" data-er="equipment-pick" data-index="'+i+'" data-value="'+html(option)+'" aria-pressed="'+String(selected[i]===option)+'"><span aria-hidden="true">'+equipmentGlyph(option)+'</span><b>'+html(option)+'</b></button>').join('')+'</div><output data-er-option="'+i+'">'+html(selected[i])+'</output></section>';
        }
        const position = g.options.indexOf(selected[i]);
        const degrees = g.options.length > 1 ? -135 + position * 270 / (g.options.length - 1) : 0;
        const stage = '<button type="button" class="er-knob er-turnable" data-er="rotate" data-index="' + i + '" data-value="1" data-er-detent="' + i + '" style="--detent:' + degrees + 'deg" aria-label="Turn ' + html(g.label) + ' clockwise"></button>';
        const left = action('−', 'rotate', 'data-index="' + i + '" data-value="-1" aria-label="Turn ' + html(g.label) + ' counterclockwise"');
        const right = '<span class="er-engraved-arrow" aria-hidden="true">↻</span>';
        const select = '<div class="er-dial-label">' + html(g.label) + '</div><output data-er-option="' + i + '" aria-label="' + html(g.label) + '">' + html(selected[i]) + '</output><select hidden data-er-selector="' + i + '" aria-label="' + html(g.label) + '">' + g.options.map(option => '<option ' + (selected[i] === option ? 'selected' : '') + '>' + html(option) + '</option>').join('') + '</select>';
        return '<div class="er-selector-slot"><div class="er-detents">' + left + stage + right + '</div>' + select + '</div>';
      }).join('') + '</div><div class="er-actions">' +
        action(control.submit || 'Activate module', 'commit', 'data-source="' + html(id) + '"', 'er-button--accent er-physical-trigger') + '</div>' + (roomArt(control.skin) ? '</div></div>' : '');
    }
    if (!markup) return;
    layer('mechanism', ({ keypad: 'Service keypad', dial: 'Signal receiver', wire: 'Contact matrix' })[id] || control.label,
      '<div class="er-device er-device--' + html(id) + '"><div class="er-board-rail"><span>OHANA INDUSTRIES</span><i></i><span>MODULE / ' + html(id) + '</span></div>' + chamberSignature(id) + markup + '</div><p data-er-mechanism-status role="status"></p>' + action('Return to hatch', 'service'), id);
  }

  function setPanelOption(index, option) {
    if(!save.value.room.power)return;
    const control = config.controls.find(c => c.id === currentSub && c.kind === 'selector');
    const group = control?.groups[index];
    if (!group?.options.includes(option)) return;
    interact('select', { panel: control.id, index, option });
    const select = body.querySelector('[data-er-selector="' + index + '"]');
    const knob = body.querySelector('[data-er-detent="' + index + '"]');
    const position = group.options.indexOf(panelValues(save.value.room, control)[index]);
    const target=body.querySelector('[data-pick="'+index+'"]');
    if(target){
      target.textContent=group.options[position];
      const set=target.closest('.tide-set');
      set.style.setProperty('--glow', (position*73+index*39)+'deg');
      if(!motion())set.querySelector('svg')?.animate([{transform:'scale(1.07)'},{transform:'scale(1)'}],360);
    }
    if (select) select.value = group.options[position];
    const display = body.querySelector('[data-er-option="' + index + '"]');
    if (display) display.textContent = group.options[position];
    body.querySelectorAll('[data-equipment-group="'+index+'"] [data-er="equipment-pick"]').forEach(choice=>choice.setAttribute('aria-pressed',String(choice.dataset.value===group.options[position])));
    if (knob) knob.style.setProperty('--detent', (group.options.length > 1 ? -135 + position * 270 / (group.options.length - 1) : 0) + 'deg');
    sound.cue('click');
  }

  function relay() {
    if (path.complete) { void finalReplay(); return; }
    const stage = Math.min(3, path.stage || 0);
    const clues = sourcesForStage[stage];
    const reminder = clues.length ? '<p>Inspect ' + html(humanList(clues.map(id => props[id][0].toLowerCase()))) + ' for the active circuit marks.</p>' : '<p>All three relays are carrying signal. The coupler can open the final transmission.</p>';
    const hints = ['Read the same numbered notch across all three parts.', 'Read the grate left to right, then compare with the wire order inside the service notes.', 'Compare the date markings in the photograph sleeve with the mark on the back of the clock.', ''];
    let controls = '';
    if (stage === 0 || stage === 2) {
      controls = '<div class="er-relay-keyboard">' + labelled(stage === 0 ? 'Relay code' : 'Memory date', '<input type="search" inputmode="numeric" autocomplete="off" maxlength="' + (stage === 0 ? '3' : '4') + '" size="6" data-er-relay-input>') + '<div class="er-keypad">' + [...'123456789','CLR','0','⌫'].map(d => action(d,'relay-digit','data-value="' + d + '"')).join('') + '</div></div>';
    }
    if (stage === 1) controls = '<div class="er-socket-bank">' + [1,2,3].map(n => '<section class="er-socket-unit"><span>SOCKET 0' + n + '</span><button type="button" class="er-socket" data-er="relay-socket" data-index="' + (n-1) + '" data-contact="" aria-label="Contact ' + n + ': cycle wire"><i></i><b>EMPTY</b></button><select hidden aria-label="Contact ' + n + '" data-er-relay-contact><option value="">Choose a wire</option>' + CONTACTS.map(c => '<option value="' + c + '">' + c + '</option>').join('') + '</select></section>').join('') + '</div>';
    layer('relay', stageNames[stage], '<div class="er-device er-relay-device"><div class="er-board-rail"><span>TRANSMISSION CIRCUIT</span><i></i><span>RELAY / ' + (stage + 1) + '</span></div><div class="er-relay-bank" aria-hidden="true">' + [0,1,2,3].map(n => '<span class="' + (n < stage ? 'is-connected' : n === stage ? 'is-active' : '') + '"><i></i><b>0' + (n + 1) + '</b></span>').join('') + '</div>' + reminder + '<form data-er-relay-form>' + controls +
      '<div class="er-actions"><button class="er-button er-button--accent" type="submit">' + (stage === 3 ? 'Connect final transmission' : 'Test relay') + '</button>' + action('Return to hatch', 'service') +
      '</div></form><p data-er-relay-status role="status">' + html(lastSignal) + '</p>' +
      (hints[stage] ? '<details ' + (preferences.hints === 'gentle' || hintShown ? 'open' : '') + '><summary>Relay hint</summary><p>' + html(hints[stage]) + '</p></details>' : '') + '</div>');
  }

  function memories() {
    const notes = config.decoration?.notes || [];
    layer('memories', 'Memory dossier', '<p>Personal archive records are recovered through discoveries.</p>' +
      notes.map(n => Number(n.threshold) <= count()
        ? '<article class="er-inset"><h3>' + html(n.title) + '</h3><p>' + html(n.body) + '</p></article>'
        : '<p class="er-micro">Sealed · ' + html(n.threshold) + ' discoveries</p>').join('') + action('Return to hatch', 'service'));
  }

  function archiveView(focus = '') {
    layer('archive', 'Record archive', latestFieldNote() + progressOverview() + archiveMarkup(registry, found(), path.complete, archive));
    if (focus) {
      const element = body.querySelector('[data-er-archive="' + focus + '"]');
      if (element) {
        element.focus({ preventScroll: true });
        if (focus === 'hint') element.closest('details').open = true;
      }
    }
  }

  function settings() {
    const ranges = [['master','Master volume'], ['narration','Narrator volume'], ['music','Music and ambience'], ['effects','Sound effects']];
    const switches = [['voice','Enable narration'], ['captions','Subtitles'], ['lowEffects','Reduce sound intensity']];
    const selects = [
      ['captionSize','Subtitle size',[['normal','Normal'], ['large','Large'], ['largest','Largest']]],
      ['graphics','Graphics quality',[['full','Full'], ['light','Lightweight']]],
      ['motion','Reduced motion',[['system','Follow device'], ['reduce','Always reduce']]],
      ['hints','Hint frequency',[['manual','On request'], ['gentle','Show relay hints']]],
    ];
    layer('settings', 'Control room settings', '<div class="er-settings">' +
      ranges.map(([id, title]) => labelled(title, '<input data-er-setting="' + id + '" type="range" min="0" max="1" step="0.05" value="' + preferences[id] + '">')).join('') +
      switches.map(([id, title]) => labelled(title, '<input data-er-setting="' + id + '" type="checkbox" ' + (preferences[id] ? 'checked' : '') + '>')).join('') +
      selects.map(([id, title, options]) => labelled(title, '<select data-er-setting="' + id + '">' + options.map(([value, text]) => '<option value="' + value + '" ' + (preferences[id] === value ? 'selected' : '') + '>' + text + '</option>').join('') + '</select>')).join('') +
      '</div><div class="er-actions">' + (preview?'':action('Live gift view','gift-share')) + action('Fullscreen / landscape', 'fullscreen') + action('Restart current puzzle', 'reset') +
      '<a href="' + html(exit) + '" class="er-button" data-er="exit">' + (preview ? 'Director command' : 'Exit to OHANA dashboard') +
      '</a></div><p data-er-settings-status role="status"></p>');
    playReaction('settings', { priority: 2 });
  }

  function stopPersonal() {
    audioSerial++;
    clearTimeout(audioTimer);
    if (activeAudio) {
      const audio = activeAudio;
      activeAudio = null;
      audio.pause(); audio.removeAttribute('src'); audio.load();
      updateFinalScore();
    }
  }

  async function personal() {
    const area = body.querySelector('[data-er-audio]');
    if (!area) return;
    const keepFocus = area.contains(document.activeElement);
    stopPersonal();
    narrator.stop(true);
    const serial = audioSerial;
    const audio = document.createElement('audio');
    const offerRetry = message => {
      if (!active || serial !== audioSerial || !area.isConnected) return;
      const restoreFocus = keepFocus || area.contains(document.activeElement);
      stopPersonal();
      updateFinalScore();
      const status = document.createElement('p');
      status.setAttribute('role', 'status');
      status.textContent = message;
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'er-button';
      retry.dataset.er = 'final-audio-retry';
      retry.textContent = 'Retry original recording';
      area.replaceChildren(status, retry);
      if (restoreFocus) retry.focus();
    };
    audio.controls = true;
    audio.preload = 'metadata';
    audio.volume = preferences.master;
    audio.setAttribute('aria-label', 'Wyatt’s original recording');
    activeAudio = audio;
    area.textContent = 'Authorizing Wyatt’s recording…';
    audioTimer = setTimeout(() => offerRetry('The recording is taking too long to load. Check your connection and retry.'), 12000);
    try {
      if (!client?.storage) throw Error('Unavailable');
      const { data, error } = await client.storage.from(directorAudioBucket).createSignedUrl(directorAudioPath('final'), 300);
      if (!active || serial !== audioSerial || !area.isConnected) return;
      if (error || !data?.signedUrl) throw Error('Unavailable');
      audio.addEventListener('playing', () => {
        if (activeAudio !== audio) return;
        clearTimeout(audioTimer);
        narrator.stop(true);
        updateFinalScore(true);
      });
      for (const event of ['pause', 'ended']) {
        audio.addEventListener(event, () => { if (activeAudio === audio) updateFinalScore(); });
      }
      audio.addEventListener('error', () => offerRetry('Playback could not start. You can retry without leaving this scene.'), { once: true });
      audio.src = data.signedUrl; area.replaceChildren(audio);
      if (keepFocus) audio.focus();
      await audio.play().catch(error => {
        if (error?.name === 'NotAllowedError') {
          if (activeAudio !== audio) return;
          clearTimeout(audioTimer);
          const hint = document.createElement('p');
          hint.setAttribute('role', 'status');
          hint.textContent = 'Tap Play on the recording to start audio.';
          area.append(hint);
          audio.addEventListener('playing', () => hint.remove(), { once: true });
          updateFinalScore();
          return;
        }
        offerRetry('Playback could not start. You can retry without leaving this scene.');
      });
    } catch {
      offerRetry('The recording could not be authorized. Check your connection and retry.');
    }
  }

  function finalMonitor() {
    const canvas = body.querySelector('[data-er-final-monitor]');
    const context = canvas?.getContext('2d');
    if (!context) return;
    haltAnimation();
    const start = performance.now(); let previous = -Infinity;
    const frame = now => {
      if (!active || currentPanel !== 'finale' || !canvas.isConnected) return;
      if (now-previous>=48) { paintEndingMonitor(context,canvas.width,canvas.height,{final:true},626,motion() || preferences.graphics === 'light' ? 6.5 : (now-start)/1000); previous=now; }
      if (!motion() && preferences.graphics === 'full' && now-start<8000) animationFrame=requestAnimationFrame(frame);
    };
    frame(start);
  }
  function finalHandoff(position) {
    // Only a completed player room with an authorized final gift reaches this text.
    if (preview || !path.complete || position !== 'letter') return '';
    return '<section data-er-final-handoff aria-labelledby="er-handoff-title">' +
      '<p class="er-micro">ITEM FOUND / OUTSIDE THE STORYBOOK</p>' +
      '<h3 id="er-handoff-title">Open the envelope marked FOR BUNNY ONLY.</h3>' +
      '<p>If you don’t have it yet, ask Wyatt.</p></section>';
  }

  function leaveKeepsake() {
    seenMemories.clear();
    visitedRooms.clear();
    heardPages.clear();
    roomSelections.clear();
    heardRoomIntro = false;
    keepsakeDraft = '';
    const note = body?.querySelector('[data-er-keepsake-note]');
    if (note) note.value = '';
    narrator.stop(true);
  }

  function trackMemory(event) {
    const card = event.target;
    if (currentPanel !== 'finale' || !card.isConnected || !card.matches('details[data-memory-index]') || !card.open) return;
    const index = Number(card.dataset.memoryIndex);
    seenMemories.add(index);
    card.dataset.seen = 'true';
    const star = body.querySelector('button[data-memory-index="' + index + '"]');
    if (star) star.dataset.seen = 'true';
    const counter = body.querySelector('[data-er-memory-count]');
    if (counter) counter.textContent = memoryProgress(body.querySelectorAll('details[data-memory-index]').length, seenMemories.size);
  }

  function openMemory(index) {
    if (!Number.isInteger(index)) return;
    const card = body.querySelector('details[data-memory-index="' + index + '"]');
    if (!card) return;
    card.open = true;
    card.querySelector('summary')?.focus();
  }

  function downloadKeepsake(filename, text) {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  function focusKeepsake() {
    dialog.scrollTop = 0;
    window.scrollTo(0, 0);
    (body.querySelector('[data-er-keepsake-heading], [data-er-finale-scene]') ||
      body.querySelector('h3'))?.focus({ preventScroll: true });
  }

  function announceWing(cue) {
    narrator.enqueue(cue, { priority: 10, replace: true, privateScope: 'final', resumeOnTap: 'Play George' });
    if (!preferences.voice || !preferences.master || !preferences.narration) {
      voiceStatus('Turn on narration and audio in Settings to hear George.');
    }
  }

  function enterKeepsake(page) {
    const chapter = keepsakeChapter(gift);
    if (!chapter || currentPanel !== 'finale' || typeof page !== 'string') return;
    const ids = wingRooms(chapter);
    const id = page.startsWith('room-') ? page.slice(5) : '';
    if (!keepsakePages.includes(page) && !(page === 'wing' && ids.length) && !ids.includes(id)) return;
    if (page === 'note' && shareStatus.video) void giftLink.stop();
    stopPersonal();
    narrator.stop(true);
    if (ids.includes(id)) {
      const first = !visitedRooms.has(id);
      visitedRooms.add(id);
      finalBody(true, page);
      if (first && preferences.voice) announceWing(chapter.rooms[id].narration);
    } else {
      finalBody(true, page);
      if (page === 'wing' && !heardRoomIntro && preferences.voice) {
        heardRoomIntro = true;
        announceWing(chapter.roomIntro.narration);
      } else if (preferences.voice && !heardPages.has(page)) {
        const cue = keepsakePageCue(chapter, page);
        if (cue) {
          heardPages.add(page);
          announceWing(cue);
        }
      }
    }
  }

  function touchWingProp(index) {
    const container = body.querySelector('[data-er-wing-room]');
    const chapter = keepsakeChapter(gift);
    const id = container?.dataset.room;
    if (!wingRooms(chapter).includes(id)) return;
    const item = roomObjects(chapter.rooms[id])[index];
    if (!item) return;
    roomSelections.set(id, index);
    rememberFinale(true, 'room-' + id, false);
    selectWingProp(container, id, index, item);
    if (item.narration) announceWing(item.narration);
  }

  function finalBody(showGift = false, position = 'letter', originalStory = false) {
    if (!gift || currentPanel !== 'finale') return;
    rememberFinale(showGift, position, originalStory);
    const chapter = keepsakeChapter(gift);
    const ids = wingRooms(chapter);
    if (showGift && ids.length && !originalStory) {
      const id = position.startsWith('room-') ? position.slice(5) : '';
      if (position === 'wing' || ids.includes(id)) {
        haltAnimation();
        body.innerHTML = position === 'wing'
          ? wingMarkup(chapter, ids, visitedRooms)
          : wingRoomMarkup(id, chapter.rooms[id], roomSelections.get(id), {
              handoff: preview || path.complete, preview, nextRoom: ids[ids.indexOf(id) + 1] || ''
            });
        focusKeepsake();
        return;
      }
    }
    const art = chapter && showGift
      ? keepsakeArt(chapter, originalStory ? '' : position, seenMemories)
      : '<canvas class="er-final-monitor" width="640" height="360" role="img" aria-label="Final transmission monitor" data-er-final-monitor></canvas>';
    let content;
    if (showGift && chapter && !originalStory) {
      const originalScene = Object.hasOwn(gift.scenes || {}, gift.start) ? gift.start : null;
      content = keepsakeMarkup(chapter, position, {
        originalScene, seen: seenMemories, draft: keepsakeDraft, wing: ids.includes('envelope')
      }) + keepsakePageVoice(chapter, position);
      if (ids.length) content += '<div class="er-actions">' +
        action('All memory rooms', 'keepsake-page', 'data-value="wing"') + '</div>';
    } else if (showGift) {
      const scene = Object.hasOwn(gift.scenes || {}, position) ? gift.scenes[position] : null;
      content = (chapter ? '' : '<p class="er-micro">PROJECT EVERLASTING · RECORD 626</p><h3 tabindex="-1">' +
        html(gift.content?.title || gift.record?.title || 'Final transmission') + '</h3>' +
        (gift.content?.text ? '<p class="er-finale-letter">' + html(finaleLetter(gift.content.text)) + '</p>' : '') +
        '<div data-er-audio></div>' + finalHandoff(position)) +
        (scene ? '<h3 tabindex="-1" data-er-finale-scene>' + html(scene.title) + '</h3><p>' + html(scene.narration) + '</p>' : '') +
        (scene?.choices?.length ? '<div class="er-actions">' + scene.choices.map(([label, id]) =>
          action(label, 'final-scene', 'data-source="' + html(id) + '"')).join('') + '</div>' : '') +
        '<div class="er-actions">' + (chapter
          ? action('Back to Wyatt’s letter', 'keepsake-page', 'data-value="letter"')
          : action('Return to the archive', 'archive')) + '</div><p data-er-voice-status role="status"></p>';
    } else {
      const memories = registry.filter(e => e.personal && Object.hasOwn(found(), e.id));
      content = '<p class="er-micro">Project Everlasting</p><h3>Final transmission available</h3>' +
        (typeof chapter?.introduction === 'string'
          ? '<p>' + html(chapter.introduction) + '</p>'
          : '<p>Memory archive restored.<br>Director authorization accepted.<br>Experiment 626 complete.</p>') +
        (memories.length ? '<ul>' + memories.slice(-6).map(e => '<li>' + html(e.title) + '</li>').join('') + '</ul>' : '') +
        '<div class="er-actions">' + action('Open Wyatt’s transmission', 'final-gift', '', 'er-button--accent') +
        action('Play George’s introduction', 'final-george') + '</div><p data-er-voice-status role="status"></p>';
    }
    body.innerHTML = '<article class="er-finale-layout' + (chapter && showGift ? ' er-keepsake' : '') + '">' +
      art + '<div class="er-finale-copy">' + content + '</div></article>';
    if (showGift) focusKeepsake();
    finalMonitor();
  }

  function finalIntro() {
    const chapter = keepsakeChapter(gift);
    if (wingRooms(chapter).length && chapter.roomIntro.narration) return chapter.roomIntro.narration;
    if (!chapter && Array.isArray(gift?.narration) &&
      gift.narration.some(line => typeof line === 'string' && line.trim())) return gift.narration;
    return finalGeorgeIntro;
  }

  // Save navigation only. Never cache the private gift, captions, audio URLs, or notes.
  function rememberFinale(open, position, story) {
    if (!(preview ? finalePreview : path.complete)) return;
    writeLocal(finaleCheckpointKey, {
      open, position, story, autoResume: true, visited: [...visitedRooms], selections: [...roomSelections]
    });
  }

  function parkFinale() {
    const checkpoint = readLocal(finaleCheckpointKey);
    if (checkpoint?.autoResume) writeLocal(finaleCheckpointKey, { ...checkpoint, autoResume: false });
  }

  function restoreFinale(checkpoint) {
    if (!checkpoint || checkpoint.open !== true || typeof checkpoint.position !== 'string') return false;
    const chapter = keepsakeChapter(gift);
    const ids = wingRooms(chapter);
    const page = checkpoint.position;
    const story = checkpoint.story === true;
    if (story ? !Object.hasOwn(gift.scenes || {}, page)
      : chapter ? !(keepsakePages.includes(page) || (page === 'wing' && ids.length) || ids.some(id => page === 'room-' + id))
      : page !== 'letter') return false;
    if (Array.isArray(checkpoint.visited)) {
      for (const id of ids) if (checkpoint.visited.includes(id)) visitedRooms.add(id);
    }
    if (Array.isArray(checkpoint.selections)) {
      for (const pair of checkpoint.selections.slice(0, ids.length)) {
        if (!Array.isArray(pair)) continue;
        const [id, index] = pair;
        if (ids.includes(id) && Number.isInteger(index) && roomObjects(chapter.rooms[id])[index]) roomSelections.set(id, index);
      }
    }
    const currentRoom = ids.find(id => page === 'room-' + id);
    if (currentRoom && !story) visitedRooms.add(currentRoom);
    finalBody(true, page, story);
    const notice = document.createElement('p');
    notice.className = 'er-resume-notice';
    notice.setAttribute('role', 'status');
    notice.textContent = 'Picked up where you left off.';
    const copy = body.querySelector('.er-finale-copy, .er-wing-heading');
    if (copy) copy.prepend(notice);
    return true;
  }

  function showFinal(value, replay = false, resume = false) {
    const checkpoint = resume ? readLocal(finaleCheckpointKey) : null;
    gift = value;
    leaveKeepsake();
    renderCounters();
    layer('finale', 'Final transmission', '');
    sound.update(true, 'dawn');
    setReadout('Transmission ready', 'MEMORY ARCHIVE RESTORED · EXPERIMENT 626 COMPLETE');
    setMonitor({final:true,number:626,title:'Final transmission'});
    if (restoreFinale(checkpoint)) return;
    const openLegacyGift = replay && !keepsakeChapter(gift);
    finalBody(openLegacyGift);
    if (openLegacyGift) void personal();
    if (!replay && !preview && !wingRooms(keepsakeChapter(gift)).length) {
      sayOnce(finalIntro(), { priority: 10, replace: true, privateScope: 'final' });
    }
  }

  async function finalReplay(resume = false) {
    if (giftBusy || !path.complete) return;
    giftBusy = true;
    try {
      const reply = await call('replay');
      if (active && reply?.gift) showFinal(reply.gift, true, resume);
      else if (active) status('Reconnect to replay the final transmission');
    } catch { status('Reconnect to replay the final transmission'); }
    finally { giftBusy = false; if (resume && currentPanel !== 'finale') armIdle(); }
  }

  async function submitRelay(form) {
    if (giftBusy || !save.value.room.open || !save.value.room.power) {
      const out = body.querySelector('[data-er-relay-status]');
      if (out) out.textContent = 'Restore the service power before testing the relay.';
      return;
    }
    const stage = Math.min(3, path.stage || 0);
    const input = form.querySelector('[data-er-relay-input]')?.value.trim() ||
      [...form.querySelectorAll('[data-er-relay-contact]')].map(node => node.value).join(',');
    const button = form.querySelector('button[type="submit"]');
    giftBusy = true;
    button.disabled = true;
    lastSignal = '';
    try {
      const reply = await call(stage === 3 ? 'transmit' : 'relay', { stage, input });
      if (!active) return;
      if (!reply?.path) { lastSignal = 'The circuit is still sealed.'; return; }
      path = reply.path;
      if (!preview) writeLocal(preferenceKey.replace(/:preferences$/, ':accessible'), { config: offlineRoomConfig(config), path });
      if (reply.gift && currentPanel === 'relay') { showFinal(reply.gift); return; }
      if (reply.wrong) lastSignal = 'The relay did not recognize that pattern.';
      else if (reply.limited) lastSignal = 'The relay is cooling. Wait a moment before trying again.';
      else lastSignal = 'Relay accepted. Inspect the next circuit marks.';
      if (reply.wrong) sound.cue('miss'); else if (!reply.limited) sound.cue('ending');
    } catch { lastSignal = statusError; }
    finally {
      giftBusy = false;
      if (active && currentPanel === 'relay') {
        if (path.stage !== stage || path.complete) relay();
        else { button.disabled = false; const status = form.parentElement?.querySelector('[data-er-relay-status]'); if (status) status.textContent = lastSignal; }
      }
    }
  }

  function reset() {
    locked=false; held=false;
    clearTimeout(guardTimer);
    stageDesk.querySelector('.guard').textContent='RESET';stageDesk.querySelector('.guard').dataset.raised='false';
    save.update({ room: freshPuzzle() });
    renderCounters(); dismiss(); sound.update(); narrator.stop();
    setReadout('Night shift', 'W + B  /  09 • 14');
    playReaction('reset', { priority: 2 });
    armIdle();
  }

  async function fullscreen() {
    const line = body.querySelector('[data-er-settings-status]');
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (room.requestFullscreen) {
        await room.requestFullscreen();
        if (matchMedia('(pointer: coarse)').matches && typeof screen.orientation?.lock==='function') {
          await screen.orientation.lock('landscape').catch(()=>{});
        }
      }
      else if (line) line.textContent = 'This browser does not offer fullscreen for this room.';
    } catch { if (line) line.textContent = 'Fullscreen could not start.'; }
  }

  function signal(key){
    const e=registry.find(x=>x.signal===key&&!Object.hasOwn(found(),x.id));
    if(!e||locked||!save.value.room.power)return false;
    afterOutcome(e);return true;
  }
  function marks(next){
    const r=save.value.room;
    save.update({room:{...r,counts:{...r.counts,...next}}});
    renderCounters();
  }
  function tray(){
    layer('prop','Maintenance drawer','<div class="tide-tray"><button data-er="take"><i></i>'+
      (save.value.room.tool?'Flathead equipped • return':'Take flathead')+'</button></div>','drawer');
  }
  function bits(){
    const mask=save.value.room.counts.mask||0;
    layer('prop','Relay bank','<div class="tide-bits">'+[8,4,2,1].map((v,i)=>
      '<button data-er="flip" data-value="'+v+'" aria-label="Switch '+(i+1)+'" aria-pressed="'+!!(mask&v)+'"><i></i></button>').join('')+
      '</div><center>'+(mask===10?'RX • 014':'○  /  ●')+'</center>','bits');
  }
  function click(event) {
    const b = event.target.closest('[data-er]');
    if(event.isTrusted&&event.detail&&b===swiped&&performance.now()<swipeUntil)return;
    if(dialog?.dataset.object==='manual'&&!dialog.hidden && !b){dismiss();return}
    if (!b || !host.contains(b)) return;
    const { er: id, source, value, record } = b.dataset;
    if (id === 'load') { void load(); return; }
    if (!save) return;
    firstGesture();
    if(locked && ['service','mechanism','power','inspect','relay','commit','rotate','equipment-pick','red','cup'].includes(id))return;
    if(!preferences.lowEffects && !motion())navigator.vibrate?.(id==='red'?30:7);
    if(id!=='red')sound.cue('click');
    const r=save.value.room;
    if(dialog.hidden)armIdle();
    switch (id) {
      case 'guard':
        if(locked||b.textContent==='PULL')reset();
        else {b.textContent='PULL';b.dataset.raised='true';guardTimer=setTimeout(()=>{b.textContent='RESET';b.dataset.raised='false'},3000)}
        break;
      case 'manual':
        layer('prop','Tape 14','<button class="tide-note" data-er="close">Bunny’s night shift<br>● ○ ● ○ → RX 014<br>IX · XIV / MM DD<br>● 3 s &nbsp; • &nbsp; ☾ 30 s<br>— Wyatt</button>','manual');break;
      case 'kit':
        layer('prop','Bezel fittings','<div class="tide-kit">'+['plate','vent','photo','clock','speaker','light','monitor','note','credits'].map(k=>action(props[k]?.[0]||k,'inspect','data-source="'+k+'"')).join('')+'</div>','kit');break;
      case 'tray':tray();break;
      case 'take':
        dismiss();
        if(!interact('drawer'))setReadout('Flathead ready','SL–04  /  ⊖   ⊖');
        break;
      case 'turn': {
        if(!r.tool){setReadout('Slotted bolts','← TOOL DRAWER');break}
        const bolts=(r.counts.bolts||0)|Number(value);
        marks({bolts});
        if(bolts===3)interact('screw');
        else setReadout('One bolt left','SL–04  /  1 OF 2');
        break;
      }
      case 'bits': bits();break;
      case 'flip':{
        const mask=(r.counts.mask||0)^Number(value);
        marks({mask,tuned:0});
        if(mask===10&&signal('bits'))break;
        bits();body.querySelector('[data-value="'+value+'"]').focus({preventScroll:true});
        setReadout(mask===10?'Receiver ready':'Relay bank',mask===10?'RX 014':mask.toString(2).padStart(4,'0'));
        break;
      }
      case 'close': dismiss(); break;
      case 'gift-share': giftShare(); break;
      case 'gift-start': if(!preview)void giftLink?.start(); break;
      case 'gift-video': if(!preview)void giftLink?.startVideo(); break;
      case 'gift-stop': void giftLink?.stop(); break;
      case 'gift-copy': if(giftLink?.code)void navigator.clipboard.writeText(giftLink.code).catch(()=>{}); break;
      case 'red': {
        const long=held;held=false;
        if(!long||!signal('hold'))interact('red');
        break;
      }
      case 'inspect': inspect(source); break;
      case 'service': service(); break;
      case 'mechanism': mechanism(source); break;
      case 'archive': archiveView(); playReaction('archive'); break;
      case 'postcard': revealPostcard(b.closest('.er-outcome'), true); break;
      case 'tune-chamber': {
        const channel = body.querySelector('[data-er-chamber-channel]')?.value;
        if (save.value.room.open && channel !== currentSub && config.controls.some(c =>
          c.id === channel && c.kind === 'selector' && (c.skin || c.id === 'switchbank'))) mechanism(channel);
        break;
      }
      case 'relay': lastSignal = ''; hintShown = false; relay(); break;
      case 'memories': memories(); break;
      case 'settings': settings(); break;
      case 'voice-opening': narrator.enqueue(opening, { priority: 5, replace: true }); break;
      case 'voice-test': narrator.enqueue('The narrator has been given a microphone. This was a mistake.', { priority: 5, replace: true }); break;
      case 'voice-note': {
        if (!preferences.voice || !preferences.master || !preferences.narration) {
          const status=body.querySelector('[data-er-note-status]');
          if(status)status.textContent='Narration is muted. Enable it in Settings; the written clue remains available.';
        } else narrator.enqueue(fieldNoteSpeech(displayedFieldNote), { priority: 5, replace: true, privateScope: 'field-note' });
        break;
      }
      case 'voice-ending': {
        const ending = registry.find(e => e.id === record);
        if (ending && Object.hasOwn(found(), record)) narrator.enqueue(ending.text, { priority: 5, replace: true, privateScope: 'ending' });
        break;
      }
      case 'voice-report': {
        const ending = registry.find(e => e.id === record);
        if (ending && Object.hasOwn(found(), record)) playEndingReport(ending);
        break;
      }
      case 'voice-report-stop': narrator.stop(true); break;
      case 'relay-digit': {
        const input = body.querySelector('[data-er-relay-input]');
        if (input) input.value = value === 'CLR' ? '' : value === '⌫' ? input.value.slice(0,-1) : (input.value + value).slice(0,input.maxLength);
        sound.cue('click'); break;
      }
      case 'relay-socket': {
        const field = body.querySelectorAll('[data-er-relay-contact]')[Number(b.dataset.index)];
        if (!field) break;
        const choices = ['', ...CONTACTS];
        field.value = choices[(choices.indexOf(field.value) + 1) % choices.length];
        b.dataset.contact = field.value;
        b.querySelector('b').textContent = field.value.toUpperCase() || 'EMPTY';
        sound.cue('click'); break;
      }
      case 'keypad': {
        const type = value === 'CLR' ? 'clear' : value === 'ENT' ? 'submit' : 'digit';
        if(type==='submit'&&r.counts.tuned&&r.code==='0914'&&signal('chain'))break;
        if (!interact(type, value)) {
          body.querySelector('[data-er-digits]').textContent = save.value.room.code.padEnd(4, '·');
          if (type === 'submit') body.querySelector('[data-er-mechanism-status]').textContent = 'No new record for this input.';
        }
        break;
      }
      case 'tune': {
        const input = body.querySelector('[data-er-frequency]');
        if (!input.reportValidity()) break;
        interact('set-dial', Number(input.value));
        marks({tuned:Number(r.counts.mask===10 && Number(input.value)===14)});
        if(save.value.room.counts.tuned){
          body.querySelector('[data-er-mechanism-status]').textContent='DATE CHANNEL • IX / XIV';
          setReadout('Keypad online','MM DD • IX / XIV');break;
        }
        if (!interact('tune')) body.querySelector('[data-er-mechanism-status]').textContent = 'No new signal was received.';
        break;
      }
      case 'wire':
        if (!interact('wire', value)) body.querySelector('[data-er-wires]').textContent = save.value.room.sequence.join(' / ');
        break;
      case 'equipment-pick': setPanelOption(Number(b.dataset.index), value); break;
      case 'rotate': {
        const control = config.controls.find(c => c.id === currentSub && c.kind === 'selector');
        const index = Number(b.dataset.index);
        const next = cycleExperimentValue(control, save.value.room.panels[currentSub], index, Number(value));
        if (next) setPanelOption(index, next[index]);
        break;
      }
      case 'commit': {
        const stage = body.querySelector('.er-world-stage');
        if(stage){stage.classList.remove('er-energized');void stage.offsetWidth;stage.classList.add('er-energized');}
        if (!interact('commit:' + source)) body.querySelector('[data-er-mechanism-status]').textContent = 'This configuration did not produce a new record.';
        break;
      }
      case 'cup':
        if (!interact('cup')) setCaption('The cup is still warm.');
        break;
      case 'power': if (!interact('power')) { const lamp = body.querySelector('.er-light-art'); if (lamp) { const on=save.value.room.power; lamp.classList.toggle('is-lit',on); b.setAttribute('aria-pressed',String(on)); b.setAttribute('aria-label',on ? 'Cut local power' : 'Restore local power'); } } break;
      case 'replay': {
        const ending = registry.find(e => e.id === record);
        if (ending && Object.hasOwn(found(), record)) afterOutcome(ending, true);
        break;
      }
      case 'final-replay': void finalReplay(true); break;
      case 'final-george':
        if (currentPanel === 'finale' && gift) {
          if (wingRooms(keepsakeChapter(gift)).length) {
            heardRoomIntro = true;
            if (!narrator.resumeBlocked()) announceWing(finalIntro());
          } else narrator.enqueue(finalIntro(), { priority: 10, replace: true, privateScope: 'final' });
        }
        break;
      case 'final-gift':
        if (wingRooms(keepsakeChapter(gift)).length) enterKeepsake('wing');
        else {
          narrator.stop(true); finalBody(true);
          if (!keepsakeChapter(gift)) void personal();
        }
        break;
      case 'final-audio-retry': if (currentPanel === 'finale') void personal(); break;
      case 'keepsake-page': enterKeepsake(value); break;
      case 'keepsake-room-prop':
        if (currentPanel === 'finale') touchWingProp(Number(b.dataset.index));
        break;
      case 'keepsake-room-voice': {
        const chapter = keepsakeChapter(gift);
        if (currentPanel !== 'finale' || !wingRooms(chapter).length) break;
        if (narrator.resumeBlocked()) break;
        const id = body.querySelector('[data-er-wing-room]')?.dataset.room;
        announceWing(id ? chapter.rooms[id].narration : chapter.roomIntro.narration);
        break;
      }
      case 'keepsake-prop-voice': {
        const id = body.querySelector('[data-er-wing-room]')?.dataset.room;
        const chapter = keepsakeChapter(gift);
        if (currentPanel !== 'finale' || !wingRooms(chapter).includes(id)) break;
        const prop = roomObjects(chapter.rooms[id])[roomSelections.get(id)];
        if (prop?.narration && !narrator.resumeBlocked()) announceWing(prop.narration);
        break;
      }
      case 'keepsake-page-voice': {
        const cue = keepsakePageCue(keepsakeChapter(gift), value);
        if (currentPanel === 'finale' && cue) {
          if (activeAudio?.isConnected) {
            activeAudio.pause();  // Preserve the original's native Play control.
          } else if (activeAudio) {
            stopPersonal();
            const area = body.querySelector('[data-er-audio]');
            if (area) area.innerHTML = action('Play Wyatt’s original recording', 'final-audio-retry');
          }
          if (!narrator.resumeBlocked()) announceWing(cue);
        }
        break;
      }
      case 'keepsake-room-silence': if (currentPanel === 'finale') narrator.stop(true); break;
      case 'keepsake-afterword-voice': {
        const afterword = keepsakeChapter(gift)?.roomAfterword;
        if (currentPanel === 'finale' && afterword?.narration && !narrator.resumeBlocked()) announceWing(afterword.narration);
        break;
      }
      case 'keepsake-signal':
        if (currentPanel === 'finale') openMemory(Number(b.dataset.memoryIndex));
        break;
      case 'keepsake-outtake':
        if (currentPanel === 'finale' && keepsakeChapter(gift)?.outtake) {
          narrator.enqueue(georgeOuttake, { priority: 10, replace: true, preferBundled: true });
          if (!preferences.voice || !preferences.master || !preferences.narration) {
            voiceStatus('Turn on narration and audio in Settings to hear George.');
          }
        }
        break;
      case 'keepsake-download': {
        const chapter = currentPanel === 'finale' && keepsakeChapter(gift);
        if (chapter?.version >= 2) downloadKeepsake('OHANA-626-keepsake.txt', keepsakeText(chapter));
        break;
      }
      case 'keepsake-download-note':
        if (currentPanel === 'finale' && keepsakeDraft.trim()) {
          downloadKeepsake('OHANA-626-my-page.txt', 'OHANA-626\n\n' + keepsakeDraft.trim() + '\n');
        }
        break;
      case 'final-scene': {
        if (currentPanel !== 'finale' || !Object.hasOwn(gift?.scenes || {}, source)) break;
        stopPersonal(); narrator.stop(true); finalBody(true, source, true);
        const line = gift.scenes[source]?.narration;
        if (typeof line === 'string') narrator.enqueue(line, { priority: 9, replace: true, privateScope: 'final' });
        break;
      }
      case 'certificate': certificate(registry, found(), path.complete); break;
      case 'fullscreen': void fullscreen(); break;
      case 'reset': reset(); break;
      case 'exit': playReaction('leave', { priority: 3 }); break;
    }
  }

  function input(event) {
    const target = event.target;
    if (target.matches('[data-er-keepsake-note]')) {
      keepsakeDraft = target.value;
      body.querySelector('[data-er="keepsake-download-note"]').disabled = !keepsakeDraft.trim();
      return;
    }
    if (!target.matches('[data-er-radio-slider],[data-er-frequency]')) return;
    const value = Math.max(0, Math.min(999, Number(target.value) || 0));
    const other = body.querySelector(target.matches('[data-er-radio-slider]') ? '[data-er-frequency]' : '[data-er-radio-slider]');
    if (other) other.value = value;
    const display = body.querySelector('[data-er-radio-number]');
    if (display) display.textContent = String(value).padStart(3, '0');
    body.querySelector('.er-radio-wheel')?.style.setProperty('--radio-angle',(-135+value*270/999)+'deg');
  }
  function escapePanel(event) { if (event.key === 'Escape' && (dialog && !dialog.hidden) && !giftBusy) { event.preventDefault(); dismiss(); } }
  function change(event) {
    const target = event.target;
    if (target.dataset.erSetting) {
      const id = target.dataset.erSetting;
      preferences[id] = target.type === 'range' ? Number(target.value) : target.type === 'checkbox' ? target.checked : target.value;
      writeLocal(preferenceKey, preferences);
      save.update({ preferences: { ...preferences } });
      if (id === 'voice' || id === 'master' || id === 'narration') {
        narrator.stop();
        if (id === 'voice' && !preferences.voice) playReaction('mute', { priority: 2 });
      }
      changePreferences();
    }
    if (target.dataset.erSelector) setPanelOption(Number(target.dataset.erSelector), target.value);
    if (target.dataset.erArchive) {
      const id = target.dataset.erArchive;
      archive[id] = target.value;
      archiveView(id);
    }
  }
  function submit(event) {
    if (!event.target.matches('[data-er-relay-form]')) return;
    event.preventDefault(); void submitRelay(event.target);
  }
  function online() {
    if (!save) return;
    void save.flush();
    call('state').then(reply => {
      if (active && reply?.path) { path = reply.path; renderCounters(); }
    }).catch(() => {});
  }
  function visibility() { if (!save) return; if (document.hidden) { clearTimeout(quietTimer); clearTimeout(idleTimer); void save.flush(); } else armIdle(); }

  function resetDepth() {
    cancelAnimationFrame(depthFrame);
    depthStage?.style.removeProperty('--er-look-x');
    depthStage?.style.removeProperty('--er-look-y');
    depthStage = null;
  }

  function lookIntoArchive(event) {
    if (event.pointerType !== 'mouse' || currentPanel !== 'mechanism' || motion() ||
        preferences.graphics !== 'full') return;
    const stage = event.target.closest?.('.er-world-stage');
    if (!stage || !stage.querySelector('.er-archive-set')) return;
    if (stage !== depthStage) { resetDepth(); depthStage = stage; }
    const x = event.clientX, y = event.clientY;
    cancelAnimationFrame(depthFrame);
    depthFrame = requestAnimationFrame(() => {
      if (depthStage !== stage || !stage.isConnected) return;
      const box = stage.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const offset = (position, start, span) => Math.max(-1, Math.min(1, 2 * (position - start) / span - 1));
      stage.style.setProperty('--er-look-x', (offset(x, box.left, box.width) * 13).toFixed(1) + 'px');
      stage.style.setProperty('--er-look-y', (offset(y, box.top, box.height) * 9).toFixed(1) + 'px');
    });
  }

  function leaveArchiveView(event) {
    if (depthStage && (!(event.relatedTarget instanceof Node) || !depthStage.contains(event.relatedTarget))) resetDepth();
  }

  let swipeStart,swiped,swipeUntil=0;
  function startSwipe(event){
    const b=event.target.closest('[data-er=flip],.guard,.paper,.bay:not(.service),.er-rocker');
    swipeStart=b&&!b.disabled?{b,y:event.clientY,x:event.clientX,id:event.pointerId}:null;
    if(swipeStart)b.setPointerCapture(event.pointerId);
  }
  function endSwipe(event){
    if(!swipeStart||swipeStart.id!==event.pointerId)return;
    const {x,y,b}=swipeStart;
    swipeStart=null;
    if(Math.abs(event.clientY-y)<Math.max(15,Math.abs(event.clientX-x)))return;
    swiped=b;swipeUntil=performance.now()+240;
    b.click();
  }
  host.addEventListener('toggle', trackMemory, true);
  cleanups.push(() => host.removeEventListener('toggle', trackMemory, true));
  for (const [target, type, listener] of [[host,'click',click], [host,'pointermove',lookIntoArchive], [host,'pointerdown',startSwipe],[host,'pointerup',endSwipe],[host,'pointerout',leaveArchiveView], [host,'change',change], [host,'submit',submit], [host,'input',input], [document,'keydown',escapePanel],
    [window,'online',online], [document,'visibilitychange',visibility]]) {
    target.addEventListener(type, listener); cleanups.push(() => target.removeEventListener(type, listener));
  }
  const stopOnPageHide=()=>{void giftLink?.stop();};window.addEventListener('pagehide',stopOnPageHide);cleanups.push(()=>window.removeEventListener('pagehide',stopOnPageHide));
  void load();
  return () => {
    if (!active) return;
    active = false;
    clearTimeout(quietTimer);clearTimeout(guardTimer);clearTimeout(postcardTimer); resetDepth();
    cleanups.forEach(fn => fn()); clearTimeout(idleTimer); clearTimeout(bootTimer); haltAnimation(); cancelAnimationFrame(monitorFrame);
    void giftLink?.stop();
    narrator?.destroy(); stopPersonal(); sound?.destroy(); save?.close();
    if (document.fullscreenElement === room) document.exitFullscreen?.().catch(() => {});
    dismiss();
    gift = null;
  };
}

function paintEndingMonitor(ctx,w,h,ending,number,t){
  if(ending.signal)return paintSignal(ctx,w,h,ending.signal,t);
  return originalMonitor(ctx,w,h,ending,number,t);
}
