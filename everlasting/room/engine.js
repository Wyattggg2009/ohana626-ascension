export const OPTIONAL_ENDINGS = 625;
export const TOTAL_ENDINGS = OPTIONAL_ENDINGS + 1;
export const SCHEMA = 1;
export const CONTACTS = ['gold', 'blue', 'green', 'pink'];

const caseList = [
  ['comedy', 'Comedy'], ['mechanical', 'Mechanical puzzle'],
  ['narrator', 'Narrator interaction'], ['secret', 'Secret discovery'],
  ['meta', 'Fourth-wall break'], ['reality', 'Alternate reality'],
  ['memory', 'Relationship memory'], ['rare', 'Extremely rare'],
];
export const classificationLabels = Object.fromEntries(caseList);

export function freshPuzzle() {
  return { counts: {}, tool: false, open: false, code: '', dial: 0, sequence: [], panels: {}, power: true };
}

export function emptySave() {
  return { schema: SCHEMA, revision: 0, room: freshPuzzle(), found: {}, history: {}, preferences: {}, updatedAt: '' };
}

export function normalizeSave(value, catalog) {
  const save = emptySave();
  if (value?.schema !== SCHEMA) return save;
  const valid = new Set(catalog.map(item => item.id));
  const r = value.room ?? {};
  save.revision = Number.isSafeInteger(value.revision) ? Math.max(0, value.revision) : 0;
  const prefs = value.preferences ?? {};
  save.preferences = Object.fromEntries(Object.entries(prefs).filter(([key, val]) =>
    ['master', 'narration', 'music', 'effects', 'voice', 'captions', 'captionSize', 'graphics', 'motion', 'hints', 'lowEffects'].includes(key)
    && ['string','number','boolean'].includes(typeof val)));
  save.updatedAt = typeof value.updatedAt === 'string' ? value.updatedAt : '';
  save.found = Object.fromEntries(Object.entries(value.found ?? {}).filter(([id, value]) => valid.has(id) && typeof value === 'string'));
  save.history = Object.fromEntries(Object.entries(value.history ?? {}).filter(([key, value]) => /^[a-z-]{1,30}$/.test(key) && Number.isSafeInteger(value) && value >= 0));
  const counts = Object.fromEntries(Object.entries(r.counts ?? {}).filter(([key, value]) => /^[a-z-]{1,24}$/.test(key) && Number.isSafeInteger(value) && value >= 0));
  const panels = Object.fromEntries(Object.entries(r.panels ?? {}).filter(([, values]) => Array.isArray(values) && values.every(v => typeof v === 'string')));
  save.room = {
    counts, panels, tool: r.tool === true, open: r.tool === true && r.open === true,
    power: r.power !== false, dial: Number.isInteger(r.dial) && r.dial >= 0 && r.dial < 1000 ? r.dial : 0,
    code: typeof r.code === 'string' && /^\d{0,4}$/.test(r.code) ? r.code : '',
    sequence: Array.isArray(r.sequence) ? r.sequence.filter(c => CONTACTS.includes(c)).slice(-3) : [],
  };
  return save;
}

function firstDiscovery(a, b) {
  if (a === 'Legacy record') return b || a;
  if (b === 'Legacy record') return a || b;
  return a && b ? (a < b ? a : b) : a || b;
}

export function mergeSaves(local, cloud, catalog) {
  const a = normalizeSave(local, catalog), b = normalizeSave(cloud, catalog);
  const found = Object.fromEntries([...new Set([...Object.keys(a.found), ...Object.keys(b.found)])]
    .map(key => [key, firstDiscovery(a.found[key], b.found[key])]));
  const history = Object.fromEntries([...new Set([...Object.keys(a.history), ...Object.keys(b.history)])]
    .map(key => [key, Math.max(a.history[key] || 0, b.history[key] || 0)]));
  const [earlier, latest] = a.updatedAt > b.updatedAt ? [b,a] : [a,b];
  return { ...latest, revision: b.revision, found, history, preferences: { ...earlier.preferences, ...latest.preferences } };
}

export const controlCommit = c => c.type === 'code' ? 'submit'
  : c.type === 'dial' ? 'tune' : c.type === 'sequence' ? 'wire'
    : c.type === 'panel' ? 'commit:' + c.panel : c.type === 'count' ? c.id : 'idle';

