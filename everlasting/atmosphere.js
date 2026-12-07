import { FilmScore } from './score.js?v=locations';

const roomTones = new Set(['bridge','courtyard','valley','grotto','observatory']);

export class Soundstage {
  constructor(settings) {
    this.settings = settings;
    this.request = 0;
    this.paused = false;
    this.score = new FilmScore();
    this.room = new FilmScore({folder:'world-assets/ambience',catalog:roomTones,fallback:{}});
  }
  enable() {
    this.score.enabled = true;
    this.room.enabled = true;
    this.apply();
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      this.context ??= new Context();
      this.context.resume().catch(() => {});
    } catch {}
  }
  mood(theme, silent = false, cue, ambience) {
    this.theme = theme;
    this.musicCue = cue;
    this.ambience = ambience;
    this.silent = silent;
    this.apply();
  }
  apply(duck = this.speaking) {
    this.score.mix(this.theme, this.paused || this.silent ? 0 : this.settings.music * (duck ? 0.20 : 0.7), this.musicCue);
    this.room.mix(this.theme,this.paused||this.silent?0:this.settings.effects*(duck ? .15 : .38),this.ambience);
    if (this.audio) this.audio.volume = this.settings.voice;
  }
  cue(type = 'soft') {
    if (!this.context || this.paused || !this.settings.effects || this.context.state !== 'running') return;
    const { context } = this;
    const at = context.currentTime;
    if (['resolve','starlight','swell'].includes(type)) {
      const frequencies={resolve:[261.63,329.63,392,523.25],starlight:[392,523.25,659.25,783.99],swell:[65.41,98,130.81,196,261.63]};
      frequencies[type].forEach((frequency,index) => {
        const tone = context.createOscillator();
        const envelope = context.createGain();
        const rise = type === 'swell' ? 0.9 : 0.10;
        const tail = type === 'swell' ? 3.4 : 1.2;
        const note = at + index * (type === 'swell' ? 0.22 : 0.13);
        tone.frequency.value = frequency;
        envelope.gain.setValueAtTime(0.001,note);
        envelope.gain.linearRampToValueAtTime(0.05 * this.settings.effects,note + rise);
        envelope.gain.exponentialRampToValueAtTime(0.001,note + tail);
        tone.connect(envelope).connect(context.destination);
        tone.start(note);
        tone.stop(note + tail + .02);
      });
      return;
    }
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type === 'impact' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(type === 'impact' ? 138 : 395, at);
    osc.frequency.exponentialRampToValueAtTime(type === 'impact' ? 65 : 570, at + 0.28);
    gain.gain.setValueAtTime(0.001, at);
    gain.gain.linearRampToValueAtTime(0.09 * this.settings.effects, at + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.32);
    osc.connect(gain).connect(context.destination);
    osc.start(at);
    osc.stop(at + 0.33);
  }
  chime(frequency) {
    const context=this.context;
    if (this.paused || !this.settings.effects || context?.state!=='running') return;
    const tone=context.createOscillator();
    const envelope=context.createGain();
    const at=context.currentTime;
    tone.type='sine';
    tone.frequency.value=frequency;
    envelope.gain.setValueAtTime(.001,at);
    envelope.gain.linearRampToValueAtTime(.13*this.settings.effects,at+.025);
    envelope.gain.exponentialRampToValueAtTime(.001,at+.72);
    tone.connect(envelope).connect(context.destination);
    tone.start(at);
    tone.stop(at+.74);
  }
  stopVoice() {
    this.request++;
    this.speaking = false;
    if (this.audio) {
      this.audio.pause();
      this.audio.removeAttribute('src');
      this.audio.load();
      this.audio = null;
    }
    if (this.utterance) {
      window.speechSynthesis?.cancel();
      this.utterance = null;
    }
    this.apply();
  }
  async speak(scene, getAsset, unavailable) {
    this.stopVoice();
    if (this.paused) return;
    const revision = this.request;
    if (scene.audio) {
      try {
        const url = await getAsset(scene.audio);
        if (revision !== this.request || this.paused) return;
        const audio = new Audio(url);
        this.audio = audio;
        audio.volume = this.settings.voice;
        audio.addEventListener('playing', () => { if (revision === this.request) this.setSpeaking(true); });
        for (const type of ['ended', 'error', 'pause']) {
          audio.addEventListener(type, () => { if (revision === this.request) this.setSpeaking(false); });
        }
        await audio.play();
        return;
      } catch {
        if (revision === this.request && !this.settings.narration) unavailable?.();
      }
    }
    if (revision !== this.request || this.paused || !this.settings.narration || !window.SpeechSynthesisUtterance) return;
    const voice = window.speechSynthesis?.getVoices().find(item => item.localService && item.lang.startsWith('en'));
    const caption = [scene.caption, ...(scene.beats ?? [])].filter(Boolean).join(' ');
    if (!voice || !caption) return;
    const phrase = new SpeechSynthesisUtterance(caption);
    this.utterance = phrase;
    phrase.voice = voice;
    phrase.volume = this.settings.voice;
    phrase.onstart = () => this.setSpeaking(true);
    phrase.onend = phrase.onerror = () => this.setSpeaking(false);
    window.speechSynthesis.speak(phrase);
  }
  setSpeaking(speaking) {
    this.speaking = speaking;
    this.apply();
  }
  pause(value) {
    this.paused = value;
    if (value) {
      this.audio?.pause();
      if (this.utterance) window.speechSynthesis?.pause();
    } else {
      this.audio?.play().catch(() => {});
      if (this.utterance) window.speechSynthesis?.resume();
    }
    this.apply();
  }
  destroy() {
    this.stopVoice();
    this.context?.close().catch(() => {});
    this.score.destroy();
    this.room.destroy();
  }
}

