import { mergeSaves, normalizeSave } from './engine.js';

export const defaults = {
  master: .72, narration: .85, music: .35, effects: .60, voice: true,
  captions: true, captionSize: 'normal', graphics: 'full', motion: 'system',
  hints: 'manual', lowEffects: false,
};

export const roomCacheKey = (mode, uid) => 'ohana-everlasting-room-v1:' + mode + ':' + uid;

export function offlineRoomConfig(config) {
  if (!config?.decoration) return config;
  const decoration = { ...config.decoration };
  delete decoration.relationshipStories;
  delete decoration.personalChambers;
  delete decoration.personalWelcome;
  return { ...config, decoration };
}

export function readLocal(key) {
  try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; }
}
export function writeLocal(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}
export function readPreferences(key, cloud = {}) {
  const saved = { ...(readLocal(key) || {}), ...cloud };
  const prefs = { ...defaults };
  for (const k of ['master', 'narration', 'music', 'effects']) {
    if (Number.isFinite(saved?.[k])) prefs[k] = Math.max(0, Math.min(1, saved[k]));
  }
  for (const k of ['voice', 'captions', 'lowEffects']) if (typeof saved?.[k] === 'boolean') prefs[k] = saved[k];
  if (['normal', 'large', 'largest'].includes(saved?.captionSize)) prefs.captionSize = saved.captionSize;
  if (['full', 'light'].includes(saved?.graphics)) prefs.graphics = saved.graphics;
  if (['system', 'reduce'].includes(saved?.motion)) prefs.motion = saved.motion;
  if (['manual', 'gentle'].includes(saved?.hints)) prefs.hints = saved.hints;
  return prefs;
}

export function roomClient(client, mode) {
  return async (action, payload = {}) => {
    const { data, error } = await client.rpc('ohana_room', { p_mode: mode, p_action: action, p_data: payload });
    if (error) throw Object.assign(new Error(error.message || 'Room service unavailable'), { code: error.code });
    return data;
  };
}

export class RoomSave {
  constructor({ key, catalog, initial, call, report }) {
    this.key = key;
    this.catalog = catalog;
    this.call = call;
    this.report = report;
    this.version = 0;
    this.savedVersion = -1;
    this.value = mergeSaves(readLocal(key), initial?.save, catalog);
    for (const { id, at } of initial?.legacy ?? []) {
      if (catalog.some(e => e.id === id) && (!Object.hasOwn(this.value.found, id) || this.value.found[id] > at)) this.value.found[id] = at;
    }
    this.persist();
  }
  persist() {
    this.storedLocally = writeLocal(this.key, this.value);
  }
  update(update) {
    this.value = { ...this.value, ...update, updatedAt: new Date().toISOString() };
    this.version++;
    this.persist();
    clearTimeout(this.timer);
    if (!this.closed) this.timer = setTimeout(() => this.flush(), 850);
  }
  flush() {
    clearTimeout(this.timer);
    if (this.pending) return this.pending;
    if (this.savedVersion === this.version) return Promise.resolve(true);
    const operation = async () => {
      for (let attempt = 0; attempt < 3; attempt++) {
        const version = this.version;
        const result = await this.call('save', { expected: this.value.revision, save: this.value });
        if (result?.conflict) {
          this.value = mergeSaves(this.value, result.save, this.catalog);
          this.persist();
          continue;
        }
        if (!result?.save) throw Error('Archive synchronization unavailable.');
        if (version === this.version) {
          this.value = normalizeSave(result.save, this.catalog);
          this.savedVersion = version;
        } else {
          const current = this.value;
          this.value = mergeSaves(current, result.save, this.catalog);
          this.value.room = current.room;
          this.value.updatedAt = current.updatedAt;
          this.value.preferences = current.preferences;
        }
        this.persist();
        if (this.savedVersion === this.version) {
          this.report('Archive synced');
          return true;
        }
      }
      this.report(this.storedLocally ? 'Changes kept on this device' : 'Archive could not save');
      return false;
    };
    this.pending = operation().catch(() => {
      this.report(this.storedLocally ? 'Offline · saved on this device' : 'Archive could not save');
      return false;
    }).finally(() => { this.pending = null; });
    return this.pending;
  }
  close() {
    this.closed = true;
    clearTimeout(this.timer);
    this.persist();
    if (this.savedVersion !== this.version && this.version > 0) void this.flush();
  }
}
