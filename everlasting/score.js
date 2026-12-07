const cues = {
  signal:'01', facility:'01', alarm:'02', amber:'04', cyan:'03', indigo:'04',
  collapse:'03', void:'02', frost:'03', aurora:'04'
};

const approved = new Set(['01','02','03','04','comic','piano','portal','dawn','room']);

export class FilmScore {
  constructor({folder='score',catalog=approved,fallback=cues}={}) {
    this.tracks = new Map();
    this.enabled = false;
    this.folder = folder;
    this.catalog = catalog;
    this.fallback = fallback;
  }
  mix(theme, gain, override) {
    if (!this.enabled) return;
    const cue = this.catalog.has(override) ? override : this.fallback[theme];
    if (gain > 0 && cue && !this.tracks.has(cue)) {
      const audio = new Audio(new URL('./' + this.folder + '/' + cue + '.mp3', import.meta.url).href);
      audio.preload = 'none';
      audio.loop = true;
      audio.volume = 0;
      this.tracks.set(cue, { audio, target:0 });
    }
    for (const [id,track] of this.tracks) {
      const target = id === cue ? gain : 0;
      if (track.target === target) continue;
      track.target = target;
      if (target > 0) track.audio.play().catch(() => {});
    }
    if (!this.frame) {
      this.last = performance.now();
      this.frame = requestAnimationFrame(time => this.fade(time));
    }
  }
  fade(time) {
    const blend = 1 - Math.exp(-Math.min(100,time - this.last) / 280);
    this.last = time;
    let moving = false;
    for (const { audio,target } of this.tracks.values()) {
      const distance = target - audio.volume;
      if (Math.abs(distance) > 0.002) {
        moving = true;
        audio.volume = Math.max(0,Math.min(1,audio.volume + distance * blend));
      } else {
        audio.volume = target;
        if (!target) audio.pause();
      }
    }
    this.frame = moving ? requestAnimationFrame(next => this.fade(next)) : null;
  }
  destroy() {
    cancelAnimationFrame(this.frame);
    for (const { audio } of this.tracks.values()) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    this.tracks.clear();
  }
}
