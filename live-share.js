/* Watch Together sends encrypted, allowlisted OHANA case cards, never pixels or input. */
const STORE='ohana-watch-v2-pairing';
const areas={dashboard:'Mission desk',worlds:'World map',cases:'Case files',board:'Evidence board'};
const evidence={dispatch:'Dispatch',registry:'Registry',surveillance:'Surveillance',laboratory:'Laboratory',annex:'Annex'};
const hex=a=>Array.from(a,n=>n.toString(16).padStart(2,'0')).join('');
const bytes=s=>new Uint8Array(s.match(/../g).map(x=>parseInt(x,16)));
const keyPattern=/^[a-f0-9]{32}$/;
const enc=new TextEncoder(),dec=new TextDecoder();
const randomCode=()=>hex(crypto.getRandomValues(new Uint8Array(16)));
const $=id=>document.getElementById(id);
let client, access=()=>null, currentRole='', session=null, serial=0, pulse=0, expire=0, expiresAt=0;
let opened=false, prompted=false, lastCard=null, lastAccepted=0, note='', joined=false;
const idle='Not sharing';
const remember=()=>{try{const v=localStorage.getItem(STORE);return keyPattern.test(v||'')?v:''}catch{return ''}};
const store=(v='')=>{try{if(v)localStorage.setItem(STORE,v);else localStorage.removeItem(STORE)}catch{}};

