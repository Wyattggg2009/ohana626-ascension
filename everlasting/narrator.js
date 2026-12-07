// Local, playful reactions. No network calls or player tracking.
export const reactions = {
 bridge:['Oh! You listened. I was not emotionally prepared for that.','The cave. Of course. Goodbye, carefully written portal monologue.','Snacks. We have abandoned cinema for catering.'],
 portal:['A triumph for sensible storytelling. Do not get used to it.','I see. My hill is apparently not spherical enough.','There is a reason I did not describe that corridor.'],
 grotto:['The high note it is. I am now a fish interpreter.','The low note. A sophisticated choice, if you are a bass guitar.','We are taking the ringtone home. Please never let the fish hear this.'],
 courtyard:['A responsible decision. How deeply suspicious.','The hill! My wind machine lives to see another day.','You have volunteered us for maintenance. I had plans.'],
 lookout:['Stars. Beautiful. Someone cue the affordable orchestra.','Morning? I was not told this job included overtime.','The fish again. I knew it. I absolutely knew it.'],
 observatory:['Finally, a polite introduction. Try not to start a galactic group chat.','Space traffic control. You could not just wave, could you?','A message to the universe. I hope the universe has notifications enabled.'],
 sanctuary:['Thank you. My lantern speech survives another day.','A garden. My lighting department is in tears.','A friend! Well, I cannot complain about that one.'],
 relay:['A doorman. A noble profession, unlike narration.','Excellent. Rescue mission. Please do not accept a Wi-Fi support request.','Leaving work early. I respect this decision.']
};
Object.assign(reactions,{
  "bridge": [
    "Oh! You listened. I was not emotionally prepared for that.",
    "The cave. Of course. Goodbye, carefully written portal monologue.",
    "Snacks. We have abandoned cinema for catering.",
    "Extra content? I was told this was a short film."
  ],
  "lookout": [
    "Stars. Beautiful. Someone cue the affordable orchestra.",
    "Morning? I was not told this job included overtime.",
    "The fish again. I knew it. I absolutely knew it.",
    "A trial? For me? I would like to speak to my imaginary lawyer."
  ],
  "observatory": [
    "Finally, a polite introduction. Try not to start a galactic group chat.",
    "Space traffic control. You could not just wave, could you?",
    "A message to the universe. I hope the universe has notifications enabled.",
    "You have filed a complaint about the narrator with the narrator. Brilliant."
  ],
  "sanctuary": [
    "Thank you. My lantern speech survives another day.",
    "A garden. My lighting department is in tears.",
    "A friend! Well, I cannot complain about that one.",
    "Auditions? I am standing right here."
  ],
  "relay": [
    "A doorman. A noble profession, unlike narration.",
    "Excellent. Rescue mission. Please do not accept a Wi-Fi support request.",
    "Leaving work early. I respect this decision.",
    "We are cooking now? My contract specifically excludes ovens."
  ],
  "secret": [
    "The office. I knew I should have locked that door.",
    "You are replacing me? In my own film?",
    "A kitchen. Good grief. Someone find the fire extinguisher."
  ],
  "office": [
    "Customer service. A devastating promotion.",
    "You paid nothing. I shall refund you precisely that.",
    "I have been fired by the protagonist. A career milestone."
  ],
  "audition": [
    "The fish. Of course it is the fish.",
    "An alarm clock. My competition has batteries.",
    "A review. Please be kind. My ego is made of tissue paper."
  ],
  "kitchen": [
    "A cake. Please do not measure ingredients in galaxies.",
    "Pizza from outer space. I hope it arrives this century.",
    "Dishes. I am a narrator, not a dishwasher."
  ],
  "court": [
    "Guilty? I demand a recount. And a biscuit.",
    "Innocent! I shall celebrate without a speech. That was a lie.",
    "Apologize to the fish? Very well. Where is my scuba gear?"
  ]
});
Object.assign(reactions,{
  "studio": [
    "You want the footage that was supposed to be deleted. Naturally.",
    "A game show. I have no qualifications for this either.",
    "Credits. Wonderful. We might actually finish.",
    "Oh. Yes. The real ending. For once, I agree."
  ],
  "bloopers": [
    "Take one? My lawyer would advise against that.",
    "A dramatic pause. Finally, a request within my skill set.",
    "The fish is editing the movie now? I shall be in my trailer."
  ],
  "gameshow": [
    "Mystery prize! I must warn you that the budget was imaginary.",
    "You are challenging me? I wrote the questions. This can only end badly.",
    "The biscuit! That was mine. Technically."
  ],
  "credits": [
    "Again? They were not interesting the first time.",
    "The executive producer? I have never met them, which is worrying.",
    "Yes. Let's end this properly. No more paperwork."
  ]
});
for(const [id,line] of Object.entries({"secret":"A film studio? I have been tricked into another act.","office":"The credits department will not be pleased. Neither am I.","audition":"The bloopers? That footage was supposed to be destroyed.","kitchen":"A game show. I knew the kitchen was a mistake.","court":"Sentenced to read the credits? That is cruel and unusually boring."}))reactions[id].push(line);
Object.assign(reactions,{
  "headquarters": [
    "The props. Please do not promote any of them.",
    "A quiz? I have prepared an unfair amount of preparation.",
    "Time travel. This might explain my timesheets.",
    "The news? I prefer to remain anonymous on television.",
    "At last. A sensible request."
  ],
  "props": [
    "An award for doing nothing. Finally, a career option.",
    "My new boss is a fish.",
    "You cannot spend imaginary money on real disappointment."
  ],
  "quizshow": [
    "A million points? I was expecting six.",
    "You are challenging the rules? I wrote those on a napkin.",
    "That buzzer was installed for decorative emergencies."
  ],
  "timeoffice": [
    "Rewind? I can barely remember the current act.",
    "The future! I hope the fish has retired by then.",
    "Doing nothing? That is not how a plot works."
  ],
  "newsdesk": [
    "The wind forecast is mostly wind.",
    "Interview the fish? Have we learned nothing?",
    "Corrections? My entire career is a correction."
  ]
});
for(const [id,line] of Object.entries({"studio":"More sequels? I have been advised to stop counting.","bloopers":"The props were supposed to be returned three acts ago.","gameshow":"A proper quiz? I resent the implication.","credits":"Time travel. The only way to escape the credits."}))reactions[id].push(line);
export function choiceReaction(id,index){return reactions[id]?.[index] ?? 'A fascinating decision. I shall pretend I expected it.';}
export function restartReaction(count){return count===1?'Again? I had just put away the script.':count===2?'A third adventure. The narrator requests overtime.':'I live here now, apparently. Welcome back.';}
export const forbiddenLines=[
 'That button was not a plot device. It was a boundary. A very decorative boundary.',
 'Oh, we are doing this again. The button has filed a formal complaint.',
 'Congratulations. You have discovered a button that does absolutely nothing with tremendous confidence.',
 'Fine. You win. The button is now the director.',
 'There is no secret chapter behind this button. None whatsoever. Stop looking at it.',
 'Fine! You have unlocked the completely unnecessary extra chapter. I hope you are happy.',
 'I thought we had established a boundary.',
 'The button has requested a holiday.',
 'Please allow the button to enjoy its retirement.',
 'Oh no. You have found headquarters.'
];
export function buttonReaction(count){return forbiddenLines[Math.min(Math.max(0,count-1),forbiddenLines.length-1)];}
export const idleLine='Still deciding? Wonderful. I shall simply stand here, narrating the passage of time.';
export const skipLine='Skipping my magnificent performance? I see. The critics were right.';
export const backLine='Rewinding reality. Please mind the imaginary time paradox.';
