import { easternTime, html, icon, launchDefault, preferences, savePreferences, stationHeader } from './ui.js';

const stations = [
  { id: 'sound', symbol: '≋', title: 'Audio check', body: 'Play a short signal to set your volume.', button: 'Play test' },
  { id: 'controls', symbol: '⌘', title: 'Controls check', body: 'Test keyboard, mouse, or touch input.', button: 'Test input' },
  { id: 'graphics', symbol: '◈', title: 'Device check', body: 'Check graphics, motion, and browser support.', button: 'Check device' }
];

export function mountTeaser(host, { getStatus, signedIn, director }) {
  const accountLink = signedIn ? director ? '#/admin' : '#/dashboard' : '#/login';
  const accountLabel = signedIn ? director ? 'Director deck' : 'Storybook' : 'Secure sign in';
  host.innerHTML = `<main class="ev ev-teaser">
    ${stationHeader(accountLink, accountLabel)}
    <section class="ev-hero" aria-labelledby="ev-title">
      <div class="ev-hero-image"></div><div class="ev-grid-overlay" aria-hidden="true"></div>
      <div class="ev-hero-content">
        <div class="ev-eyebrow"><span class="ev-light"></span> CLASSIFIED TRANSMISSION <span class="ev-eyebrow-rule"></span> DAY 20 / 20</div>
        <p class="ev-pretitle">OHANA <span aria-hidden="true">/</span> A LIVE CINEMATIC EVENT</p>
        <h1 id="ev-title">THE FINAL<br><em>TRANSMISSION.</em></h1>
        <p class="ev-lede">Twenty days. One investigation. One final truth.<br>Everything changes December 14.</p>
        <section class="ev-countdown" aria-label="Premiere countdown">
          <div class="ev-count-heading"><span class="ev-light"></span><span data-count-state>Premiere countdown</span><span class="ev-count-line"></span></div>
          <div class="ev-digits" role="timer">${['Days', 'Hours', 'Minutes', 'Seconds'].map((label,index) => `<div><strong data-remaining="${index}">––</strong><small>${label}</small></div>`).join('')}</div>
          <div class="ev-count-sweep" aria-hidden="true"></div>
          <p class="ev-launch-time"><time id="ev-launch-time"></time><span data-count-source></span></p>
        </section>
        <div class="ev-actions">
          <a class="ev-button ev-primary" id="ev-entry" href="${signedIn && !director ? '#/everlasting/play' : accountLink}">${signedIn && !director ? 'Check event access' : accountLabel} <span aria-hidden="true">↗</span></a>
          <a class="ev-button ev-secondary" href="#/everlasting/practice/scenes">Explore the rehearsal <span aria-hidden="true">↗</span></a>
        </div>
      </div>
      <aside class="ev-transmission"><span class="ev-transmission-line"></span><div>
        <div class="ev-small ev-purple">INCOMING SIGNAL <span class="ev-signal-bars" aria-hidden="true">▂▃▅▇</span></div>
        <p>“Every clue brought you closer.”</p><small>FEDERATION CHANNEL 626</small>
      </div></aside>
    </section>
    <section class="ev-readiness" id="ev-readiness" aria-labelledby="ev-ready-title">
      <div class="ev-readiness-head"><div><div class="ev-small ev-purple">PRE-FLIGHT</div><h2 id="ev-ready-title" tabindex="-1">Event readiness</h2></div>
        <div class="ev-network"><span class="ev-light"></span><span id="ev-network">Checking event signal</span></div></div>
      <div class="ev-stations">${stations.map(station => `<article class="ev-station">
        ${icon(station.symbol)}<div><h3>${station.title}</h3><p>${station.body}</p>
        <button type="button" class="ev-text-button" data-ev="${station.id}">${station.button} <span aria-hidden="true">↗</span></button>
        <p class="ev-check-result" id="ev-result-${station.id}" role="status"></p></div></article>`).join('')}</div>
      <div class="ev-actions">
        <a class="ev-button ev-secondary" href="#/everlasting/practice">Play the 3D device rehearsal ↗</a>
        <a class="ev-button ev-secondary" href="#/everlasting/practice/expedition">Play the bonus expedition ↗</a>
        <a class="ev-button ev-secondary" href="#/everlasting/practice/scenes">Choose a rehearsal scene ↗</a>
      </div>
    </section>
    <footer class="ev-footer"><span>OHANA-626 <b> / </b> THE FINAL TRANSMISSION</span><span>DECEMBER 14, 2026</span></footer>
  </main>`;
  const status = host.querySelector('#ev-network');
  const countdown = [...host.querySelectorAll('[data-remaining]')];
  const launchTime = host.querySelector('#ev-launch-time');
  const panel = host.querySelector('.ev-countdown');
  const countState = panel.querySelector('[data-count-state]');
  const countSource = panel.querySelector('[data-count-source]');
  let target = Date.parse(launchDefault);
  let offset = Date.now() - performance.now();
  let onAir = false;
  let live = true;
  let checkingInput = false;
  let audio;
  let syncing = false;
  const settings = preferences();
  const setLaunch = () => {
    launchTime.dateTime = new Date(target).toISOString();
    launchTime.textContent = easternTime(target);
  };
  const tick = () => {
    const remaining = Math.max(0,target - performance.now() - offset);
    const seconds = Math.ceil(remaining/1000);
    const units = [Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60];
    countdown.forEach((cell,index)=>{
      const digits = String(units[index]).padStart(2,'0');
      if (cell.textContent !== digits) cell.textContent = digits;
    });
    const phase = onAir ? 'live' : seconds ? 'counting' : 'standby';
    if (panel.dataset.phase !== phase) {
      panel.dataset.phase = phase;
      countState.textContent = onAir ? 'Transmission live' : seconds ? 'Premiere countdown' : 'Awaiting premiere authorization';
    }
    panel.style.setProperty('--count-progress',remaining ? (1-remaining%60000/60000) : 1);
  };
  async function sync() {
    if (syncing) return;
    syncing = true;
    try {
      const requestedAt = performance.now();
      const state = await getStatus();
      if (!live) return;
      const server = Date.parse(state.server_time);
      const scheduled = Date.parse(state.premiere_at);
      if (!Number.isFinite(server) || !Number.isFinite(scheduled)) throw Error('Invalid premiere signal');
      offset = server - (requestedAt + performance.now())/2;
      target = scheduled;
      onAir = state.on_air === true;
      setLaunch();
      countSource.textContent = 'Server time synced';
      status.textContent = onAir ? 'Authorization available' : 'Awaiting premiere authorization';
      status.parentElement.classList.toggle('ev-online',onAir);
      const entry = host.querySelector('#ev-entry');
      if (signedIn && !director) entry.innerHTML = (onAir ? 'Enter final transmission' : 'Check event access') + ' <span aria-hidden="true">↗</span>';
      tick();
    } catch {
      if (live) {
        countSource.textContent = 'Premiere signal unavailable';
        status.textContent = 'Premiere signal unavailable';
      }
    } finally {
      syncing = false;
    }
  }
  function report(name, text) {
    host.querySelector('#ev-result-' + name).textContent = text;
  }
  function completeInput(event) {
    if (!checkingInput || (event.type === 'keydown' && !['Enter', ' ', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'w', 'a', 's', 'd'].includes(event.key))) return;
    checkingInput = false;
    report('controls', event.type === 'keydown' ? 'Keyboard input received.' : 'Pointer input received.');
  }
  async function action(event) {
    const type = event.target.closest('[data-ev]')?.dataset.ev;
    if (type === 'readiness') {
      host.querySelector('#ev-ready-title').focus();
      host.querySelector('#ev-readiness').scrollIntoView({ behavior: settings.reduced ? 'instant' : 'smooth' });
    }
    if (type === 'controls') {
      checkingInput = true;
      report('controls', 'Tap the page or press an arrow key.');
    }
    if (type === 'graphics') {
      const surface = document.createElement('canvas');
      const canvas = Boolean(surface.getContext('2d'));
      const graphics = document.createElement('canvas').getContext('webgl2');
      const touch = navigator.maxTouchPoints > 0;
      report('graphics', [canvas ? 'Canvas ready' : 'Basic display ready', graphics ? '3D available' : 'Illustrated playback available', touch ? 'Touch supported' : 'Keyboard and pointer', settings.quality + ' graphics selected', settings.reduced ? 'Reduced motion on' : '', document.fullscreenEnabled ? 'Fullscreen supported' : 'Windowed playback'].filter(Boolean).join(' · '));
      graphics?.getExtension('WEBGL_lose_context')?.loseContext();
      savePreferences(settings);
    }
    if (type === 'sound') {
      try {
        const Context = window.AudioContext || window.webkitAudioContext;
        audio ??= new Context();
        await audio.resume();
        const start = audio.currentTime;
        [220, 329.63, 440].forEach((frequency, index) => {
          const tone = audio.createOscillator();
          const envelope = audio.createGain();
          const at = start + index * 0.17;
          tone.frequency.value = frequency;
          envelope.gain.setValueAtTime(0.001, at);
          envelope.gain.linearRampToValueAtTime(0.045, at + 0.05);
          envelope.gain.exponentialRampToValueAtTime(0.001, at + 0.34);
          tone.connect(envelope).connect(audio.destination);
          tone.start(at);
          tone.stop(at + 0.35);
        });
        report('sound', 'Test signal played.');
      } catch {
        report('sound', 'Audio is unavailable. Captions are available in the event.');
      }
    }
  }
  setLaunch();
  tick();
  sync();
  const clock = setInterval(tick, 250);
  const timer = setInterval(sync, 30000);
  host.addEventListener('click', action);
  host.addEventListener('pointerdown', completeInput);
  window.addEventListener('keydown', completeInput);
  return () => {
    live = false;
    clearInterval(clock);
    clearInterval(timer);
    host.removeEventListener('click', action);
    host.removeEventListener('pointerdown', completeInput);
    window.removeEventListener('keydown', completeInput);
    audio?.close().catch(() => {});
  };
}
