import {html} from '../ui.js';
import {archiveSet} from './archive-sets.js?v=harbor1';
import {CONTACTS, numbered} from './engine.js?v=parts-1';
const toolNames=['','Flathead','Mallet','UV lamp','Brass key'];
const icons=[
 '',
 '<path d="M33 13h42l9 5-9 4H33" fill="#b9d3d5"/><rect x="5" y="9" width="37" height="18" rx="5" fill="#db692b"/><path d="M12 14h24M12 20h24" stroke="#ffb853" stroke-width="3"/>',
 '<rect x="6" y="14" width="68" height="9" rx="3" fill="#dc9b61"/><rect x="58" y="2" width="18" height="32" rx="4" fill="#98b4bb"/><path d="M58 6h18m-18 24h18" stroke="#446170" stroke-width="6"/>',
 '<rect x="6" y="10" width="50" height="16" rx="4" fill="#797893"/><path d="M48 10l18-6v28l-18-6" fill="#b1a8d1"/><path d="M68 4v28" stroke="#ebc4ff" stroke-width="4"/><path d="M71 6l17-5v34l-17-6" fill="#ca99ff66"/><rect x="31" y="11" width="9" height="4" fill="#bff8cc"/>',
 '<g fill="none" stroke="#ffd477" stroke-width="6"><circle cx="21" cy="18" r="11"/><path d="M32 18h46M70 18v10m-10-10v7"/></g>'
];
const icon=i=>'<svg viewBox="0 0 90 36" aria-hidden="true">'+icons[i]+'</svg>';
const key=(task,label,value='',title='',extra='')=>'<button type="button" data-er="radio" data-task="'+task+'" data-value="'+html(String(value))+'" '+(title?'aria-label="'+html(title)+'" ':'')+extra+'>'+label+'</button>';
const two=n=>String(n).padStart(2,'0');
const slots=['plate','clock','photo','vent','speaker','light','note','credits','cup'];
const labels=['Notice','Clock','Photo','Grille','Speaker','Power','Log','Maker','Coffee'];
const notes=[261.63,293.66,329.63,392,440];
const semitones=['C','D','E','G','A'];
const punch=[1,0,1,1,1,1,0,1,0];
const target=punch.reduce((sum,v,i)=>sum|(v<<i),0);
const left=new Set(['tools','bits','dial','lock','keys','grid','ticket']);
const needBus=new Set(['dial','keypad','wire','lift','lock','keys','grid','ticket']);
const labelsFor={tools:'Tool tray',bits:'Relay',dial:'Receiver',wire:'Contacts',kit:'Fittings',manual:'Tape 14',keypad:'Keypad',lock:'Box 14',keys:'Piano',grid:'Windows',ticket:'Print',lift:'Lift',phone:'Phone',glass:'Glass'};
const panel=(id,inside,header=labelsFor[id])=>'<div class="rx-panel rx-'+id+'"><div class="rx-head"><strong>'+html(header)+'</strong>'+key('shut','×',id,'Close '+header)+'</div><div class="rx-face">'+inside+'</div></div>';

