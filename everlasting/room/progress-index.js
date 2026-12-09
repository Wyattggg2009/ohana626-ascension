// Count only unique, authorized ending IDs; no solution or undiscovered title is exposed.
export function sectionProgress(registry, controls, found, complete = false) {
  const families = new Map(controls.filter(c => c.kind === 'selector').map(c => [c.id, c.equipmentFamily || 'other']));
  const groups = Object.create(null), chambers = Object.create(null);
  const local = new Set(['note','credits','cup']);
  function bump(map, key, done) {
    const item = map[key] ||= { done: 0, total: 0 };
    item.total++; if (done) item.done++;
  }
  for (const entry of registry) {
    const c = entry.condition || {};
    let section = 'main', chamber = '';
    if (c.type === 'panel') { chamber = c.panel; section = families.get(chamber) || 'other'; }
    else if (c.type === 'code') { section = 'local'; chamber = 'keypad'; }
    else if (c.type === 'dial') { section = 'local'; chamber = 'dial'; }
    else if (c.type === 'sequence') { section = 'local'; chamber = 'wire'; }
    else if (c.type === 'count' && local.has(c.id)) { section = 'local'; chamber = c.id; }
    const done = Object.hasOwn(found, entry.id);
    bump(groups, section, done);
    if (chamber) bump(chambers, chamber, done);
  }
  bump(groups, 'transmission', complete);
  return { groups, chambers };
}
export const progressLabels = {
 main:'Main control room', local:'Local circuits',
 chronology:'Recovered specimens and workshops', constellation:'Optics and living systems',
 command:'Special-purpose machines', portal:'Access chambers and destinations',
 other:'Remaining laboratory equipment', transmission:'Final transmission'
};
