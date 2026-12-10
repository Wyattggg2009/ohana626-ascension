const names = new Intl.ListFormat('en', { type: 'conjunction' });
const lower = value => String(value).toLowerCase();

function finish(profile, key, scene, narration) {
  const memory = profile.memories?.[key];
  if (!Array.isArray(memory) || typeof memory[0] !== 'string' || typeof memory[1] !== 'string' ||
      typeof scene !== 'string' || typeof narration !== 'string') return null;
  return { key, title: memory[0], scene, memory: memory[1], narration };
}

export function relationshipScene(ending, profile) {
  if (profile?.version !== 1) return null;
  const direct = profile.direct?.[ending.id];
  if (direct) return finish(profile, ...direct);

  const trigger = ending.originalCondition || ending.condition || {};
  const values = Array.isArray(trigger.value) ? trigger.value : [];
  const [a, b, c] = values.map(lower);
  switch (trigger.panel || trigger.type) {
    case 'sequence': {
      const [first, middle, last] = values.map(color => profile.colors?.[lower(color)]);
      if (!first || !middle || !last) return null;
      const difference = first === middle && middle === last
        ? 'Each socket lights another edge of the same keepsake. By the third pulse you can see the whole thing.'
        : first === last
          ? 'The first keepsake comes back at the end and makes a little frame around the one in the middle.'
          : 'The last socket holds its keepsake in the middle of the screen, with the earlier parts still lit beside it.';
      const scene = 'The first contact lights ' + first[1] + '. The second brings in ' + middle[1] +
        '. The trace finishes on ' + last[1] + '. ' + difference;
      const george = 'I traced ' + names.format(values) + ' across the board. ' +
        names.format([...new Set([first[2], middle[2], last[2]])]) +
        ' survived the crossing. Wyatt asked me to keep the little things visible.';
      return finish(profile, last[0], scene, george);
    }
    case 'switchbank': {
      const parts = profile.switches;
      if (!Array.isArray(parts) || parts.length !== values.length) return null;
      const live = parts.filter((_, i) => lower(values[i]) === 'on');
      const focus = live.at(-1);
      const scene = parts.map((part, i) => part[lower(values[i]) === 'on' ? 1 : 2]).join(' ');
      const george = focus
        ? 'I have left ' + live.length + ' of the five switches on. ' + focus[3] +
          (live.length > 1 ? ' ' + live[0][3] : '') + ' Wyatt put together a few small things he wanted this room to keep.'
        : 'Every switch is dark. Wyatt says an ordinary day can still have room for a call and a little talk about life. I have left the spare chair here.';
      return finish(profile, focus?.[0] || 'ordinary', scene, george);
    }
    case 'constellation': {
      const first = profile.sky?.[a], middle = profile.sky?.[b], last = profile.sky?.[c];
      if (!first || !middle || !last) return null;
      const scene = first[3] + ' Halfway through the exposure you can make out ' + middle[1] +
        '. The last few seconds hold ' + last[1] + ' so it stays on the plate.';
      const george = 'I developed the plate under ' + names.format(values) + '. ' + last[4] +
        (middle !== last ? ' I’ve left a small mark for ' + middle[2] + ' beside it.' : '');
      return finish(profile, last[0], scene, george);
    }
    case 'command': {
      const target = profile.targets?.[b], action = profile.actions?.[a];
      if (!target || !action) return null;
      return finish(profile, target[0], 'The terminal lines up ' + target[1] + '. ' + action[0] + ' ' + target[2],
        'The terminal took an order to ' + a + ' the ' + b + '. ' + action[1] + ' ' + target[3]);
    }
    case 'portal': {
      const place = profile.places?.[a], event = profile.events?.[b];
      if (!place || !event) return null;
      return finish(profile, place[0], place[1] + ' ' + event.replace('{prop}', place[2]),
        'The ticket said ' + values[0] + ' for the ' + b + '. ' + place[3]);
    }
    case 'chronology': {
      const era = profile.eras?.[a], cargo = profile.cargo?.[b], effect = profile.effects?.[c];
      if (!era || !cargo || !effect) return null;
      return finish(profile, cargo[0], era + ' I packed ' + cargo[1] + ' for this trip. ' + effect[0],
        'Dispatch note for ' + values[0] + '. ' + cargo[2] + ' ' + effect[1]);
    }
    default:
      return null;
  }
}