function classification(item) {
  const c = item.originalCondition || item.condition;
  if (item.personal) return 'memory';
  if (c.type === 'idle') return 'narrator';
  if (c.type === 'count') return ['credits', 'monitor'].includes(c.id) ? 'meta' : c.id === 'red' ? 'comedy' : 'secret';
  if (c.type === 'panel') {
    if (c.panel === 'constellation') return 'secret';
    if (c.panel === 'command') return 'meta';
    if (c.panel === 'portal') return 'reality';
    if (c.panel === 'chronology') return 'reality';
    return 'mechanical';
  }
  return c.type === 'dial' ? 'narrator' : 'mechanical';
}

export function buildRegistry(config) {
  const entries = (config?.endings || []).filter(item => item && !item.final);
  return entries.map((item, index) => {
    const c = item.condition || {};
    const category = item.classification && classificationLabels[item.classification] ? item.classification : classification(item);
    const difficulty = item.difficulty || (category === 'rare' ? 'Expert' : c.type === 'panel' ? 'Advanced' : ['code', 'sequence', 'dial'].includes(c.type) ? 'Intermediate' : 'Easy');
    return { ...item, number: index + 1, category, difficulty, legacyCategory: item.category || '', condition: c };
  });
}

export function panelValues(room, control) {
  return control.groups.map((group, i) => group.options.includes(room.panels[control.id]?.[i])
    ? room.panels[control.id][i] : group.options[0]);
}

export function matches(ending, room, action, config) {
  const c = ending.condition;
  if (controlCommit(c) !== action.type) return false;
  switch (c.type) {
    case 'idle': return action.value >= c.value;
    case 'count': return (room.counts[c.id] || 0) >= c.value;
    case 'code': return room.code === c.value;
    case 'dial': return room.dial === c.value;
    case 'sequence': return c.value.length === room.sequence.length && c.value.every((v, i) => v === room.sequence[i]);
    case 'panel': {
      const control = config.controls.find(p => p.id === c.panel && p.kind === 'selector');
      return Boolean(control && c.value.length === control.groups.length && panelValues(room, control).every((v, i) => v === c.value[i]));
    }
    default: return false;
  }
}

export function step(room, action, config, registry, found = {}) {
  const { type, value } = action;
  if ((['digit', 'clear', 'submit', 'dial', 'set-dial', 'tune', 'wire', 'select'].includes(type) || type.startsWith('commit:')) && !room.open) {
    return { room, ending: null, reaction: 'locked' };
  }
  if (!room.power && !['power', 'drawer', 'screw', 'clock', 'note', 'plate', 'vent', 'photo', 'credits', 'idle', 'cup'].includes(type)) {
    return { room, ending: null, reaction: 'unpowered' };
  }
  const next = { ...room };
  let reaction = type;
  if (/^[a-z-]{1,24}$/.test(type) && !['select', 'digit', 'set-dial', 'dial', 'clear'].includes(type)) {
    next.counts = { ...room.counts, [type]: (room.counts[type] || 0) + 1 };
  }
  if (type === 'drawer') next.tool = true;
  if (type === 'screw') {
    next.open = room.tool;
    reaction = room.tool ? 'screw' : 'locked';
  }
  if (type === 'power') {
    next.power = !room.power;
    reaction = next.power ? 'power-on' : 'power-off';
  }
  if (type === 'digit' && /^\d$/.test(value)) next.code = (room.code.length === 4 ? '' : room.code) + value;
  if (type === 'clear') next.code = '';
  if (type === 'dial' && Number.isInteger(value)) next.dial = ((room.dial + value) % 1000 + 1000) % 1000;
  if (type === 'set-dial' && Number.isInteger(value) && value >= 0 && value <= 999) next.dial = value;
  if (type === 'wire' && CONTACTS.includes(value)) next.sequence = [...room.sequence, value].slice(-3);
  if (type === 'select') {
    const control = config.controls.find(p => p.id === value?.panel && p.kind === 'selector');
    if (control?.groups[value.index]?.options.includes(value.option)) {
      const values = panelValues(room, control);
      values[value.index] = value.option;
      next.panels = { ...room.panels, [control.id]: values };
    }
  }
  const candidates = registry.filter(e => !Object.hasOwn(found, e.id) && matches(e, next, action, config));
  const ending = candidates.sort((a, b) => (b.condition.type === 'count' || b.condition.type === 'idle'
    ? b.condition.value - a.condition.value : 0) || a.number - b.number)[0] || null;
  if (type === 'submit') next.code = '';
  if (!ending && (type === 'submit' || type === 'tune' || type.startsWith('commit:'))) reaction = 'miss';
  if (type === 'red') reaction = (next.counts.red >= 9) ? 'red-rapid' : next.counts.red >= 5 ? 'red-repeat' : 'red';
  return { room: next, ending, reaction };
}

