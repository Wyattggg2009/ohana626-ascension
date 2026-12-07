import { countdownMarkup, mountCountdown } from './countdown.js';
import { mountDailyCountdown } from './daily-countdown.js?v=2';
import {PrivateNarrator} from './private-narrator.js?v=release-2';
import { html, icon, preferences, savePreferences, stationHeader } from './ui.js';

const stations = [
  { id: 'sound', symbol: '≋', title: 'Audio check', body: 'Play a short signal to set your volume.', button: 'Play test' },
  { id: 'narrator', symbol: '◉', title: 'British narrator check', body: 'Hear a real recorded AI voice sample, without revealing the story.', button: 'Test George' },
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
        ${countdownMarkup()}
        <div class="ev-actions">
          <a class="ev-button ev-primary" id="ev-entry" href="${signedIn && !director ? '#/everlasting/play' : accountLink}">${signedIn && !director ? 'Check event access' : accountLabel} <span aria-hidden="true">↗</span></a>
          <a class="ev-button ev-secondary" href="#/everlasting/practice/scenes">Explore the rehearsal <span aria-hidden="true">↗</span></a>
          <a class="ev-button ev-primary" href="${director ? '#/everlasting/anniversary-preview' : '#/everlasting/anniversary'}">December 14 secret transmission <span aria-hidden="true">↗</span></a>
          <a class="ev-button ev-secondary" href="#/everlasting/adventure">Play the original story <span aria-hidden="true">↗</span></a>
        </div>
      </div>
      <aside class="ev-transmission"><span class="ev-transmission-line"></span><div>
        <div class="ev-small ev-purple">INCOMING SIGNAL <span class="ev-signal-bars" aria-hidden="true">▂▃▅▇</span></div>
        <p>“Every clue brought you closer.”</p><small>FEDERATION CHANNEL 626</small>
      </div></aside>
    </section>
    <div class="ev-daily-wrap" data-daily-countdown></div>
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
  const stopDaily=mountDailyCountdown(host);
  const status = host.querySelector('#ev-network');
  const entry = host.querySelector('#ev-entry');
  const stopCountdown = mountCountdown(host.querySelector('[data-premiere-countdown]'),getStatus,onAir=>{
    status.textContent = onAir === null ? 'Premiere signal unavailable'
      : onAir ? 'Authorization available' : 'Awaiting premiere authorization';
    status.parentElement.classList.toggle('ev-online',onAir === true);
    if (signedIn && !director) {
      entry.firstChild.textContent = (onAir ? 'Enter final transmission' : 'Check event access') + ' ';
    }
  });
  let live = true;
  const narrator=new PrivateNarrator({win:window,onStatus:state=>{const target=host.querySelector('#ev-result-narrator');if(target&&live)target.textContent=state.detail;}});
  let checkingInput = false;
  let audio;
  const settings = preferences();
  function report(name, text) {
    if (live) host.querySelector('#ev-result-' + name).textContent = text;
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
    if (type === 'narrator') narrator.recordedTest();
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
  host.addEventListener('click', action);
  host.addEventListener('pointerdown', completeInput);
  window.addEventListener('keydown', completeInput);
  return () => {
    live = false;
    stopCountdown();stopDaily();narrator.destroy();
    host.removeEventListener('click', action);
    host.removeEventListener('pointerdown', completeInput);
    window.removeEventListener('keydown', completeInput);
    audio?.close().catch(() => {});
  };
}
