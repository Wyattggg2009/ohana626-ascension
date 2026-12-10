import { relationshipScene } from './relationship-scene.js?v=1';

function chamberFor(condition = {}) {
  if (condition.type === 'panel' && typeof condition.panel === 'string') return condition.panel;
  if (condition.type === 'code') return 'keypad';
  if (condition.type === 'dial') return 'dial';
  if (condition.type === 'sequence') return 'wire';
  if (condition.type === 'count' && typeof condition.id === 'string') return condition.id;
  return '';
}

// Count the actual story connections for each chamber. Do not show its
// ending descriptions or trigger values before the visitor discovers them.
export function chamberAnchors(registry, profile) {
  const rooms = new Map();
  if (profile?.version !== 1) return new Map();
  for (const record of registry) {
    const room = chamberFor(record.condition);
    if (!room) continue;
    const story = relationshipScene(record, profile);
    const label = story?.title.trim();
    if (!label) continue;
    const themes = rooms.get(room) || new Map();
    themes.set(label, (themes.get(label) || 0) + 1);
    rooms.set(room, themes);
  }
  return new Map([...rooms].map(([room, themes]) => [
    room, [...themes].sort((a,b) => b[1]-a[1]).slice(0,2).map(([label]) => label)
  ]));
}
