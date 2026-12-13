import { FilmScore } from '../score.js';
import { voiceFiles } from '../voice-ready.js';
import { roomVoiceFiles } from './voice-ready.js?v=room-1';

export { opening, lineFor } from './dialogue.js';

const recordedVoices = { ...voiceFiles, ...roomVoiceFiles };
const maxCachedLines = 6;
const maxWarmClips = 24;
const radioKeys = /^(hold|quiet|bits|chain|glass|violet|song|map|line)$/;

function bundledSource(item) {
  if (item.radio && radioKeys.test(item.radio)) return new URL('./night-radio/' + item.radio + '.mp3', import.meta.url).href;
  const file = Object.hasOwn(recordedVoices, item.text) && recordedVoices[item.text];
  return file ? new URL('../world-assets/narration/' + file, import.meta.url).href : null;
}

function warmKey(item) {
  return item.radio && radioKeys.test(item.radio) ? 'radio:' + item.radio :
    (item.privateScope || 'ending') + ':' + (item.preferBundled ? 'legacy:' : 'studio:') + item.text;
}

export class RoomNarrator {
  constructor(onCaption, onStatus, getSettings, resolveRecording = null, onSpeaking = () => {}) {
    this.resolveRecording = resolveRecording;
    this.onCaption = onCaption;
    this.onStatus = onStatus;
    this.getSettings = getSettings;
    this.onSpeaking = onSpeaking;
    this.queue = [];
    this.token = 0;
    this.last = new Map();
    this.generated = new Map();
    this.current = null;
    this.retryAt = 0;
    this.audio = document.createElement('audio');
    this.audio.preload = 'auto';
    this.warmed = new Map();
    this.warming = new Set();
    this.warmQueue = [];
    this.warmControllers = new Set();
    this.closed = false;
  }

  // Small session-only cache. Never persist signed URLs or private recordings.
  preload(lines, options = {}) {
    if (this.closed || !this.getSettings()?.voice || navigator.connection?.saveData) return;
    for (const text of (Array.isArray(lines) ? lines : [lines])) {
      if (typeof text !== 'string' || !text.trim()) continue;
      const item = { ...options, text };
      const key = warmKey(item);
      if (this.warmed.has(key) || this.warming.has(key) || this.warmQueue.some(x => warmKey(x) === key)) continue;
      this.warmQueue.push(item);
    }
    if (this.warmQueue.length > 40) this.warmQueue.splice(40);
    this.pumpWarm();
  }

  pumpWarm() {
    while (!this.closed && this.warming.size < 3 && this.warmQueue.length) {
      const item = this.warmQueue.shift(), key = warmKey(item);
      this.warming.add(key);
      void this.warmClip(item, key).finally(() => {
        this.warming.delete(key);
        this.pumpWarm();
      });
    }
  }

