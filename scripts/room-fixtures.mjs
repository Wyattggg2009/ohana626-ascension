const contacts = ['gold', 'blue', 'green', 'pink'];
const controls = [
  { id: 'selector', kind: 'selector', label: 'Test selector', groups: [
    { label: 'First', options: ['Alpha', 'Beta'] }, { label: 'Second', options: ['One', 'Two'] },
  ] },
];

export const sampleCircuit = {
  0: { stage: 0, complete: false, clues: {
    plate: 'Notch I: 1. Notch II: 7.',
    monitor: 'Notch I: 4. Notch II: 3.',
    clock: 'Notch I: 5. Notch II: 2. The relay selector points to II.',
  } },
  1: { stage: 1, complete: false, clues: {
    vent: 'Stamped left to right: 2 · 3 · 1.',
    note: 'Terminal legend. 1 Gold, 2 Blue, 3 Green, 4 Pink.',
  } },
  2: { stage: 2, complete: false, clues: {
    photo: 'Test memory dates are April 20 and May 16. Use month and day.',
    clock: 'The test memory dial is set to May.',
  } },
  3: { stage: 3, complete: false, clues: {} },
};

const first = [
  { id: 'test-red', title: 'Test red outcome', condition: { type: 'count', id: 'red', value: 1 } },
  { id: 'test-red-seven', title: 'Test repeated actuator', condition: { type: 'count', id: 'red', value: 7 } },
  { id: 'test-idle', title: 'Test patience outcome', condition: { type: 'idle', value: 35 } },
  { id: 'test-keypad', title: 'Test keypad outcome', condition: { type: 'code', value: '0420' } },
  { id: 'test-wire', title: 'Test contact outcome', condition: { type: 'sequence', value: contacts.slice(0, 3) } },
  { id: 'test-dial', title: 'Test receiver outcome', condition: { type: 'dial', value: 120 } },
  { id: 'test-selector', title: 'Test selector outcome', condition: { type: 'panel', panel: 'selector', value: ['Beta', 'Two'] } },
];

export function sampleConfig(fill = false) {
  const others = fill ? Array.from({ length: 625 - first.length }, (_, i) => ({
    id: 'test-fixture-' + i, title: 'Fixture record ' + i, condition: { type: 'code', value: String(i + 3000) },
  })) : [];
  return {
    controls,
    decoration: { notes: [{ threshold: 1, title: 'Synthetic memory', body: 'Provided for the browser fixture.' }] },
    endings: [...first, ...others].map(e => ({ ...e, text: e.title + '. This text belongs to a synthetic test fixture.' })),
  };
}

export const sampleGift = {
  content: { title: 'Test private gift', text: 'This message is exclusively synthetic test data. You made it through them all, Bunny.' },
  scenes: { letter: { title: 'Test letter', narration: 'A letter used to verify delivery.', choices: [] } },
};

export function fixtureBackend(config, { sealed = false } = {}) {
  const data = { stage: 0, complete: false, save: null };
  return async (action, payload) => {
    if (sealed) return { sealed: true, opensAt: '2026-12-15T00:00:00Z' };
    const path = () => ({ ...sampleCircuit[data.stage], complete: data.complete });
    if (action === 'load') return { config, path: path(), save: data.save };
    if (action === 'state') return { path: path(), save: data.save };
    if (action === 'save') {
      const { expected, save } = payload;
      if (data.save && data.save.revision !== expected) return { conflict: true, save: data.save };
      data.save = { ...save, revision: expected + 1 };
      return { save: data.save, path: path() };
    }
    if (action === 'relay') {
      const correct = ['732', 'blue,green,gold', '0516'][data.stage];
      if (correct !== payload.input) return { wrong: true, path: path() };
      data.stage++;
      return { path: path() };
    }
    if (action === 'transmit' && data.stage === 3) {
      data.complete = true;
      return { path: path(), gift: sampleGift };
    }
    if (action === 'replay' && data.complete) return { gift: sampleGift };
    return { path: path() };
  };
}