export const numbered = n => String(n).padStart(3, '0');

export function solutionFor(ending) {
  const c = ending.condition;
  switch (c.type) {
    case 'idle': return 'Leave the controls untouched for ' + c.value + ' seconds.';
    case 'count': return 'Operate ' + c.id + ' ' + c.value + (c.value === 1 ? ' time.' : ' times.');
    case 'code': return 'Enter ' + c.value + ' on the service keypad and submit.';
    case 'dial': return 'Tune the receiver to ' + numbered(c.value) + '.';
    case 'sequence': return 'Bridge the contacts in order: ' + c.value.join(' → ') + '.';
    case 'panel': return 'Set ' + (ending.equipment || c.panel) + ' to ' + c.value.join(' / ') + ', then activate.';
    default: return '';
  }
}

export function hintFor(ending) {
  const c = ending.condition;
  if (ending.hint) return ending.hint;
  if (c.type === 'count') return 'Look for the ' + c.id + '. An object can react differently after repeated use.';
  if (c.type === 'idle') return 'Set the controls aside. Give the room time to finish its own work.';
  if (c.type === 'code') return 'Examine the number plates and the object captions. Inspect a plate twice if it looks deliberately worn.';
  if (c.type === 'dial') return 'The clock and the receiver share a technician. Try an engraved three-digit number.';
  if (c.type === 'sequence') return 'The service notes show named contacts. The order matters.';
  return ending.equipment ? 'Inspect the ' + ending.equipment + ' in the service hatch.' : 'Open the service hatch and inspect the experiment racks. Each knob has a separate job.';
}

export function validateRegistry(config) {
  const entries = buildRegistry(config), errors = [];
  if (entries.length !== OPTIONAL_ENDINGS) errors.push('Expected exactly 625 optional records.');
  const ids = new Set(), titles = new Set(), triggers = new Set(), texts = new Set();
  for (const entry of entries) {
    const { condition: c, id, title, text } = entry;
    const prefix = 'Record ' + numbered(entry.number) + ' ';
    if (![id, title, text].every(v => typeof v === 'string' && v.trim())) errors.push(prefix + 'is incomplete.');
    if (ids.has(id) || titles.has(title) || texts.has(text)) errors.push(prefix + 'duplicates another record.');
    ids.add(id); titles.add(title); texts.add(text);
    const control = config.controls.find(p => p.id === c.panel && p.kind === 'selector');
    const valid = c.type === 'idle' ? Number.isInteger(c.value) && c.value > 0
      : c.type === 'count' ? Number.isInteger(c.value) && c.value > 0 && ['red', 'plate', 'drawer', 'screw', 'cup', 'clock', 'note', 'credits', 'monitor', 'vent', 'photo', 'speaker', 'light', 'power'].includes(c.id)
        : c.type === 'code' ? typeof c.value === 'string' && /^\d{1,4}$/.test(c.value)
          : c.type === 'dial' ? Number.isInteger(c.value) && c.value >= 0 && c.value <= 999
            : c.type === 'sequence' ? Array.isArray(c.value) && c.value.length === 3 && c.value.every(v => CONTACTS.includes(v))
              : c.type === 'panel' && Array.isArray(c.value) && control?.groups.length === c.value.length && c.value.every((v, i) => control.groups[i].options.includes(v));
    if (!valid) errors.push(prefix + 'cannot be activated.');
    const key = JSON.stringify([controlCommit(c), c.value]);
    if (triggers.has(key)) errors.push(prefix + 'shares an exact trigger.');
    triggers.add(key);
  }
  return errors;
}