export class Atmosphere {
  constructor(canvas, theme, quality, reduced, art) {
    this.canvas = canvas;
    this.surface = canvas.getContext('2d');
    if (!this.surface) return;
    this.theme = theme;
    this.quality = quality;
    this.reduced = reduced;
    this.art = art;
    this.render = this.render.bind(this);
    this.dots = Array.from({ length: { Low: 22, Medium: 44, High: 88, Cinematic: 140 }[quality] ?? 44 }, () => ({
      x: Math.random(), y: Math.random(), size: 0.5 + Math.random() * 2, speed: 0.2 + Math.random() * 0.8
    }));
    this.resize = this.resize.bind(this);
    this.resize();
    window.addEventListener('resize', this.resize);
    this.start = performance.now();
    this.render(this.start);
  }
  resize() {
    const ratio = this.quality === 'Cinematic' ? Math.min(devicePixelRatio, 1.6) : this.quality === 'High' ? 1 : 0.72;
    this.canvas.width = Math.max(1, Math.round(this.canvas.clientWidth * ratio));
    this.canvas.height = Math.max(1, Math.round(this.canvas.clientHeight * ratio));
    if (this.start && (this.reduced || this.paused)) this.render(performance.now());
  }
  render(now) {
    this.frame = 0;
    const { surface: ctx, canvas: { width, height }, theme } = this;
    const t = this.reduced ? 0 : (now - this.start) / 1000;
    ctx.clearRect(0, 0, width, height);
    const colors = {
      signal: [177, 160, 255], facility: [104, 203, 251], alarm: [255, 87, 97],
      amber: [251, 187, 98], cyan: [105, 216, 224], indigo: [194, 142, 250],
      collapse: [206, 135, 255], void: [215, 133, 255], frost: [167, 212, 255], aurora: [168, 255, 210]
    };
    const color = (colors[theme] ?? colors.signal).join(',');
    const centerX = width * (0.65 + 0.045 * Math.sin(t * 0.19));
    const centerY = height * 0.41;
    const radius = Math.max(1, height * (0.26 + 0.018 * Math.sin(t * 0.7)));
    const glow = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius * 2.35);
    glow.addColorStop(0, 'rgba(' + color + ',0.23)');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
    this.dots.forEach((dot, index) => {
      const fall = theme === 'collapse' ? -13 : 5;
      const x = ((dot.x + t * 0.002 * dot.speed) % 1) * width;
      const y = ((dot.y + t * fall / height * dot.speed) % 1 + 1) % 1 * height;
      ctx.fillStyle = 'rgba(' + color + ',' + (0.22 + 0.25 * dot.speed) + ')';
      if (theme === 'collapse' && index % 3 === 0) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(dot.speed + t * 0.05);
        ctx.fillRect(0, 0, dot.size * 5, dot.size);
        ctx.restore();
      } else ctx.fillRect(x, y, dot.size, dot.size);
    });
    if (['void','collapse','indigo'].includes(theme)) {
      for (let ring = 0; ring < 5; ring++) {
        ctx.beginPath();
        ctx.ellipse(centerX, centerY, radius + ring * 19, radius * 0.65 + ring * 10,
          ring * 0.24 + t * 0.09, 0.3 + ring, 3.9 + ring);
        ctx.strokeStyle = 'rgba(' + color + ',0.27)';
        ctx.stroke();
      }
    }
    if (theme === 'aurora') {
      [0, 1, 2].forEach(i => {
        ctx.beginPath();
        for (let x = 0; x <= width; x += 8) {
          ctx.lineTo(x, height * (0.22 + i * 0.03) + Math.sin(x / width * 7 + i * 0.7 + t * 0.28) * height * 0.07);
        }
        ctx.lineWidth = 12 - i * 3;
        ctx.strokeStyle = i % 2 ? '#ad70f854' : '#54d89f55';
        ctx.stroke();
      });
    }
    if (!this.reduced && !this.paused && !document.hidden) this.frame = requestAnimationFrame(this.render);
  }
  pause(value) {
    if (!this.surface) return;
    this.paused = value;
    cancelAnimationFrame(this.frame);
    if (!value) this.render(performance.now());
  }
  destroy() {
    cancelAnimationFrame(this.frame);
    window.removeEventListener('resize', this.resize);
  }
}
