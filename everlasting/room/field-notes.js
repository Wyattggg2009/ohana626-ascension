import { controlCommit, hintFor } from './engine.js?v=hintmaster1';

// Notes are computed from the authorized optional ending catalog and the saved
// discovery set. No new save keys, spoilers for record 626, or backend changes.
export function nextFieldNote(registry, found, previous, room, controls){
 const pending=registry.filter(e=>!e.final&&e.number!==626&&!Object.hasOwn(found,e.id));
 if(!pending.length)return null;
 const trigger=previous?controlCommit(previous.condition):'';
 const family=id=>controls.find(c=>c.id===id)?.equipmentFamily;
 const priorFamily=previous?.condition?.type==='panel'?family(previous.condition.panel):null;
 const locked=e=>['code','dial','sequence','panel'].includes(e.condition.type);
 const rank=e=>{
  const c=e.condition;
  const same=trigger&&controlCommit(c)===trigger;
  const related=priorFamily&&c.type==='panel'&&family(c.panel)===priorFamily;
  return (room?.open||!locked(e)?0:100)+(same?0:related?10:20);
 };
 const forward=e=>previous&&e.number<=previous.number?1:0;
 const target=pending.slice().sort((a,b)=>rank(a)-rank(b)||forward(a)-forward(b)||a.number-b.number)[0];
 const c=target.condition;
 return {number:target.number,location:'Somewhere in Facility 626',hint:hintFor(target),destination:'',kind:c.type,skin:'',object:''};
}

const chamberJokes={
 fossil:'Archaeology. Because the paperwork apparently needed to be older.',
 forge:'A blacksmith, wonderful. Please keep the eyebrows you arrived with.',
 delivery:'A delivery service. Somehow, this facility still has a shipping department.',
 fabricator:'The future is here. Its warranty expired yesterday.',
 anomaly:'Time travel. Do try to return before you started.',
 solar:'A miniature sun. Absolutely sensible indoor lighting.',
 lunar:'The moon has been remarkably patient with us.',
 telescope:'The stars are watching. They have declined to comment.',
 heart:'Ah, romance. Finally, a circuit I am not qualified to repair.',
 habitat:'A bunny habitat. At last, someone sensible in this laboratory.',
 summoner:'Summoning things. An excellent way to increase the cleaning bill.',
 miniature:'Smaller objects, larger problems. Typical.',
 clone:'One of everything was already quite enough.',
 freeze:'The freezer. Please do not mistake yourself for a specimen.',
 translate:'Perhaps the machine can translate my increasingly desperate sighs.',
 crown:'Royalty. Naturally, the maintenance department was not consulted.',
 teleport:'Teleportation. The budget did not include a return ticket.',
 animate:'Making things come alive. As if the existing things were not trouble enough.',
 mirror:'A mirror. Try not to give reality an identity crisis.',
 confetti:'Confetti. The janitor has already submitted a complaint.',
 moon:'An airlock. Please remember which side has the air.',
 ocean:'Underwater engineering. What could possibly go damp?',
 castle:'A drawbridge. Finally, a door with entirely too much ambition.',
 forest:'A forest. The trees have refused to sign the safety forms.',
 arcade:'An arcade. The machine is probably better at games than I am.',
 library:'A library. At last, a respectable place for a clue.',
 kitchen:'The kitchen. No, I am not making you a sandwich.',
 spaceport:'A rocket. The parking instructions are spectacularly inadequate.',
 garden:'A greenhouse. Even the plants have a better retirement plan.',
 vault:'A vault. Please resist the urge to solve it with enthusiasm alone.'
};
const kindJokes={
 count:'Oh, another discovery. My paperwork is multiplying alarmingly.',
 code:'A keypad. The numbers are innocent until proven otherwise.',
 dial:'The receiver. Try not to tune in to my resignation letter.',
 sequence:'A contact matrix. Electrical order is apparently a suggestion.',
 idle:'Excellent. For once, doing absolutely nothing is a legitimate strategy.',
 panel:'Another machine. The safety committee has left the building.'
};
export function fieldNoteSpeech(note){
 if(!note)return 'Well, all optional records recovered. A frankly alarming achievement. The final transmission has its own story.';
 return 'Brilliant. Another piece of paperwork. Next lead, record '+note.number+'. '+note.hint;
}
