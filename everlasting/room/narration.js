import { FilmScore } from '../score.js';
import { chooseBritishVoice } from '../private-narrator.js';
import { voiceFiles } from '../voice-ready.js';

export const opening = [
  "Ah. Bella. Excellent. You've arrived.",
  'Welcome to the Department of Unnecessarily Complicated Romance.',
  'Wyatt has entrusted me with an extraordinarily important responsibility.',
  'Making sure you do absolutely nothing.',
  'Before you is a machine that took an unreasonable amount of time to construct.',
  'It contains highly sophisticated technology.',
  'Advanced computational systems.',
  'Several questionable engineering decisions.',
  'And one button.',
  'Please, Bella. Do not touch the button.',
];

const reactions = {
  interrupt: ['We were halfway through the safety briefing. I had a small diagram and everything.', 'I shall mark the remainder of the induction as aspirational.'],
  red: ['Bella. No.', 'Yes, Bella. That is indeed how buttons work.', 'Remarkable. Shall I ring the Royal Society?'],
  'red-repeat': ['This is not a rhythm game.', 'The manufacturer recommended one press per fiscal year.', 'It has a spring, Bella. That is why it comes back.'],
  'red-rapid': ['The button has filed a formal complaint.', 'Wyatt, I would like to formally resign.', 'If the button wanted a drum solo, it would have booked one.'],
  drawer: ['That drawer was meant for maintenance personnel. I suppose the screwdriver has switched sides.', 'The drawer has opened. So has an internal inquiry.'],
  screw: ['You have voided a warranty I was rather fond of.', 'Incredible. There is now a door where there was previously plausible deniability.'],
  locked: ['That is secured for several excellent reasons. Wyatt has chosen to share none of them.', 'I said do nothing. I did appreciate your attempt to negotiate with the screw.'],
  settings: ["Ah, the control panel's control panel. Completely necessary.", 'You may adjust my volume. My opinion will be just as loud internally.'],
  mute: ['Very well. I shall take my indignation to the captions.', 'The department has agreed to a brief period of peace.'],
  miss: ['The relay declined your application. Its feedback was one small click.', 'The machine did consider that. Only briefly, about as long as I did.', 'The answer was certainly a sequence of choices.'],
  vent: ['That grille is for ventilation. It has never requested a conversation.', 'Something is rattling in there. Let us both pretend it was installed that way.'],
  photo: ['Wyatt put that there himself. The rest of this room can wait a second.', 'That photograph was the first thing in the room that felt like it belonged.'],
  clock: ['The clock is right twice a day. This department aspires to similar figures.', 'It still keeps better time than the committee.'],
  note: ['The previous technician left notes. I was hoping for an apology.', 'Some engineers document their work. Wyatt leaves clues and walks briskly away.'],
  plate: ['In Britain we engrave serial numbers so that machines can be quietly very important.', 'The scratches are technically also a form of documentation.'],
  speaker: ['Hello, yes. I do live in here. The rent is dreadful.', 'Kindly drop any complaints into the speaker. I can ignore them from here.'],
  monitor: ['We call it a cathode ray tube. The cat would like us to stop.', 'The corner is held on by two screws and the power of suggestion.'],
  light: ['The emergency light indicates an emergency. Sometimes that emergency is the light itself.'],
  'power-off': ['Splendid. We are now operating an expensive drawer.', 'The machine has achieved silence. A surprisingly competent design decision.'],
  'power-on': ['The machine is back. Apparently it has a right of reply.'],
  unpowered: ['You may wish to reconnect the power before submitting a complaint to the relay.'],
  archive: ['The archive records everything. It has been kindly asked to omit my language.', 'A large number of drawers was cheaper than an apology.'],
  reset: ['Back to the desk. The archive remembers, even if the desk is trying to move on.'],
  replay: ['A rerun. It costs precisely as much as the original production.', 'Let the minutes show we did this one on purpose the second time.'],
  resume: ["Oh. You're back. I've prepared emotionally this time.", 'I kept your place. Management would have covered it in a dust sheet.'],
  leave: ['The exit is fully operational. As an engineer I can offer you no higher compliment.'],
  listen: ['I can hear you testing the speaker. Please do send a postcard from inside my head.'],
  rare: ['How on Earth did you find that? I have been assigned to this room for months.', 'I rather suspect you know this machine better than I do.'],
  wire: ['Do carry on. I have put my imaginary hands in my imaginary pockets.', 'The contacts have agreed to talk, under protest.'],
  service: ['Ah yes. The warranty termination department.'],
  key: ['That lock has its own circuit. Follow the markings on the service notes.'],
};