export function watchCard(route,step){
 if(typeof route!=='string')return null;
 const area=route.slice(1);
 if(Object.hasOwn(areas,area))return {area};
 const m=route.match(/^\/(case|evidence)\/(\d{1,2})(?:\/(dispatch|registry|surveillance|laboratory|annex))?$/);
 if(!m||m[1]==='case'&&m[3]||m[1]==='evidence'&&!m[3])return null;
 const day=Number(m[2]);if(!Number.isInteger(day)||day<1||day>20)return null;
 return {area:m[3]||'case',day,step:[0,1,2,3].includes(step)?step:0};
}
export function validCard(c){
 if(!c||typeof c!=='object')return null;
 if(Object.hasOwn(areas,c.area))return {area:c.area};
 if((c.area!=='case'&&!Object.hasOwn(evidence,c.area))||!Number.isInteger(c.day)||c.day<1||c.day>20||![0,1,2,3].includes(c.step))return null;
 return {area:c.area,day:c.day,step:c.step};
}
export async function watchSecrets(code){
 if(!keyPattern.test(code))throw Error('Enter the same 32-character pairing code.');
 const topic=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode('ohana-watch-topic-v2:'+code))));
 const keybytes=await crypto.subtle.digest('SHA-256',enc.encode('ohana-watch-key-v2:'+code));
 const key=await crypto.subtle.importKey('raw',keybytes,'AES-GCM',false,['encrypt','decrypt']);
 return {topic:'ohana-watch-v2-'+topic,key};
}
export async function sealWatch(key,message){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(message)));
 return {iv:hex(iv),data:hex(new Uint8Array(data))};
}
export async function openWatch(key,payload){
 if(!payload||typeof payload.iv!=='string'||typeof payload.data!=='string'||!(/^[a-f0-9]{24}$/).test(payload.iv)||!(/^(?:[a-f0-9]{2}){16,300}$/).test(payload.data))return null;
 try{return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(payload.iv)},key,bytes(payload.data))))}catch{return null}
}
function eligible(){const live=access()||{};return live.role==='player'?validCard(live.card):null;}
function readyRole(){const s=access()||{};return s.role==='admin'&&s.director?'admin':(eligible()?'player':'');}
function running(){return !!(session&&joined&&currentRole==='player');}
function cardText(card){
 if(!card)return 'Waiting for Bella to share';
 if(Object.hasOwn(areas,card.area))return areas[card.area];
 const base='Case '+String(card.day).padStart(2,'0');
 return card.area==='case'?base:base+' · '+evidence[card.area];
}
export function renderLiveShare(){return '<section class="share"><h3>Watch Together</h3><p>Share a live OHANA case view, not your screen.</p><button class="secondary" data-share="open">Watch Together</button></section>';}
function mount(){
 let host=$('ohana-watch-widget');
 if(host)return host;
 host=document.createElement('aside');
 host.id='ohana-watch-widget';
 host.className='ohanaWatchWidget';
 host.innerHTML='<button class="ohanaWatchLauncher" type="button" aria-controls="ohana-watch-panel" aria-expanded="false">Watch Together</button><section id="ohana-watch-panel" class="ohanaWatchPanel" aria-label="Watch Together" hidden><header><strong>Watch Together</strong><button type="button" data-ow="dismiss" aria-label="Close Watch Together">×</button></header><p class="ohanaWatchNote"></p><div class="ohanaWatchActions"></div><p class="ohanaWatchStatus" role="status"></p></section>';
 host.addEventListener('click',async ev=>{
  const btn=ev.target.closest('button');if(!btn)return;
  if(btn.classList.contains('ohanaWatchLauncher')){
   if(running())await handleLiveShare('stop');
   else{opened=!opened;paint();}
   return;
  }
  const action=btn.dataset.ow;if(action)await handleLiveShare(action);
 });
 host.addEventListener('keydown',ev=>{if(ev.key==='Escape'){opened=false;paint();host.querySelector('.ohanaWatchLauncher').focus();}});
 document.body.append(host);return host;
}
const button=(label,action)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.ow=action;return b;};
function paint(){
 if(typeof document==='undefined')return;
 const host=mount();
 host.hidden=!currentRole;
 const launcher=host.querySelector('.ohanaWatchLauncher'), panel=$('ohana-watch-panel');
 panel.hidden=!opened||!currentRole;
 launcher.textContent=running()?'● Sharing OHANA · Stop':'Watch Together';
 launcher.classList.toggle('isSharing',running());
 launcher.setAttribute('aria-expanded',String(opened&&!!currentRole));
 panel.querySelector('.ohanaWatchStatus').textContent=note||(currentRole==='player'?idle:cardText(lastCard));
 panel.querySelector('.ohanaWatchNote').textContent=currentRole==='player'?'Shows the OHANA page and case step only. No screen, camera, microphone, or answers.':'Enter the pairing code Bella gives you. Nothing appears until she starts on her device.';
 const actions=panel.querySelector('.ohanaWatchActions');
 const previous=actions.querySelector('input[name=pair]')?.value||'';
 const signature=JSON.stringify([currentRole,!!session,joined,session?.code||'',currentRole==='player'&&!!remember(),lastCard]);
 if(actions.dataset.watchView===signature)return;
 actions.dataset.watchView=signature;
 actions.replaceChildren();
 if(currentRole==='player'){
  if(session){
   actions.append(button('Stop sharing','stop'));
   if(keyPattern.test(session.code)){
    const field=document.createElement('code');field.textContent=session.code.toUpperCase();field.className='ohanaWatchCode';
    actions.append(field,button('Copy pairing code','copy'));
   }
   if(joined&&!remember())actions.append(button('Remember this device','remember'));
  }else{
   actions.append(button(remember()?'Resume sharing':'Share OHANA','start'));
   if(!remember()){
    const alternate=document.createElement('details'), summary=document.createElement('summary');
    summary.textContent='Use an existing pairing';
    const input=document.createElement('input');input.name='host-pair';input.maxLength=32;input.autocomplete='off';input.spellcheck=false;
    input.placeholder='Existing pairing code';input.setAttribute('aria-label','Existing pairing code');
    alternate.append(summary,input,button('Share with this code','use-pairing'));
    actions.append(alternate);
   }
   if(remember())actions.append(button('Forget pairing','forget'));
  }
 }else if(currentRole==='admin'){
  if(session){actions.append(button('Disconnect','stop'));if(lastCard){const v=document.createElement('div');v.className='ohanaWatchCard';v.textContent=cardText(lastCard)+(lastCard.day?(lastCard.step===3?' · Complete':' · Step '+(lastCard.step+1)):'');actions.append(v);}}
  else{
   const input=document.createElement('input');input.name='pair';input.maxLength=32;input.autocomplete='off';input.spellcheck=false;
   input.placeholder='Pairing code';input.setAttribute('aria-label','Bella’s pairing code');input.value=previous;
   actions.append(input,button('Connect','join'));
  }
 }
}
async function send(s,kind,card=null,ending=false){
 if(!s?.key||!s.ch||(!ending&&(s!==session||!joined||readyRole()!==currentRole||document.hidden)))return;
 const payload=await sealWatch(s.key,{kind,at:Date.now(),id:s.id,card});
 if(ending||s===session&&joined&&readyRole()===currentRole&&!document.hidden){
  try{await s.ch.send({type:'broadcast',event:'watch',payload});}catch{}
 }
}
async function receive(s,payload){
 if(s!==session||!joined||document.hidden)return;
 const p=await openWatch(s.key,payload);
 if(s!==session||!p||!keyPattern.test(p.id||'')||!Number.isSafeInteger(p.at)||Math.abs(Date.now()-p.at)>14000)return;
 if(currentRole==='player'&&p.kind==='ready'){await send(s,'view',eligible());return;}
 if(currentRole!=='admin'||p.at<lastAccepted)return;
 if(p.kind==='end'&&s.host===p.id){lastAccepted=p.at;lastCard=null;s.host='';note='Bella stopped sharing. Waiting for her to resume.';paint();return;}
 if(p.kind!=='view'||!validCard(p.card)||s.host&&s.host!==p.id&&Date.now()<=expiresAt)return;
 s.host=p.id;lastAccepted=p.at;expiresAt=Date.now()+11000;lastCard=validCard(p.card);note='Live OHANA case view';paint();
}
async function stop(out=''){
 const s=session;session=null;joined=false;++serial;clearInterval(pulse);clearInterval(expire);lastCard=null;lastAccepted=0;
 note=out;paint();
 if(!s)return;
 if(s.role==='player'&&s.connected){
  const sent=send(s,'end',null,true).catch(()=>{});
  await Promise.race([sent,new Promise(resolve=>setTimeout(resolve,450))]);
 }
 if(s.ch)try{await client?.removeChannel(s.ch);}catch{}
}
async function connect(code){
 const role=readyRole();
 if(!role||!client||document.hidden||session)throw Error('Open an OHANA case or Director Command first.');
 if(!keyPattern.test(code))throw Error('Enter Bella’s full 32-character pairing code.');
 const stamp=++serial,s={role,code,id:randomCode(),host:'',connected:false,key:null,ch:null};
 session=s;note='Connecting…';paint();
 try{
  const keys=await watchSecrets(code);
  if(stamp!==serial||readyRole()!==role||document.hidden){if(session===s)await stop();return;}
  s.key=keys.key;s.ch=client.channel(keys.topic,{config:{broadcast:{self:false}}});
  s.ch.on('broadcast',{event:'watch'},({payload})=>{receive(s,payload).catch(()=>{});});
  const up=await new Promise(resolve=>{
   const timeout=setTimeout(()=>resolve(false),6500);
   s.ch.subscribe(state=>{
    if(state==='SUBSCRIBED'){clearTimeout(timeout);resolve(true);}
    if(['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(state)){clearTimeout(timeout);resolve(false);if(session===s&&s.connected)void stop('Connection lost. Resume when ready.');}
   });
  });
  if(stamp!==serial||session!==s)return;
  if(!up||readyRole()!==role||document.hidden)throw Error('Not connected. Tap to try again.');
  joined=true;s.connected=true;
  note=role==='player'?'Sharing OHANA now':'Waiting for Bella to share';
  paint();
  if(role==='player'){
   await send(s,'view',eligible());
   if(session===s)pulse=setInterval(()=>{if(!eligible()){void stop('Sharing stopped.');return;}void send(s,'view',eligible()).catch(()=>{});},4000);
  }else{
   await send(s,'ready');
   if(session===s)expire=setInterval(()=>{if(lastCard&&Date.now()>expiresAt){lastCard=null;s.host='';note='Waiting for Bella to share';paint();}},1000);
  }
 }catch(error){if(session===s)await stop(error.message||'Could not connect.');}
}
export function configureLiveShare(c,getAccess){client=c;access=getAccess;}
export function refreshLiveShare(){
 if(typeof document==='undefined')return;
 const role=readyRole();
 if(currentRole!==role){
  if(session)void stop();
  currentRole=role;opened=false;note='';
  if(role==='player'&&!prompted){opened=true;prompted=true;}
  paint();
 }
 if(running())void send(session,'view',eligible()).catch(()=>{});
}
export function notifyLiveRoute(){refreshLiveShare();}
export function shutdownLiveShare(){opened=false;return stop();}
export async function handleLiveShare(action){
 try{
  if(action==='open'){refreshLiveShare();opened=true;paint();const widget=$('ohana-watch-widget');widget?.scrollIntoView({block:'nearest'});widget?.querySelector('.ohanaWatchPanel button')?.focus({preventScroll:true});return;}
  if(action==='dismiss'){opened=false;paint();return;}
  if(action==='stop'){opened=false;await stop();return;}
  if(action==='forget'&&currentRole==='player'){store();note='Pairing removed from this device.';paint();return;}
  if(action==='remember'&&running()){store(session.code);note='Pairing saved. Sharing still needs you to tap Resume each time.';paint();return;}
  if(action==='copy'&&running()){await navigator.clipboard.writeText(session.code.toUpperCase());note='Code copied. Give it only to Wyatt.';paint();return;}
  if((action==='start'||action==='use-pairing')&&currentRole==='player'){
   opened=true;
   const supplied=$('ohana-watch-panel').querySelector('[name=host-pair]')?.value?.trim().toLowerCase();
   await connect(action==='use-pairing'?supplied||'':remember()||randomCode());return;
  }
  if(action==='join'&&currentRole==='admin'){opened=true;await connect(($('ohana-watch-panel').querySelector('input[name=pair]')?.value||'').trim().toLowerCase());}
 }catch(error){note=error.message||'Could not connect.';paint();}
}
if(typeof window!=='undefined'){
 window.addEventListener('pagehide',()=>{if(session)void stop();});
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&session&&currentRole==='player'){opened=false;void stop();}
  else if(!document.hidden){refreshLiveShare();if(currentRole==='player'&&!session&&remember()){opened=true;paint();}}
 });
}
