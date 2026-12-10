import { relationshipScene } from './relationship-scene.js?v=1';

const digits = value => String(value).padStart(3, '0');
const spokenDigits = value => String(value).split('').join(' ');
const list = new Intl.ListFormat('en', { style: 'long', type: 'conjunction' });

const props = {
  red: 'red actuator', clock: 'facility clock', note: 'service notes', photo: 'pinned photograph',
  speaker: 'wall speaker', light: 'emergency lamp', monitor: 'monitor', drawer: 'maintenance drawer',
  screw: 'service fastener', vent: 'vent grille', credits: 'credit plate', power: 'power switch', cup: 'teacup',
};

const sky = {
  sun: ['a gold exposure at the edge of the screen', 'The lens will be seeing spots for a week.'],
  moon: ['a soft silver edge around the horizon', 'We appear to have booked the quiet part of the night.'],
  star: ['sharp pinpoints scattered across the print', 'Remarkably, the stars stayed inside the frame.'],
  heart: ['a warm pulse in the phosphor', 'I have filed that under affectionate interference.'],
  bunny: ['a small rabbit-shaped mark on the plate', 'The sky now accepts correspondence addressed to Bunny.'],
};

const destination = {
  'moon base': 'the airlock window and the silver ground beyond it',
  'ocean station': 'a porthole with blue water moving past the glass',
  castle: 'the hinges and chain on the drawbridge',
  forest: 'the thin band of light between the trees',
  arcade: 'the light spilling out of the cabinet',
  library: 'the narrow gap behind the hinged bookshelf',
  kitchen: 'the brass door of the service lift',
  spaceport: 'the strip of runway lights outside the shuttle',
  garden: 'the greenhouse panes and the leaves below them',
  'memory vault': 'the latch and soft light behind the vault door',
};

const timeline = {
  'make it tiny': 'The finished specimen needs its own little scale marker.',
  'make it glow': 'The exposure is logged under its own light.',
  'make it talk': 'The recorder waits for the parcel to finish speaking.',
  'send it home': 'The parcel gets a return slip and a second time stamp.',
  'make it sing': 'The return tape includes the parcel’s performance.',
};

const terminal = {
  summon: 'The input starts with an empty tray, so the arrival has nowhere to hide.',
  shrink: 'A reference mark on the tray makes a change in size easy to spot.',
  duplicate: 'The result is registered as a set before the copies start counting themselves.',
  freeze: 'The operator records the reading at the cabinet window before opening the door.',
  translate: 'The outgoing message and the translation are logged as a pair.',
  crown: 'The pedestal gives the new appointment its own line in the register.',
  teleport: 'The sending pad and the arrival point are ticked off separately.',
  animate: 'Movement inside the tray is entered as part of the result.',
  reverse: 'The mirror keeps a facing view of the original beside the reversal.',
  celebrate: 'The station logs the test from outside the confetti radius.',
};

const alternate = (number, notes) => notes[(number - 1) % notes.length];
const field = (label, value) => ({ label, value: String(value) });
const lower = value => String(value).toLowerCase();
const era = value => lower(value) === 'outside time' ? 'outside time' : 'the ' + lower(value);