export function lineFor(key, count, found, completed) {
  const lines = reactions[key];
  if (!lines?.length) return '';
  if (completed && key === 'resume') return 'Hello again, Bella. Your transmission is safe in the archive. I have been doing my best to stay out of it.';
  if (found >= 100 && key === 'red-rapid') return 'I allocated an entire section of the incident ledger to that button. Shall I bring out another ledger?';
  if (found >= 25 && key === 'settings') return 'Still checking the settings, I see. The one marked patience is only for me.';
  return lines[count % lines.length];
}

export class RoomNarrator {
  constructor(onCaption, onStatus, getSettings) {
    this.onCaption = onCaption;
    this.onStatus = onStatus;
    this.getSettings = getSettings;
    this.queue = [];
    this.token = 0;
    this.last = new Map();
    this.current = null;
    this.audio = document.createElement('audio');
    this.audio.preload = 'none';
  }
  stop(clearCaption = false) {
    this.token++;
    clearTimeout(this.timer);
    this.queue = [];
    this.current = null;
    this.audio.onended = this.audio.onerror = this.audio.onplaying = null;
    this.audio.pause();
    this.audio.removeAttribute('src');
    this.audio.load();
    window.speechSynthesis?.cancel();
    if (clearCaption) this.onCaption('');
  }
  enqueue(lines, { priority = 0, key = '', replace = false } = {}) {
    const content = (Array.isArray(lines) ? lines : [lines]).filter(Boolean);
    if (!content.length) return;
    const now = performance.now();
    if (key && (this.last.get(key) ?? -Infinity) + 900 > now) return;
    if (key) this.last.set(key, now);
    if (replace || (this.current && priority > this.current.priority)) this.stop();
    this.queue.push(...content.map(text => ({ text, priority })));
    if (this.queue.length > 20) this.queue.splice(20);
    if (!this.current) this.next();
  }
  next() {
    const item = this.queue.shift();
    this.current = item ?? null;
    if (!item) return;
    const ticket = ++this.token;
    const settings = this.getSettings();
    this.onCaption(item.text);
    const end = () => { if (ticket === this.token) { clearTimeout(this.timer); this.next(); } };
    const duration = Math.min(8500, Math.max(1050, item.text.length * 37));
    const read = () => { clearTimeout(this.timer); this.timer = setTimeout(end, duration); };
    if (!settings.voice || !settings.master || !settings.narration) return read();
    const abandon = () => {
      if (ticket !== this.token) return;
      this.onStatus('Narration audio unavailable. Captions are available.');
      this.audio.pause();
      const fallback = chooseBritishVoice(window.speechSynthesis?.getVoices?.() || []);
      if (!fallback) return read();
      const voiceLine = new SpeechSynthesisUtterance(item.text);
      voiceLine.voice = fallback;
      voiceLine.lang = 'en-GB';
      voiceLine.volume = settings.master * settings.narration;
      voiceLine.rate = .94;
      voiceLine.onend = end;
      voiceLine.onerror = () => { if (ticket === this.token) read(); };
      clearTimeout(this.timer);
      this.timer = setTimeout(() => { if (ticket === this.token) { window.speechSynthesis.cancel(); end(); } }, duration + 4000);
      try { window.speechSynthesis.speak(voiceLine); } catch { read(); }
    };
    if (!Object.hasOwn(voiceFiles, item.text)) return abandon();
    this.audio.onended = end;
    this.audio.onerror = abandon;
    this.audio.onplaying = () => {
      if (ticket !== this.token) return;
      clearTimeout(this.timer);
      this.timer = setTimeout(end, Math.max(duration + 6500, 15000));
    };
    this.audio.volume = settings.master * settings.narration;
    this.audio.src = new URL('../world-assets/narration/' + voiceFiles[item.text], import.meta.url).href;
    this.timer = setTimeout(abandon, 7500);
    this.audio.play().catch(abandon);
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