  async warmClip(item, key) {
    const controller = new AbortController();
    this.warmControllers.add(controller);
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      let source = bundledSource(item);
      if (!source && item.privateScope !== 'field-note') {
        if (!item.preferBundled && this.resolveRecording?.studio) {
          const result = await this.resolveRecording.studio(item.text, item.privateScope || 'ending');
          source = result?.active && result.url || null;
        }
        if (!source && this.resolveRecording && ['ending','final'].includes(item.privateScope)) {
          source = await this.resolveRecording(item.text, item.privateScope);
        }
      }
      if (!source || this.closed || controller.signal.aborted) return;
      const response = await fetch(source, { signal: controller.signal, cache: 'default' });
      if (!response.ok) return;
      const size = Number(response.headers.get('content-length'));
      if (size > 2000000) return;
      const blob = await response.blob();
      if (this.closed || blob.size < 1024 || blob.size > 2000000 || controller.signal.aborted) return;
      if (this.warmed.size >= maxWarmClips) this.warmed.delete(this.warmed.keys().next().value);
      this.warmed.set(key, blob);
    } catch {} finally {
      clearTimeout(timeout);
      this.warmControllers.delete(controller);
    }

  }

  releasePlayback() {
    if (this.localVoice) {
      this.localVoice.onstart = this.localVoice.onend = this.localVoice.onerror = null;
      this.localVoice = null;
      window.speechSynthesis.cancel();
    }
    this.resumePlayback = null;
    if (this.speaking) {
      this.speaking = false;
      this.onSpeaking(false);
    }
    this.audio.onended = this.audio.onerror = this.audio.onplaying = null;
    this.audio.pause();
    this.audio.removeAttribute('src');
    this.audio.load();
    if (this.generatedUrl) {
      URL.revokeObjectURL(this.generatedUrl);
      this.generatedUrl = null;
    }
  }

  stop(clearCaption = false) {
    this.token++;
    clearTimeout(this.timer);
    this.queue = [];
    this.current = null;
    this.worker?.postMessage({ type: 'cancel' });
    this.releasePlayback();
    this.onStatus('');
    if (clearCaption) this.onCaption('');
  }

  destroy() {
    this.stop(true);
    this.worker?.terminate();
    this.worker = null;
    this.generated.clear();
    this.closed = true;
    this.warmQueue = [];
    for (const controller of this.warmControllers) controller.abort();
    this.warmed.clear();
  }

  enqueue(lines, { priority = 0, key = '', replace = false, privateScope = '', preferBundled = false, resumeOnTap = false, radio = false } = {}) {
    const content = (Array.isArray(lines) ? lines : [lines]).filter(line => typeof line === 'string' && line.trim());
    if (!content.length) return;
    const now = performance.now();
    if (key && (this.last.get(key) ?? -Infinity) + 900 > now) return;
    if (key) this.last.set(key, now);
    if (replace || (this.current && priority > this.current.priority)) this.stop();
    this.queue.push(...content.map(text => ({ text, priority, privateScope, preferBundled, resumeOnTap, radio })));
    if (this.queue.length > 20) this.queue.splice(20);
    if (!this.current) this.next();
    for (const upcoming of this.queue.slice(0, 4)) this.preload(upcoming.text, upcoming);
  }

  resumeBlocked() {
    if (!this.resumePlayback) return false;
    this.resumePlayback();
    return true;
  }

  next() {
    this.releasePlayback();
    const item = this.queue.shift();
    const ticket = ++this.token;
    this.current = item ?? null;
    if (!item) return;

    const settings = this.getSettings();
    const captionTime = Math.min(8500, Math.max(1050, item.text.length * 37));
    this.onCaption(item.text);
    const end = () => {
      if (ticket !== this.token) return;
      clearTimeout(this.timer);
      this.next();
    };
    const read = (message = '') => {
      if (ticket !== this.token) return;
      this.onStatus(message);
      clearTimeout(this.timer);
      this.timer = setTimeout(end, captionTime);
    };
    if (!settings.voice || !settings.master || !settings.narration) return read();

    // Only the new radio scripts opt in to a local English voice if George fails.
    // Private recordings and letters keep their existing playback behaviour.
    const unavailable = () => {
      if (ticket !== this.token) return;
      const captions = () => read('George’s audio is unavailable. You can still read the captions.');
      if (!item.radio) return captions();
      try {
        const synth = window.speechSynthesis;
        const voices = synth?.getVoices().filter(v => v.localService && /^en(-|_|$)/i.test(v.lang));
        if (!voices?.length || synth.speaking || synth.pending) return captions();
        const line = new SpeechSynthesisUtterance(item.text);
        line.voice = voices.find(v => /George|Daniel/i.test(v.name)) || voices.find(v => /en[-_]GB/i.test(v.lang)) || voices[0];
        line.lang = line.voice.lang;
        line.volume = settings.master * settings.narration;
        line.rate = .98;
        line.onstart = () => {
          if (ticket !== this.token) return;
          this.speaking = true;
          this.onSpeaking(true);
          this.onStatus('Playing the radio log with the device voice.');
        };
        line.onend = end;
        line.onerror = () => { this.releasePlayback(); captions(); };
        clearTimeout(this.timer);
        this.localVoice = line;
        this.timer = setTimeout(end, Math.max(18000, item.text.length * 120));
        synth.speak(line);
      } catch { this.releasePlayback(); captions(); }
    };
    const play = (source, onFailure, generated = false) => {
      if (ticket !== this.token) return;
      clearTimeout(this.timer);
      if (generated) this.generatedUrl = source;
      let failed = false;
      const start = () => {
        if (ticket !== this.token) return;
        this.resumePlayback = null;
        clearTimeout(this.timer);
        this.timer = setTimeout(fail, 7500);
        try { Promise.resolve(this.audio.play()).catch(fail); } catch (error) { fail(error); }
      };
      const fail = error => {
        if (ticket !== this.token || failed) return;
        clearTimeout(this.timer);
        if (error?.name === 'NotAllowedError') {
          this.resumePlayback = start;
          const label = typeof item.resumeOnTap === 'string' ? item.resumeOnTap : 'the room';
          this.onStatus('Tap ' + label + ' to start playback.');
          this.timer = setTimeout(end, 60000);
          return;
        }
        failed = true;
        this.releasePlayback();
        if (error?.name === 'NotAllowedError') read('Tap the button to hear George.');
        else onFailure();
      };
      this.audio.onended = end;
      this.audio.onerror = fail;
      this.audio.onplaying = () => {
        if (ticket !== this.token) return;
        this.speaking = true;
        this.onSpeaking(true);
        this.onStatus('');
        clearTimeout(this.timer);
        const playbackTime = Number.isFinite(this.audio.duration) ? this.audio.duration * 1000 : captionTime;
        this.timer = setTimeout(end, Math.max(15000, playbackTime + 5000));
      };
      this.audio.volume = settings.master * settings.narration;
      this.audio.src = source;
      start();
    };

    const synthesize = () => {
      const cached = this.generated.get(item.text);
      if (cached) return play(URL.createObjectURL(cached), unavailable, true);
      this.synthesize(item.text, ticket, wav => play(URL.createObjectURL(wav), unavailable, true), unavailable, item.radio);
    };
    const request = (lookup, receive) => {
      let settled = false;
      const finish = result => {
        if (settled || ticket !== this.token) return;
        settled = true;
        clearTimeout(this.timer);
        receive(result);
      };
      this.onStatus('Preparing George’s recording.');
      this.timer = setTimeout(() => finish(null), 3500);
      Promise.resolve().then(lookup).then(finish, () => finish(null));
    };
    const legacy = () => {
      const file = Object.hasOwn(recordedVoices, item.text) && recordedVoices[item.text];
      if (file) return play(new URL('../world-assets/narration/' + file, import.meta.url).href, synthesize);
      if (this.resolveRecording && ['ending', 'final'].includes(item.privateScope)) {
        return request(() => this.resolveRecording(item.text, item.privateScope),
          url => url ? play(url, synthesize) : synthesize());
      }
      synthesize();
    };
    // Ready MP3s start synchronously, including inside the user's click.
    const direct = bundledSource(item);
    const warm = this.warmed.get(warmKey(item));
    const playDirect = () => direct ? play(direct, legacy) : legacy();
    if (warm) {
      this.warmed.delete(warmKey(item));
      this.warmed.set(warmKey(item), warm);
      return play(URL.createObjectURL(warm), playDirect, true);
    }
    // Avoid signing/voice synthesis for known bundled George recordings.
    if (direct) return playDirect();
    const studio = this.resolveRecording?.studio;
    if (item.preferBundled || item.privateScope === 'field-note' || !studio) return legacy();
    request(() => studio(item.text, item.privateScope || 'ending'),
      result => result?.active && result.url ? play(result.url, legacy) : legacy());
  }

  synthesize(text, ticket, play, fallback, radio) {
    if (ticket !== this.token) return;
    clearTimeout(this.timer);
    if (performance.now() < this.retryAt || typeof Worker !== 'function') return fallback();
    const workerFailed = () => {
      if (ticket !== this.token) return;
      this.worker?.terminate();
      this.worker = null;
      this.modelLoaded = false;
      this.retryAt = performance.now() + 30000;
      fallback();
    };
    try {
      const worker = this.worker ??= new Worker(new URL('../george-worker.js?v=room-2', import.meta.url), { type: 'module' });
      worker.onerror = workerFailed;
      worker.onmessage = ({ data }) => {
        if (ticket !== this.token || data?.id !== ticket) return;
        if (data.type !== 'audio' || !(data.wav instanceof Blob) || data.wav.size <= 44) return workerFailed();
        this.modelLoaded = true;
        if (data.wav.size <= 2000000) {
          this.generated.set(text, data.wav);
          if (this.generated.size > maxCachedLines) this.generated.delete(this.generated.keys().next().value);
        }
        play(data.wav);
      };
      this.onStatus(this.modelLoaded ? 'George is preparing this line.' : 'Loading George’s voice for new dialogue.');
      this.timer = setTimeout(workerFailed, radio && window.speechSynthesis?.getVoices().some(v => v.localService && /^en/i.test(v.lang)) ? 12000 : this.modelLoaded ? 45000 : 180000);
      worker.postMessage({ type: 'speak', id: ticket, text });
    } catch { workerFailed(); }
  }
}

