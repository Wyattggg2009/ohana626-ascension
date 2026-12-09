import { controlCommit, hintFor, solutionFor } from './engine.js?v=parts-1';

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
 const objects={red:'the red actuator',plate:'the warning poster',drawer:'the maintenance drawer',screw:'the service fastener',cup:'the cup',clock:'the clock',note:'the service notes',credits:'the maker mark',monitor:'the monitor',vent:'the vent',photo:'the photograph',speaker:'the speaker',light:'the emergency lamp',power:'the power switch'};
 let location='', hint=hintFor(target), destination='';
 switch(c.type){
 case 'panel': {
  const control=controls.find(item=>item.id===c.panel);
  location=control?.label||target.equipment||'Experiment rack';destination=c.panel;
  const group=control?.groups?.[0];
  if(group&&c.value?.length)hint+=' Try setting '+group.label+' to '+c.value[0]+'. Experiment with the remaining settings.';
  break;
 }
 case 'count': location=objects[c.id]||c.id;hint='Investigate '+location+'.'+(c.value>1?' It may behave differently after repeated use.':' Try interacting with it once.');break;
 case 'code':location='Service keypad';destination='keypad';hint+=' The code has '+String(c.value).length+' digits and begins with '+String(c.value)[0]+'.';break;
 case 'dial':location='Signal receiver';destination='dial';hint+=' Start near '+Math.floor(c.value/100)*100+' kHz.';break;
 case 'sequence':location='Contact matrix';destination='wire';hint+=' Begin with the '+c.value[0]+' contact.';break;
 case 'idle':location='Main control room';hint+=' Leave the game open and avoid touching the controls.';break;
 }
 const requiresHatch=locked(target)||['note','credits','cup'].includes(c.id);
 if(!room?.open&&requiresHatch){hint='First retrieve the tool from the maintenance drawer and open the service hatch. '+hint;destination='';}
 return {number:target.number,location,hint,destination,solution:solutionFor(target)};
}
