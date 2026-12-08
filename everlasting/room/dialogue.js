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

const experiencedReactions = {
  completed: 'Hello again, Bella. Your transmission is safe in the archive. I have been doing my best to stay out of it.',
  'red-rapid': 'I allocated an entire section of the incident ledger to that button. Shall I bring out another ledger?',
  settings: 'Still checking the settings, I see. The one marked patience is only for me.',
};

export const roomNarratorLines = [...opening, ...Object.values(reactions).flat(), ...Object.values(experiencedReactions)];

export function lineFor(key, count, found, completed) {
  const lines = reactions[key];
  if (!lines?.length) return '';
  if (completed && key === 'resume') return experiencedReactions.completed;
  if (found >= 100 && key === 'red-rapid') return experiencedReactions['red-rapid'];
  if (found >= 25 && key === 'settings') return experiencedReactions.settings;
  return lines[count % lines.length];
}