function mechanism(ending) {
  const n = ending.number;
  const condition = ending.originalCondition || ending.condition || {};
  const values = Array.isArray(condition.value) ? condition.value : [];
  const [first = '', second = '', third = ''] = values;
  const input = values.join(' / ');
  switch (condition.panel || condition.type) {
    case 'idle':
      return ['Control room', [field('Quiet time', condition.value + ' seconds')],
        'Leave the station untouched for ' + condition.value + ' seconds. The silence itself trips the timer.',
        'At the end of the interval the receiver starts its own record. The equipment remains available when the quiet sequence finishes.',
        'I waited ' + condition.value + ' seconds for an emergency. The room chose to make a little one of its own.'];
    case 'count': {
      const object = props[condition.id] || condition.id || 'room control';
      const times = condition.value === 1 ? 'once' : condition.value + ' times';
      return ['Room controls', [field('Object', object), field('Uses', condition.value)],
        'Use the ' + object + ' ' + times + '. This record is filed when that object reaches its own trigger count.',
        alternate(n, [
          'The log records the last physical movement separately from the first. Watch the monitor after the control settles.',
          'The little switch behind the control keeps its own count. The final operation makes a result appear on the main display.',
          'The room recognizes the repeated interaction and saves a snapshot of the resulting change. The object is free to use again.',
        ]),
        'You operated the ' + object + ' ' + times + '. I have added a line to the manual explaining how this turned out.'];
    }
    case 'code':
      return ['Service keypad', [field('Entered code', condition.value)],
        'Enter ' + condition.value + ' on the service keypad and press Submit. Every digit belongs to this case, including zeros at the start.',
        alternate(n, [
          'The display holds the response long enough to copy it to the archive. The keypad clears for the next entry.',
          'The console stamps the submitted digits onto the record beneath the monitor image. That keeps this result tied to the entry that opened it.',
          'The service relay checks the complete input in one pass. Once it accepts the entry, the keypad resets and the response stays filed here.',
          'The keypad flashes once at submission. The entered code is stored with the result so the experiment can be repeated later.'
        ]),
        'The keypad took ' + spokenDigits(condition.value) + ' and produced a report. ' +
          alternate(n, ['I shall size the paperwork accordingly.', 'I have stamped the result with excessive care.',
            'I would like to thank the zeroes for their service.', 'The machine would like the authorship credit.'])];
    case 'dial': {
      const frequency = digits(condition.value);
      return ['Radio receiver', [field('Tuned frequency', frequency)],
        'Set the receiver to ' + frequency + ' and tune it to capture this transmission. The reading on the dial is saved beside the result.',
        alternate(n, [
          'Listen for the change from idle static to a held signal. The radio log gives that moment its own place on the dial.',
          'The radio holds its station while the monitor records the broadcast. The captured signal has a fixed home in the archive.',
          'The frequency and the returning transmission are filed together. Turning the dial later leaves the saved broadcast available.',
        ]),
        'We tuned to ' + spokenDigits(frequency) + '. ' + alternate(n, [
          'The station insists this was scheduled programming.', 'I have kept the headphones on in case it calls back.',
          'I would classify that broadcast as moderately unusual.', 'I shall ask the station to fill in a guest form.'
        ])];
    }
    case 'sequence': {
      const contacts = values.map(lower);
      const colors = list.format(contacts);
      const response = first === second && second === third
        ? 'All three sockets carry the same signal color, forming one continuous band on the monitor.'
        : first === third
          ? 'The first and last socket match. The middle signal stands out when the monitor draws the contact trace.'
          : 'The display traces the signals from the first socket to the third. The color changes mark the points where one pulse hands off to the next.';
      return ['Contact matrix', contacts.map((color, i) => field('Socket ' + (i + 1), color)),
        'Bridge the contacts from left to right in this order: ' + input + '. The last connection closes the circuit and captures the result.',
        response + ' The contacts stay visible so you can read the sequence back from the board.',
        'The contacts ran ' + colors + ', in that order. ' + alternate(n, [
          'The wiring inspector has described it as memorable.', 'I have drawn a tiny arrow on the report.',
          'The relay asked for a portrait. I have settled for a wiring diagram.', 'The colours have been logged individually for legal reasons.'
        ])];
    }
    case 'switchbank': {
      const labels = ['Gravity', 'Narrator', 'Time', 'Weather', 'Bunny mode'];
      const on = labels.filter((_, i) => lower(values[i]) === 'on');
      const off = labels.filter((_, i) => lower(values[i]) !== 'on');
      return ['Reality switchboard', values.map((value, i) => field(labels[i] || 'Switch ' + (i + 1),value)),
        'Set the five toggles in order and commit the switchboard. The saved positions explain which parts of the simulated room responded.',
        on.length ? list.format(on) + (on.length === 1 ? ' is' : ' are') + ' live in this version of the room.' +
          (off.length ? ' The status lamps for ' + list.format(off) + ' are dark.' : ' All five lamps are lit.')
          : 'All five channels are off. The monitor records what the room does while those systems are suspended.',
        on.length ? 'I left ' + list.format(on) + ' on. This is the combination the department is prepared to defend.'
          : 'All five switches are off. The room has finally agreed to a quiet evening.'];
    }
    case 'constellation': {
      const exposure = sky[lower(third)] || ['a separate mark from the last selector', 'I shall give the sky a moment to settle.'];
      return [ending.equipment || 'Constellation controls', [field('First body', first), field('Second body', second), field('Last body', third)],
        'Start with ' + first + ', align it with ' + second + ', and capture the plate with ' + third + ' in the last position.',
        'The first body sets the light of the view and the second changes the middle of the exposure. Look for ' + exposure[0] + ' in the last image.',
        'The alignment is ' + list.format(values) + '. ' + exposure[1]];
    }
    case 'command':
      return [ending.equipment || 'Command terminal', [field('Command', first), field('Object', second)],
        'Send the ' + first + ' operation to the ' + lower(second) + ' and activate the equipment. The terminal records the action and the object as separate entries.',
        (terminal[lower(first)] || 'The chamber logs the object before the operation and saves a view of the changed specimen.') +
          ' The result remains on the monitor until another command takes its place.',
        'The instruction was ' + first + ', addressed to the ' + lower(second) + '. ' + alternate(n, [
          'I have entered the result in the object’s permanent file.', 'The object is entitled to a full copy of the paperwork.',
          'If the object complains, send it to the terminal.', 'The command log has asked for a short holiday.'
        ])];
    case 'portal':
      return [ending.equipment || 'Multiverse portal', [field('Destination', first), field('Event', second)],
        'Open the route to the ' + lower(first) + ' and select ' + lower(second) + ' as the event. Both choices are printed on the archive ticket.',
        'The monitor frames the arrival through ' + (destination[lower(first)] || 'the edge of the destination doorway') +
          '. The event happens on the far side of that threshold, and the station keeps the return address.',
        'Your ticket says ' + first + ' for the ' + lower(second) + '. ' + alternate(n, [
          'Keep it somewhere sensible. I have a drawer full of spares.', 'The portal department wishes you an uneventful return.',
          'All complaints should follow the little arrow on the ticket.', 'I have marked the return fare as a laboratory expense.'
        ])];
    case 'chronology':
      return [ending.equipment || 'Time machine', [field('Era', first), field('Parcel', second), field('Operation', third)],
        'Send ' + lower(second) + ' ' + (lower(first) === 'outside time' ? 'outside time' : 'to ' + era(first)) +
          ' and apply the instruction “' + lower(third) + '”. The machine attaches all three settings to its delivery slip.',
        'The dispatch copy is dated at the machine and the arrival copy is dated at the destination. ' +
          (timeline[lower(third)] || 'The changed parcel gets a separate entry in the return ledger.'),
        'The parcel was ' + lower(second) + ', delivered ' + (lower(first) === 'outside time' ? 'outside time' : 'to ' + era(first)) +
          '. I wrote ' + lower(third) + ' on the dispatch slip in my neatest handwriting.'];
    default:
      return [ending.equipment || 'Facility 626', [field('Recorded input', input || ending.title)],
        'Activate the selected equipment to recover this record.', 'The archive stores a snapshot of the response for replay.',
        'The facility has entered the result in the archive. I shall request a second filing cabinet.'];
  }
}

export function endingReport(ending, profile) {
  const [location, inputs, reconstruction, response, line] = mechanism(ending);
  const title = String(ending.title).replace(/\s*[·—–]\s*/g, '. ').replace(/[.!?]+$/, '');
  const personal = ending.personal ? alternate(ending.number, [
    'The little keepsake in this scene deserves its own place in the file.',
    'I have left the corner of this record clear for Bunny’s keepsake.',
    'The monitor has kept the little dedication in the saved frame.',
  ]) : '';
  const relationship = relationshipScene(ending, profile);
  return {
    record: digits(ending.number), location, inputs, reconstruction, response, relationship,
    narration: 'Record ' + ending.number + '. ' + (relationship?.narration || title + '. ' + line + (personal ? ' ' + personal : '')),
  };
}
