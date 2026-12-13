import { numbered, solutionFor } from './engine.js';
import { tuneRecords } from './tide.js?v=harbor1';
import { sideRoutes, transmissions } from './radio-stories.js?v=harbor1';

// Director-only UI computes hints from the already-authorized catalog, not a public answer file.
const objects={red:'red button',plate:'warning notice',drawer:'maintenance drawer',screw:'service bolts',cup:'coffee cup',clock:'facility clock',note:'service notes',credits:'maker mark',monitor:'CRT monitor',vent:'vent grille',photo:'photograph',speaker:'speaker',light:'emergency lamp',power:'power switch'};
const special={
 hold:['Some things respond differently when you resist the urge to let go.','Try the red actuator without releasing it immediately.','Press and hold the red actuator for three seconds, then release.'],
 quiet:['Perhaps the station needs a moment to itself.','Stay on the powered main desk and do not touch anything.','Leave the console untouched for at least thirty seconds with the tab visible.'],
 bits:['A pattern on paper might belong somewhere else.','Compare the four marks on Tape 14 with the relay switches.','Open the hatch and switch relays 1 and 3 on, 2 and 4 off (1010).'],
 chain:['A message may need to pass through several devices.','Use the taped pattern, receiver and date keypad in that order.','Open the hatch, set relays 1 and 3 on (1010), tune 014, then enter 0914 and press ENT. If a new record locks the desk, reset and repeat.'],
 glass:['Something fragile might be concealing a useful surprise.','Look at the glass locker and choose a tool that can break its seal.','Equip the mallet, open the glass locker to break it, then ring the exposed bell.'],
 violet:['Not everything written here can be seen in ordinary light.','Fit the UV lamp battery, equip the lamp and read Tape 14.','With the powered UV lamp equipped, open the tape to reveal ink, then inspect the CRT monitor.'],
 song:['The station may be waiting for a familiar sound.','Use the brass key to open Box 14 and print its ticket; look at the musical notes.','Break the glass with the mallet, take the brass key, open Box 14, print the ticket, and play E C G A G on the piano.'],
 map:['A message can have two sides.','Open Box 14, print the ticket and turn it over; compare it with the nine windows.','Light windows 1, 3, 4, 5, 6 and 8 (top-to-bottom, left-to-right); leave 2, 7 and 9 dark.'],
 line:['Someone might be waiting at the other end.','Print the ticket in Box 14, count the three groups of pulses and open the phone from the glass locker.','With a ticket printed, dial extension 314 and press CALL.']
};
export const finalGuide={number:626,title:'Private transmission',category:'Finale',difficulty:'Final',hints:[
 'The final record follows a different path from the ordinary experiments. Look for evidence that belongs together.',
 'Open the service hatch and follow the transmission relays, comparing the marks on the desk objects.',
 'Solve the signal relay using the warning notice, CRT and clock; solve the contacts using the service notes and vent; solve the memory date using the photo and clock; then connect the final transmission.'
],solution:'Complete the three transmission relays and activate the coupler. Player clearance and Storybook completion still apply. The contents of the gift stay private.'};
export function guideRows(registry, controls) {
 const copies=registry.map(e=>({...e}));
 tuneRecords(copies);
 const alternatives=sideRoutes(copies,{value:{history:{},found:{}}});
 const byId=new Map(Object.entries(alternatives).map(([key,route])=>[route.entry.id,key]));
 return copies.map(e=>{
  const c=e.condition, control=controls.find(x=>x.id===c.panel);
  const place=control?.label||e.equipment||c.panel||'experiment room';
  const object=objects[c.id]||c.id||'desk object';
  let hints, exact=solutionFor(e);
  switch(c.type){
   case 'count':
    hints=['A familiar object might have more than one response.','Try interacting with the '+object+'; see whether doing it more than once changes the result.','Operate the '+object+' '+c.value+' '+(c.value===1?'time':'times')+'. Reset after any intervening new ending and repeat.'];break;
   case 'idle':
    hints=['The station does not always need your help.','Keep the powered desk visible and give it an uninterrupted quiet interval.','Leave the controls untouched for '+c.value+' seconds.'];break;
   case 'code':
    hints=['A number may have a purpose beyond its appearance.','Open the service hatch and use the keypad. The code has '+String(c.value).length+' digits'+(String(c.value).length>1?' and begins with '+String(c.value)[0]:'')+'.','Enter '+c.value+' and press ENT.'];break;
   case 'dial':
    hints=['Not every message arrives on the same channel.','Use the receiver in the open hatch; start in the '+Math.floor(c.value/100)*100+'–'+(Math.floor(c.value/100)*100+99)+' kHz band.','Set the receiver to '+numbered(c.value)+' and press Tune.'];break;
   case 'sequence':
    hints=['The order of small decisions can change everything.','Open the contact bank; start with '+c.value[0]+'.','Tap the contacts in this order: '+c.value.join(' → ')+'.'];break;
   case 'panel':{
    const pairs=c.value.map((v,i)=>(control?.groups?.[i]?.label||'Control '+(i+1))+': '+v);
    hints=['Look for a machine whose purpose fits this experiment.','Enter '+place+' through the lift. Start with '+pairs[0]+'.','Set '+pairs.join('; ')+', then activate the experiment.'];
    exact=hints[2];break;
   }
   default: hints=['Look closely at the station.','Review the recorded equipment.','Try the documented trigger.'];
  }
  const alternate=e.signal||byId.get(e.id);
  if(alternate&&special[alternate]){
    const standard=exact;
    hints=special[alternate];exact=hints[2]+' Original archive trigger (if not yet discovered): '+standard;
  }
  return {...e,title:byId.has(e.id)?e.title+' / '+transmissions[byId.get(e.id)][0]:e.title,hints,solution:exact};
 }).concat(finalGuide);
}
export function guideMarkup(row,html){
 return '<details class="er-master-hints"><summary>Director hints · 3 levels</summary>'+row.hints.map((hint,i)=>'<details><summary>Hint '+(i+1)+' · '+['Subtle','Direction','Nearly the answer'][i]+'</summary><p>'+html(hint)+'</p></details>').join('')+'<details><summary>Solution / verification</summary><p>'+html(row.solution)+'</p></details></details>';
}
export function downloadGuide(rows,html){
 const cards=rows.map(row=>'<article><h2>'+numbered(row.number)+' · '+html(row.title)+'</h2><p>'+html(row.category+' · '+row.difficulty)+'</p>'+row.hints.map((hint,i)=>'<h3>Hint '+(i+1)+'</h3><p>'+html(hint)+'</p>').join('')+'<details><summary>Solution / verification</summary><p>'+html(row.solution)+'</p></details></article>').join('');
 const documentText='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>OHANA-626 Director Master Guide</title><style>body{font:16px/1.5 system-ui,sans-serif;max-width:850px;margin:30px auto;padding:0 18px;color:#15232b}header{border-bottom:3px solid #256b70;padding-bottom:12px}article{border-bottom:1px solid #b6c8cd;padding:12px 0;break-inside:avoid}h2{font-size:20px;margin:8px 0}h3{font-size:15px;margin:8px 0 2px}p{margin:3px 0 9px}summary{cursor:pointer;font-weight:600}input{padding:10px;width:95%;font:inherit}button{padding:8px;font:inherit}@media print{input,button{display:none}body{margin:0}article{break-inside:avoid}}</style><header><h1>OHANA-626 · Director Master Guide</h1><p>PRIVATE — WYATT ONLY. 626 records · 1,878 hints. Give hint 1 first, then 2 or 3 only if needed. Keep the solution to yourself. Record 626 has separate clearance.</p><input id="search" type="search" placeholder="Search number, title, equipment or hint"><button onclick="print()">Print guide</button></header><main>'+cards+'</main><script>document.querySelector("#search").addEventListener("input",e=>{const q=e.target.value.toLowerCase().trim();document.querySelectorAll("article").forEach(a=>a.hidden=!a.textContent.toLowerCase().includes(q))})<\/script></html>';
 const url=URL.createObjectURL(new Blob([documentText],{type:'text/html;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='OHANA-626-PRIVATE-Master-Guide.html';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