// The head unit never leaves the desk. All changes go through the host save and ending engine.
export function radioDesk(stage,api){
 const wings=[...stage.querySelectorAll('.bank')].map(bank=>{
   const holder=document.createElement('section');
   holder.className='rx-wing';holder.hidden=true;
   bank.append(holder);return holder;
 });
 const channels=api.controls.filter(c=>c.kind==='selector');
 const r=()=>api.save.value.room;
 const c=()=>r().counts;
 const screen=(a,b,k='OHANA   /   NIGHT RADIO')=>api.read(a,b,k);
 const live=()=>!api.locked()&&stage.isConnected&&!stage.inert;
 const sound=(type,i)=>api.tone(type,i);
 const update=data=>api.marks(data);
 const field=(key,value)=>update({[key]:value});
 const group=id=>left.has(id)?0:1;
 let lastButton=null,drag=null;
 const trayButton=stage.querySelector('[data-er=tray]');
 const windowButton=stage.querySelector('[data-er=kit]');
 const hatch=stage.querySelector('[data-er-service]');
 const readout=stage.querySelector('[data-er-readout]');
 readout.setAttribute('aria-live','polite');
 windowButton.innerHTML='<b aria-hidden="true">✦</b><span>Locker</span>';
 hatch.dataset.er='radio';hatch.dataset.task='open';hatch.dataset.value='lock';
 stage.querySelector('.meter').setAttribute('aria-label','Ending archive');
 stage.querySelector('.paper').setAttribute('aria-label','Read the taped note');
 stage.querySelector('.tube').setAttribute('aria-label','Inspect monitor');
 const plate=stage.querySelector('.core small:last-child');
 plate.innerHTML='W<span>✦</span>B &nbsp; / &nbsp; 626';
 stage.querySelector('.tube').insertAdjacentHTML('afterbegin',skyline());
 for(const spot of ['tl','tr','bl','br'])stage.insertAdjacentHTML('beforeend','<i aria-hidden="true" class="rx-rivet '+spot+'"></i>');
 function scene(){
   const state=c(),held=state.equipped||0;
   stage.dataset.tool=String(held);
   stage.classList.toggle('uv',held===3&&!!state.cell);
   const label=held?toolNames[held]:'Tools';
   const ui=trayButton.querySelector('span');
   if(ui.textContent!==label||!trayButton.querySelector('svg')){
     trayButton.innerHTML='<i class="rx-tool">'+(held?icon(held):'<svg viewBox="0 0 90 36"><rect x="10" y="6" width="70" height="26" rx="4" fill="#72888a" stroke="#121e23" stroke-width="4"/><rect x="24" y="14" width="42" height="8" rx="2" fill="#18272e"/></svg>')+'</i><span>'+label+'</span>';
   }
   hatch.textContent=state.unlatched?'BOX 14':state.key?'TURN KEY':'KEYHOLE';
   windowButton.querySelector('span').textContent=state.broken?'Locker':'Glass';
   const strip=stage.querySelector('.paper');
   strip.innerHTML=held===3&&state.cell?'☾ &nbsp; → &nbsp; CRT<br>UV • 14':'● ○ ● ○<br>IX · XIV';
   if(api.locked())close();
 }
 function shut(side,restore=false){
   const el=wings[side];
   if(el.hidden)return;
   stage.querySelectorAll('.bank')[side].querySelector('.bays').inert=false;
   el.hidden=true;el.innerHTML='';delete el.dataset.box;
   if(restore&&el.returnTo?.isConnected&&!el.returnTo.disabled)el.returnTo.focus({preventScroll:true});
 }
 function close(){shut(0);shut(1);clearDrag()}
 function draw(id,markup,header){
   const side=group(id),el=wings[side],same=el.dataset.box===id;
   const old=el.contains(document.activeElement)?document.activeElement:null;
   if(el.hidden)el.returnTo=lastButton;
   el.previousElementSibling.inert=true;
   el.hidden=false;el.dataset.box=id;
   el.innerHTML=panel(id,markup,header);
   if(same&&old){
     [...el.querySelectorAll('button')].find(b=>b.dataset.task===old.dataset.task&&b.dataset.value===old.dataset.value)?.focus({preventScroll:true});
   }else{
     sound('slide');
     if(lastButton?.matches(':focus-visible'))el.querySelector('.rx-face button')?.focus({preventScroll:true});
   }
 }
 function lift(at){
   if(!channels.length){draw('lift',key('relay','Relay')+key('memory','Dossier'));return}
   const n=((at%channels.length)+channels.length)%channels.length;
   const item=channels[n],total=api.progress(item.id);
   if(c().floor!==n)field('floor',n);
   const view=archiveSet(item.skin||'switchboard',true);
   draw('lift',key('ride',view+'<span>'+html(item.label)+'</span>',n,'Enter '+item.label)+
     '<div class="rx-controls">'+key('floor','‹',-1,'Previous room')+key('floor','+5',5,'Skip five rooms')+key('floor','›',1,'Next room')+'</div>'+
     '<div class="rx-controls">'+key('relay','Relay')+key('memory','Dossier')+'</div>',two(n+1)+' / '+two(channels.length));
   screen(item.label,total.done+' / '+total.total+' records','LIFT  /  '+two(n+1));
 }
 function open(id){
   if(!live())return;
   if(!r().power&&needBus.has(id)){screen('Standby','Locker → fittings → power');return}
   if(needBus.has(id)&&!r().open){screen('Sealed','SL–04 • two bolts');return}
   const state=c();
   switch(id){
     case 'tools':
       draw(id,[1,2,3].map(i=>key('equip',icon(i)+'<span>'+toolNames[i]+'</span>',i,toolNames[i],'aria-pressed="'+(state.equipped===i)+'"')).join('')+
         key('cell','<i></i><span>'+(state.cell?'Eject cell':'Fit cell')+'</span>','','UV lamp battery','aria-pressed="'+!!state.cell+'"'));
       screen('Tool tray',state.cell?'UV • ready':'UV • cell empty');break;
     case 'bits':
       draw(id,[8,4,2,1].map((v,i)=>key('flip','<i></i><span>'+String(i+1)+'</span>',v,'Relay '+(i+1),'aria-pressed="'+!!(state.mask&v)+'"')).join(''));
       screen(state.mask===10?'RX • 014':'Relay bank',(state.mask||0).toString(2).padStart(4,'0'));break;
     case 'dial':
       draw(id,'<div class="rx-controls">'+[100,10,1].map((v,i)=>'<div class="rx-wheel">'+key('wheel','+',v,'Increase digit '+(i+1))+'<b>'+numbered(r().dial)[i]+'</b>'+key('wheel','−',-v,'Decrease digit '+(i+1))+'</div>').join('')+'</div>'+key('tune','Tune'));
       screen(numbered(r().dial)+' kHz',state.mask===10?'● ○ ● ○    /    014':'RX • standby');break;
     case 'keypad': case 'phone':{
       const phone=id==='phone';
       const display=phone?(state.extension?String(state.extension).slice(1):'').padEnd(3,'·'):r().code.padEnd(4,'·');
       draw(id,[...'123456789','CLR','0',phone?'CALL':'ENT'].map(k=>key('digit',k,k)).join(''),
         (phone?'☎ ':'')+display);
       screen(phone?'Extension':'Keypad',display.replaceAll('·','_')+(state.tuned&&!phone?'   MM DD':''));break;
     }
     case 'wire':
       draw(id,CONTACTS.map((v,i)=>key('contact','<i></i><span>'+v+'</span>',v,v,'style="--lamp:'+['#f6bf4b','#52baff','#7ee08c','#fb83a0'][i]+'"')).join(''));
       screen('Contact bank',r().sequence.join(' · ')||'—   —   —');break;
     case 'kit':
       draw(id,slots.map((x,i)=>key('part',labels[i],x)).join(''));screen('Bezel fittings','Inspection • 09');break;
     case 'manual':{
       const uv=state.equipped===3&&state.cell;
       if(uv&&!state.ink)field('ink',1);
       draw(id,key('shut',uv?'☾<br>Moon on glass<br>UV → CRT<br>— W':'Bunny<br>● ○ ● ○ → RX<br>IX · XIV / MM DD<br>● 3 s   ☾ 30 s<br>— W',id,'Fold the note'));
       screen(uv?'Invisible ink':'Tape 14',uv?'Find the moon':'UV • faded corner');break;
     }
     case 'glass':
       if(state.equipped===2&&!state.broken){update({broken:1,equipped:0});sound('crack');screen('Latch exposed','Brass • 14')}
       draw(id,(c().broken?key('key',icon(4)+(state.key?'Brass key':'Take key'))+key('bell','<i></i>Bell'):key('pane','<i></i>Break seal'))+
          key('open','Fittings','kit')+key('open','Phone','phone'));
       if(!c().broken)screen('Glass seal','Behind the glass • 14');
       break;
     case 'lock':
       if(!state.unlatched&&!state.key){
         draw('lock',key('shut','<i>⚿</i> Brass key','lock')+key('refit','Refit plate')+key('open','Locker','glass'));
         screen('Brass lock','14 • behind glass');return;
       }
       if(!state.unlatched&&state.key){
         update({unlatched:1,equipped:0});sound('unlock');
       }
       draw(id,key('open','<i>♫</i> Piano','keys')+key('open','<i>▦</i> Grid','grid')+key('print','Print ticket')+key('refit','Refit plate'));
       screen('Box 14','Press rolls ready');break;
     case 'ticket':
       draw(id,key('flipcard',state.back?'<small>WINDOWS</small><div class="rx-pattern">'+punch.map(n=>'<i class="lit-'+n+'"></i>').join('')+'</div>↶': '♪ E C G A G<br>☎ ••• / • / ••••<br>1 pulse = 1<br>↶ TURN OVER')+key('open','Box 14','lock'));
       if(state.back)screen('Window test','Three by three');else screen('Ticket 14','Two sides • one call');
       break;
     case 'keys':
       draw(id,'<div class="rx-keys">'+semitones.map((v,i)=>key('note',v,i,'Note '+v)).join('')+'</div>'+key('open','Box 14','lock'));
       screen('Music box',String(state.song||'').split('').map(v=>semitones[+v-1]).join(' ')||'♪');break;
     case 'grid':
       draw(id,punch.map((v,i)=>key('square','<i></i>',i,'Window '+(i+1),'aria-pressed="'+!!(state.grid&(1<<i))+'"')).join(''));
       screen('Windows','Light the pattern');break;
     case 'lift':lift(state.floor||0);break;
   }
 }
 function equip(v){
   if(v===1&&api.interact('drawer'))return;
   field('equipped',v);shut(0,true);
   screen(toolNames[v],['','SL–04 / two slots','Break glass • 14',c().cell?'Look for hidden ink':'Fit the cell first','Box 14'][v]);
   sound('pick');
 }
 function input(task,value){
   const state=c(),n=Number(value);
   if(task==='shut'){shut(group(value),true);sound('slide');return}
   if(!live())return;
   if(!r().power&&!['open','part','cell','equip','key'].includes(task)){screen('Standby','Glass → fittings → power');return}
   switch(task){
     case 'open':open(value);break;
     case 'cell':field('cell',Number(!state.cell));open('tools');sound('pick');break;
     case 'equip':equip(n);break;
     case 'pane':if(state.equipped===2)open('glass');else screen('Glass intact','Tool tray • mallet');break;
     case 'refit':
       if(r().open){close();api.refit();sound('ratchet');screen('Plate secured','SL–04 • two bolts')}
       break;
     case 'key':if(state.broken){field('key',1);equip(4);shut(1)}break;
     case 'bell':if(state.broken)api.reward('glass');break;
     case 'part':if(value==='cup'){if(!api.interact('cup'))screen('Coffee ring','Still warm')}else api.inspect(value);break;
     case 'flip':{
       const mask=(state.mask||0)^n;
       update({mask,tuned:0});sound('switch');
       if(mask!==10||!api.signal('bits'))open('bits');
       break;
     }
     case 'wheel':{
       const step=Math.abs(n),digit=Math.floor(r().dial/step)%10;
       api.interact('set-dial',r().dial+(((digit+Math.sign(n)+10)%10)-digit)*step);
       if(state.tuned)field('tuned',0);
       open('dial');break;
     }
     case 'tune':
       if(state.mask===10&&r().dial===14&&!state.tuned){
         field('tuned',1);screen('IX · XIV','Keypad • MM DD');sound('unlock');
       }else if(!api.interact('tune'))screen('No new signal',numbered(r().dial)+' kHz');
       break;
     case 'digit':{
       const phone=wings[1].dataset.box==='phone';
       if(value==='CALL'){
         const code=String(state.extension||'').slice(1);field('extension',0);
         if(code==='314'&&state.printed)api.reward('line');
         else {open('phone');screen('No carrier','Operator • ticket 14');sound('miss')}
       }else if(value==='ENT'){
         if(state.tuned&&r().dial===14&&state.mask===10&&r().code==='0914'&&api.signal('chain'))break;
         if(!api.interact('submit')){open('keypad');screen('No new record','Check the tape')}
       }else{
         if(phone){
           const prefix=state.extension&&state.extension<1000?state.extension:1;
           field('extension',value==='CLR'?0:prefix*10+n);
         }else api.interact(value==='CLR'?'clear':'digit',value);
         open(phone?'phone':'keypad');
       }
       break;
     }
     case 'contact':if(!api.interact('wire',value))open('wire');break;
     case 'print':update({printed:1,back:0});sound('printer');open('ticket');break;
     case 'flipcard':field('back',Number(!state.back));open('ticket');break;
     case 'note':{
       const song=((state.song||0)*10+n+1)%100000;
       field('song',song);sound('note',notes[n]);
       if(song===31454)api.reward('song');else open('keys');
       break;
     }
     case 'square':{
       const grid=(state.grid||0)^(1<<n);
       field('grid',grid);
       if(grid===target)api.reward('map');else open('grid');
       break;
     }
     case 'floor':lift((state.floor||0)+n);break;
     case 'ride':if(channels[n])api.room(channels[n].id);break;
     case 'relay':api.relay();break;
     case 'memory':api.memories();break;
   }
 }
 function handle(button){
   lastButton=button;
   const {er,task,value,source}=button.dataset;
   if(!stage.contains(button)||!live())return false;
   if(er==='radio')input(task,value);
   else if(er==='tray')open('tools');
   else if(er==='manual')open('manual');
   else if(er==='kit')open('glass');
   else if(er==='bits')open('bits');
   else if(er==='service')open('lift');
   else if(er==='mechanism')open(source);
   else if(er==='inspect'&&source==='monitor'&&c().equipped===3&&c().cell&&c().ink)api.reward('violet');
   else if(er==='turn'&&(!r().tool||c().equipped!==1))screen('Slotted bolt','Equip flathead');
   else return false;
   return true;
 }
 // A tool may be selected with a tap, or dragged onto its actual target.
 stage.addEventListener('pointerdown',e=>{
   const item=e.target.closest('[data-task=equip]');
   if(!item||!live())return;
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,item};
   item.setPointerCapture(e.pointerId);
 });
 const clearDrag=()=>{wings[0].classList.remove('rx-drag');drag?.ghost?.remove();drag=null};
 stage.addEventListener('pointercancel',clearDrag);
 stage.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<9)return;
   if(!drag.ghost){
     const ghost=document.createElement('span');ghost.className='rx-ghost';
     ghost.innerHTML=icon(+drag.item.dataset.value);stage.append(ghost);drag.ghost=ghost;
     wings[0].classList.add('rx-drag');
   }
   drag.ghost.style.transform='translate('+e.clientX+'px,'+e.clientY+'px) translate(-50%,-50%)';
 });
 stage.addEventListener('lostpointercapture',clearDrag);
 stage.addEventListener('pointerup',e=>{
   if(!drag||drag.id!==e.pointerId)return;
   if(drag.ghost&&live()){
     const tool=+drag.item.dataset.value;
     wings[0].classList.remove('rx-drag');
     clearDrag();equip(tool);
     if(!live())return;
     // Captured pointers can still hit the departing drawer on mobile. Match
     // only a compatible, exposed tool target by its post-slide bounds.
     const areas=['','[data-er=turn]','[data-er=kit],[data-task=pane]','[data-er=manual],[data-source=monitor]'];
     const target=[...stage.querySelectorAll(areas[tool])].find(b=>{
       if(b.disabled||b.closest('[inert]'))return false;
       const box=b.getBoundingClientRect();
       return box.width>0&&box.height>0&&e.clientX>=box.left-4&&e.clientX<=box.right+4&&
         e.clientY>=box.top-4&&e.clientY<=box.bottom+4;
     });
     target?.click();
   }else clearDrag();
 });
 return {handle,open,close,scene,escape(){if(wings[1].hidden&&wings[0].hidden)return false;shut(wings[1].hidden?0:1,true);return true}};
}

function skyline(){
 let streets='';
 for(let i=0;i<27;i++){
   const h=10+((i*i*3+7*i)%23);
   streets+='<rect x="'+i*8+'" y="'+(49-h)+'" width="8" height="'+h+'" fill="#0a2029"/>';
   for(let j=0;j<h-5;j+=5)streets+='<path d="M'+(i*8+2)+' '+(52-h+j)+'h2m1 0h1" stroke="'+((i+j)%3?'#3c9492':'#ffc87e')+'"/>';
 }
 return '<svg class="rx-harbor" viewBox="0 0 216 60" preserveAspectRatio="none" aria-hidden="true"><circle cx="178" cy="15" r="9" fill="#ffecb0"/><path d="M0 42L30 13 56 31 83 17 126 44 140 24 190 42 216 9V50H0" fill="#286262"/>'+streets+'<rect y="49" width="216" height="11" fill="#0d4049"/><path stroke="#76d5b4" d="M0 53h18m4 2h11m4-2h23m12 3h14m32-3h20m12 3h24m3-3h24"/><g class="rx-ferry"><path d="M1 48h24l-4 5H5Z" fill="#f6c876"/><path fill="#fff2d3" d="M7 43h11v5H7z"/></g></svg>';
}