export class RoomSound {
  constructor(getSettings) { this.getSettings = getSettings; this.score = new FilmScore(); }
  enable() {
    if (this.power) return;
    this.score.enabled = true;
    this.update();
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      this.context ??= new Audio();
      if (this.context.state !== 'running') this.context.resume().catch(() => {});
      this.hum = this.context.createOscillator();
      this.humGain = this.context.createGain();
      this.humGain.gain.value = 0;
      this.hum.type = 'sine';
      this.hum.frequency.value = 59.7;
      this.hum.connect(this.humGain).connect(this.context.destination);
      this.hum.start();
      this.power = true;
      this.update();
    } catch {}
  }
  update(muted = false, cue = muted ? null : 'room') {
    const s = this.getSettings();
    this.humGain?.gain.setTargetAtTime(muted ? 0 : s.master * s.music * .045, this.context.currentTime, .12);
    this.score.mix(null, cue ? s.master * s.music * .28 : 0, cue);
  }
  cue(type, value = 0) {
    if (!this.context || this.context.state !== 'running') return;
    const s = this.getSettings();
    const gain = s.master * s.effects * (s.lowEffects ? .036 : .075);
    if (gain < .001) return;
    const t = this.context.currentTime;
    const root = [196,220,246.94,261.63,293.66][value % 5] || 220;
    const sounds = {
      note: [[value, value * 2], .005, .52, 'sine'],
      red: [[116, 58], .022, .21, 'triangle'],
      switch: [[430, 187], .025, .05, 'triangle'],
      slide: [[154, 172, 184, 205, 92], .034, .088, 'triangle'],
      ratchet: [[422, 340, 418, 340, 183], .031, .042, 'triangle'],
      unlock: [[192, 390, 575], .057, .13, 'triangle'],
      crack: [[647, 1351, 1644, 1193, 962, 846], .016, .105, 'triangle'],
      pick: [[286, 410], .035, .079, 'triangle'],
      printer: [[152, 157, 152, 157, 152, 157, 152, 83], .054, .044, 'triangle'],
      ending: [[root, root * 1.5, root * 2, root * 2.5], .11, .5, 'sine'],
      startup: [[67, 106, 380], .065, .13, 'sine'],
      miss: [[140, 94], .065, .13, 'sine']
    };
    const [notes, gap, length, wave] = Object.hasOwn(sounds,type) ? sounds[type] : [[235], 0, .06, 'triangle'];
    notes.forEach((hz, i) => {
      const start = t + i * gap;
      const voice = this.context.createOscillator(), envelope = this.context.createGain();
      voice.type = wave;
      voice.frequency.value = hz;
      if (type === 'red') voice.frequency.exponentialRampToValueAtTime(35, start + length);
      const strength = type === 'note' && i ? gain * .27 : gain;
      envelope.gain.setValueAtTime(.0001, start);
      envelope.gain.linearRampToValueAtTime(strength, start + .003);
      envelope.gain.exponentialRampToValueAtTime(.0001, start + length);
      voice.connect(envelope).connect(this.context.destination);
      voice.start(start); voice.stop(start + length + .01);
      voice.onended = () => { envelope.disconnect(); voice.disconnect(); };
    });
  }
  destroy() { this.score.destroy(); this.context?.close().catch(() => {}); }
}
