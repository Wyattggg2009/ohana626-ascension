import { FilmScore } from '../score.js';
import { voiceFiles } from '../voice-ready.js';
import { roomVoiceFiles } from './voice-ready.js?v=room-1';

export { opening, lineFor } from './dialogue.js';

const recordedVoices = { ...voiceFiles, ...roomVoiceFiles };
const maxCachedLines = 6;

export class RoomNarrator {
  constructor(onCaption, onStatus, getSettings, resolveRecording = null) {
    this.resolveRecording = resolveRecording;
    this.onCaption = onCaption;
    this.onStatus = onStatus;
    this.getSettings = getSettings;
    this.queue = [];
    this.token = 0;
    this.last = new Map();
    this.generated = new Map();
    this.current = null;
    this.retryAt = 0;
    this.audio = document.createElement('audio');
    this.audio.preload = 'none';
  }

  releasePlayback() {
    if (this.systemSpeech) {
      this.systemSpeech.onend = this.systemSpeech.onerror = null;
      window.speechSynthesis?.cancel();
      this.systemSpeech = null;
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
  }

  enqueue(lines, { priority = 0, key = '', replace = false, privateScope = '' } = {}) {
    const content = (Array.isArray(lines) ? lines : [lines]).filter(line => typeof line === 'string' && line.trim());
    if (!content.length) return;
    const now = performance.now();
    if (key && (this.last.get(key) ?? -Infinity) + 900 > now) return;
    if (key) this.last.set(key, now);
    if (replace || (this.current && priority > this.current.priority)) this.stop();
    this.queue.push(...content.map(text => ({ text, priority, privateScope })));
    if (this.queue.length > 20) this.queue.splice(20);
    if (!this.current) this.next();
  }

  next() {
    this.releasePlayback();
    const item = this.queue.shift();
    this.current = item ?? null;
    if (!item) return;

    const ticket = ++this.token;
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
      clearTimeout(this.timer);
      this.onStatus(message);
      this.timer = setTimeout(end, captionTime);
    };
    if (!settings.voice || !settings.master || !settings.narration) return read();

    // Never substitute another speaker for George.
    const fallback = () => read('George’s recording is not available yet. Captions remain available.');
    
    const play = (source, generated = false, onFailure = fallback) => {
      if (ticket !== this.token) return;
      clearTimeout(this.timer);
      if (generated) this.generatedUrl = source;
      let failed = false;
      const fail = error => {
        if (ticket !== this.token || failed) return;
        failed = true;
        this.releasePlayback();
        if (error?.name === 'NotAllowedError') read('Tap the speaker to hear George.');
        else onFailure();
      };
      this.audio.onended = end;
      this.audio.onerror = fail;
      this.audio.onplaying = () => {
        if (ticket !== this.token) return;
        this.onStatus('');
        clearTimeout(this.timer);
        const playbackTime = Number.isFinite(this.audio.duration) ? this.audio.duration * 1000 : captionTime;
        this.timer = setTimeout(end, Math.max(15000, playbackTime + 5000));
      };
      this.audio.volume = settings.master * settings.narration;
      this.audio.src = source;
      this.timer = setTimeout(fail, 7500);
      try { this.audio.play().catch(fail); } catch (error) { fail(error); }
    };

    const legacy = () => {
    if (ticket !== this.token) return;
    if (Object.hasOwn(recordedVoices, item.text)) {
      return play(new URL('../world-assets/narration/' + recordedVoices[item.text], import.meta.url).href);
    }
    const cached = this.generated.get(item.text);
    if (cached) return play(URL.createObjectURL(cached), true);

    const synthesize = () => {
    if (ticket !== this.token) return;
    clearTimeout(this.timer);
    const synthesisUnavailable = fallback;
    if (performance.now() < this.retryAt || typeof Worker !== 'function') return synthesisUnavailable();

    let worker;
    try {
      worker = this.worker ??= new Worker(new URL('../george-worker.js?v=room-2', import.meta.url), { type: 'module' });
      const workerFailed = () => {
        if (this.worker !== worker) return;
        worker.terminate();
        this.worker = null;
        this.modelLoaded = false;
        this.retryAt = performance.now() + 30000;
        if (ticket === this.token) synthesisUnavailable();
      };
      worker.onerror = workerFailed;
      worker.onmessage = ({ data }) => {
        if (ticket !== this.token || data?.id !== ticket) return;
        if (data.type === 'error') return workerFailed();
        if (data.type !== 'audio' || !(data.wav instanceof Blob) || data.wav.size <= 44) return workerFailed();
        this.modelLoaded = true;
        if (data.wav.size <= 2000000) {
          this.generated.set(item.text, data.wav);
          if (this.generated.size > maxCachedLines) this.generated.delete(this.generated.keys().next().value);
        }
        play(URL.createObjectURL(data.wav), true);
      };
      this.onStatus(this.modelLoaded ? 'George is preparing this line.' : 'Loading George’s voice for new dialogue.');
      this.timer = setTimeout(workerFailed, this.modelLoaded ? 45000 : 180000);
      worker.postMessage({ type: 'speak', id: ticket, text: item.text });
    } catch {
      worker?.terminate();
      this.worker = null;
      this.modelLoaded = false;
      this.retryAt = performance.now() + 30000;
      synthesisUnavailable();
    }
    };
    if (item.privateScope && item.privateScope !== 'field-note' && this.resolveRecording) {
      this.onStatus('Preparing George’s recording.');
      let settled = false;
      const finish = url => {
        if (settled || ticket !== this.token) return;
        settled = true; clearTimeout(this.timer);
        if (url) play(url, false, synthesize); else synthesize();
      };
      this.timer=setTimeout(()=>finish(null),6000);
      Promise.resolve().then(()=>this.resolveRecording(item.text,item.privateScope)).then(finish,()=>finish(null));
    } else synthesize();
    };
    // Field notes are dynamically selected; use the same local George voice even when the fixed studio library is active.
    if (item.privateScope === 'field-note') return legacy();
    const studio = this.resolveRecording?.studio;
    if (!studio) return legacy();
    let settled=false;
    const choose = result => {
      if(settled||ticket!==this.token)return;
      settled=true;clearTimeout(this.timer);
      // Library readiness does not guarantee that this line is still reachable.
      // Keep George audible via the original resolver; never substitute system TTS.
      if(result?.active && result.url)return play(result.url,false,legacy);
      legacy();
    };
    this.timer=setTimeout(()=>choose(null),6000);
    Promise.resolve().then(()=>studio(item.text,item.privateScope||'ending')).then(choose,()=>choose(null));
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
  cue(type) {
    if (!this.context || this.context.state !== 'running') return;
    const s = this.getSettings();
    const gain = s.master * s.effects * (s.lowEffects ? .036 : .075);
    if (gain < .001) return;
    const t = this.context.currentTime;
    const notes = type === 'ending' ? [220, 330, 440] : type === 'miss' ? [140, 94] : type === 'startup' ? [67, 106, 380] : type === 'red' ? [104, 70] : [205];
    notes.forEach((hz, i) => {
      const start = t + i * .065;
      const voice = this.context.createOscillator(), envelope = this.context.createGain();
      voice.type = type === 'red' ? 'triangle' : 'sine';
      voice.frequency.value = hz;
      envelope.gain.setValueAtTime(gain, start);
      envelope.gain.exponentialRampToValueAtTime(.001, start + .13);
      voice.connect(envelope).connect(this.context.destination);
      voice.start(start); voice.stop(start + .14);
      voice.onended = () => { envelope.disconnect(); voice.disconnect(); };
    });
  }
  destroy() { this.score.destroy(); this.context?.close().catch(() => {}); }
}
