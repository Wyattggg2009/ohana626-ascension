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
export function choiceReaction(id,index){return reactions[id]?.[index] ?? 'A fascinating decision. I shall pretend I expected it.';}
export function restartReaction(count){return count===1?'Again? I had just put away the script.':count===2?'A third adventure. The narrator requests overtime.':'I live here now, apparently. Welcome back.';}
export const forbiddenLines=[
 'That button was not a plot device. It was a boundary. A very decorative boundary.',
 'Oh, we are doing this again. The button has filed a formal complaint.',
 'Congratulations. You have discovered a button that does absolutely nothing with tremendous confidence.',
 'Fine. You win. The button is now the director.',
 'There is no secret chapter behind this button. None whatsoever. Stop looking at it.',
 'Fine! You have unlocked the completely unnecessary extra chapter. I hope you are happy.'
];
export function buttonReaction(count){return forbiddenLines[Math.min(Math.max(0,count-1),forbiddenLines.length-1)];}
export const idleLine='Still deciding? Wonderful. I shall simply stand here, narrating the passage of time.';
export const skipLine='Skipping my magnificent performance? I see. The critics were right.';
export const backLine='Rewinding reality. Please mind the imaginary time paradox.';
