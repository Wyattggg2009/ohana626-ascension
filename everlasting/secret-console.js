import {html} from './ui.js';
import {mountPhysicalStage,cycleExperimentValue} from './console-stage.js?v=detail-voice-1';

import {PrivateNarrator,narratorMarkup,updateNarratorUI,narratorSetting} from './private-narrator.js?v=2';

import {playDirectorAudio,directorMemorySlot} from './director-audio.js?v=milestones';
export function freshPanel(){return {counts:{},panels:{},tool:false,open:false,code:'',dial:0,sequence:[],message:'',ending:null};}
export function completionCount(found,config){return config.endings.filter(e=>!e.final&&found.has(e.id)).length;}
export function finalReady(found,config){const others=config.endings.filter(e=>!e.final);return others.length===625&&others.every(e=>found.has(e.id));}
export function endingMatch(rule,state,action,found,config){
 const c=rule.condition;
 if(rule.final)return action==='key'&&finalReady(found,config);
 if(c.type==='idle')return action==='idle'&&state.idle>=c.value;
 if(c.type==='count')return action===c.id&&state.counts[c.id]>=c.value;
 if(c.type==='code')return action==='submit'&&state.code===c.value;
 if(c.type==='dial')return action==='tune'&&state.dial===c.value;
 if(c.type==='panel'){const panel=config.controls.find(p=>p.id===c.panel&&p.kind==='selector');return action==='commit:'+c.panel&&Boolean(panel)&&JSON.stringify(state.panels[c.panel]??panel.groups.map(g=>g.options[0]))===JSON.stringify(c.value);}
 if(c.type==='sequence')return action==='wire'&&state.sequence.join(',')===c.value.join(',');
 return false;
}
export function mountConsole(host,{config,header,role,client,narrator:sharedNarrator,onExit,onFinish}){
 const key='ohana-secret-console-v1-'+role;
 const found=new Set();try{for(const id of JSON.parse(localStorage.getItem(key)||'[]'))if(config.endings.some(e=>e.id===id&&!e.final))found.add(id)}catch{}
 let state=freshPanel(),active=true,timer=null,muted=false,archiveFilter='all',archivePage=0,hintId='',hintShown=false,tab='front',inspectOpen=false;
 const synced=new Set(),validIds=new Set(config.endings.filter(e=>!e.final).map(e=>e.id));let loadedCloud=false;
 let stage=null,stageRoot=null;
 let audio,viewer=null,syncQueue=Promise.resolve(),finalBusy=false,cloudStatus='Connecting to discovery archive…';
 const saveLocal=()=>{try{localStorage.setItem(key,JSON.stringify([...found]))}catch{}};
 async function account(){if(viewer)return viewer;const {data,error}=await client.auth.getSession();if(error||!data?.session?.user?.id)throw error||Error('Sign in again.');return viewer=data.session.user.id;}
 function syncDiscoveries(){const task=async()=>{const uid=await account();if(!loadedCloud){const {data,error}=await client.from('ohana_console_discoveries').select('ending_id').eq('viewer',uid);if(error)throw error;for(const row of data||[])if(validIds.has(row.ending_id)){found.add(row.ending_id);synced.add(row.ending_id);}loadedCloud=true;}const ids=[...found].filter(id=>validIds.has(id)&&!synced.has(id));if(ids.length){const {error}=await client.from('ohana_console_discoveries').upsert(ids.map(ending_id=>({viewer:uid,ending_id})),{onConflict:'viewer,ending_id',ignoreDuplicates:true});if(error)throw error;for(const id of ids)synced.add(id);}if(finalReady(found,config)){try{if(localStorage.getItem(key+'-626-complete')==='yes')found.add(config.endings.find(e=>e.final).id)}catch{}}saveLocal();cloudStatus='Discoveries synced to your account.';};syncQueue=syncQueue.catch(()=>{}).then(task).catch(err=>{cloudStatus='Cloud sync unavailable; local discoveries kept. Retry when connected.';throw err});return syncQueue;}
 async function unlockFinal(e){if(finalBusy)return;finalBusy=true;clearTimeout(timer);state.message='Verifying all 625 discoveries with the archive…';render();try{await syncDiscoveries();const uid=await account();const {data,error}=await client.from('ohana_console_finale').select('content').eq('viewer',uid).maybeSingle();if(error||!data?.content)throw error||Error('Still sealed');if(!active)return;state.ending={...e,...data.content};found.add(e.id);try{localStorage.setItem(key+'-626-complete','yes')}catch{}saveLocal();render();showMonitor();narrate(state.ending.text);}catch{if(active){state.message='Final transmission still sealed. Reconnect and try the key again.';render();}}finally{finalBusy=false;}}
 let storage;try{storage=window.localStorage}catch{}
 const narrator=sharedNarrator||new PrivateNarrator({win:window,storage,onStatus:status=>updateNarratorUI(host,status)});
 const stopSpeech=()=>narrator.stop();
 const narrate=(line,force=false)=>{if(!muted||force)narrator.speak(line,{force});};
 const beep=(kind='click')=>{if(muted)return;try{const C=window.AudioContext||window.webkitAudioContext;audio??=new C();audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.type=kind==='switch'?'triangle':'sine';o.frequency.value=kind==='switch'?185:440+Math.random()*180;g.gain.setValueAtTime(.035,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.12);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+.13)}catch{}};
 const button=(label,action,extra='',cls='')=>'<button type="button" class="oc-button '+cls+'" data-oc="'+html(action)+'" '+extra+'>'+html(label)+'</button>';
 const moduleInfo={red:['PRIMARY INPUT','A very conspicuous mechanical switch. Definitely not an invitation.'],plate:['IDENTIFICATION','Engraved markings and old scratches on a metal plate.'],drawer:['MAINTENANCE','A shallow drawer with an unexpectedly useful object inside.'],screw:['ACCESS PANEL','A loose fastener holds the service cover in place.'],keypad:['ACCESS TERMINAL','Enter four digits, then confirm with the enter key.'],dial:['SIGNAL RECEIVER','Adjust the three-digit frequency and tune the receiver.'],wire:['COLOR MATRIX','Select three colored contacts to transmit a signal.'],key:['FINAL TRANSMISSION','The emergency key opens only after every other ending has been recorded.'],cup:['PERSONAL PROPERTY','A suspiciously unattended cup of tea.'],clock:['TIMEKEEPER','An old clock with a strangely uncooperative mechanism.'],note:['SERVICE DOCUMENTS','Handwritten notes left by the previous technician.'],switchbank:['REALITY CONTROL','Configure five independent reality settings before applying.'],constellation:['ASTRONOMY','Choose three celestial symbols and align the constellation.'],command:['COMMAND INTERFACE','Pair a command with a target and execute the experiment.'],portal:['DESTINATION CONTROL','Choose a destination and an event before opening a portal.'],chronology:['TEMPORAL ENGINE','Combine an era, a cargo item and an effect to launch a time experiment.'],credits:['MAKER MARK','A tiny engraved credit plate hidden beneath the machinery.']};
 const objectIcons={plate:'▤',drawer:'▱',screw:'⊕',cup:'☕',clock:'◷',note:'▧'};
 const control=c=>{
  if(c.requires&&!state[c.requires])return '';
  const info=moduleInfo[c.id]||['FIELD EQUIPMENT','Inspect this object to see what happens.'];
  const title='<div class="oc-module-heading"><span class="oc-label">'+html(c.label)+'</span><small>'+html(info[0])+'</small></div><p class="oc-description">'+html(info[1])+'</p>';
  if(c.kind==='red')return '<section class="oc-module oc-red">'+title+button('●',c.id,'aria-label="'+html(c.label)+'"','oc-danger')+'</section>';
  if(c.kind==='keypad')return '<section class="oc-module">'+title+'<output class="oc-digits" aria-label="Entered code">'+html(state.code.padEnd(4,'–'))+'</output><div class="oc-pad">'+[1,2,3,4,5,6,7,8,9,'CLR',0,'↵'].map(n=>button(String(n),n==='CLR'?'clear':n==='↵'?'submit':'digit','data-value="'+html(n)+'"')).join('')+'</div></section>';
  if(c.kind==='dial')return '<section class="oc-module">'+title+'<output class="oc-digits">'+String(state.dial).padStart(3,'0')+'</output><div class="oc-pad">'+[100,10,1].map(n=>button('+'+n,'dial','data-value="'+n+'"')).join('')+[100,10,1].map(n=>button('−'+n,'dial','data-value="-'+n+'"')).join('')+'</div>'+button('Tune signal','tune')+'</section>';
  if(c.kind==='wire')return '<section class="oc-module">'+title+'<p class="oc-digits">'+html(state.sequence.join(' / ')||'– – –')+'</p><div class="oc-wires">'+['gold','blue','green','pink'].map(n=>button(n,'wire','data-value="'+n+'"','oc-wire oc-'+n)).join('')+'</div></section>';
  if(c.kind==='selector'){const values=state.panels[c.id]??c.groups.map(g=>g.options[0]);return '<section class="oc-module oc-selector">'+title+c.groups.map((g,i)=>'<label style="font-size:12px">'+html(g.label)+'<select class="oc-button" style="display:block;width:100%;margin-top:4px" data-oc-panel="'+html(c.id)+'" data-oc-index="'+i+'">'+g.options.map(o=>'<option value="'+html(o)+'" '+(values[i]===o?'selected':'')+'>'+html(o)+'</option>').join('')+'</select></label>').join('')+button(c.submit||'Activate','commit:'+c.id)+'</section>';}
  if(c.kind==='key')return '<section class="oc-module">'+title+'<p class="oc-digits">'+completionCount(found,config)+' / 625</p><p class="ev-small">'+(finalReady(found,config)?'All discoveries complete. Final transmission ready.':'ENDING #626 SEALED · '+(625-completionCount(found,config))+' discoveries remaining')+'</p>'+button(finalReady(found,config)?'Unlock ending #626':'Check final lock',c.id)+'</section>';
  return '<section class="oc-module oc-small">'+title+'<div class="oc-object oc-object-'+html(c.kind)+'" aria-hidden="true"><span>'+html(objectIcons[c.kind]||'◆')+'</span></div>'+button(c.kind==='drawer'?'Open drawer':c.kind==='screw'?'Remove screw':'Inspect '+c.label,c.id,'',c.kind==='screw'?'oc-screw':'')+'</section>';
 };
 const categoryOf=item=>item.category||({idle:'Patience',count:'Interactions',code:'Keypad',dial:'Radio',sequence:'Matrix',key:'Finale'}[item.condition.type]||'Other');
 const categories=[...new Set(config.endings.map(categoryOf))];
 const getHint=item=>item?.hint||({idle:'Sometimes the best action is no action.',count:'Try interacting with ordinary objects more than once.',code:'Inspect the engraved plate and look for meaningful numbers.',dial:'Inspect the maintenance notes for unusual frequencies.',sequence:'Inspect the notes and experiment with the signal colors.',key:'Discover all 625 other endings, then turn the emergency key.'}[item?.condition.type]||'Explore the equipment.');
 function archive(){const indexed=config.endings.map((item,i)=>({item,i}));const available=indexed.filter(({item})=>!found.has(item.id));const selected=available.find(({item})=>item.id===hintId)||available[0];hintId=selected?.item.id||'';const filtered=indexed.filter(({item})=>archiveFilter==='all'||(archiveFilter==='new'?!found.has(item.id):archiveFilter==='found'?found.has(item.id):archiveFilter==='personal'?Boolean(item.personal)&&found.has(item.id):categoryOf(item)===archiveFilter));const pageSize=40,pages=Math.max(1,Math.ceil(filtered.length/pageSize));archivePage=Math.min(archivePage,pages-1);const shown=filtered.slice(archivePage*pageSize,(archivePage+1)*pageSize);const options=[['all','All endings'],['new','Undiscovered'],['found','Discovered'],['personal','Recovered personal memories'],...categories.map(c=>[c,c])];return '<section class="oc-journal"><h2>Discovery archive</h2><progress max="'+config.endings.length+'" value="'+found.size+'" style="width:100%;accent-color:#b5ffc9" aria-label="Ending progress"></progress><div class="oc-actions" style="margin-top:12px"><label>Filter <select class="oc-button" data-oc-filter>'+options.map(([id,label])=>'<option value="'+html(id)+'" '+(archiveFilter===id?'selected':'')+'>'+html(label)+'</option>').join('')+'</select></label></div><div class="oc-archive">'+shown.map(({item,i})=>'<span class="'+(found.has(item.id)?'oc-found':'')+'" title="'+html(found.has(item.id)?item.title:'Undiscovered · '+categoryOf(item))+'">'+html(found.has(item.id)?(item.personal?'♥ ':'')+item.title:'?? '+String(i+1).padStart(3,'0')+' · '+categoryOf(item))+'</span>').join('')+'</div><div class="oc-actions">'+(archivePage>0?button('Previous page','archive-prev'):'')+'<span class="oc-label">Page '+(archivePage+1)+' / '+pages+'</span>'+(archivePage+1<pages?button('Next page','archive-next'):'')+'</div>'+(!available.length?'<p>Every ending discovered!</p>':'<div class="oc-module"><span class="oc-label">Optional clue terminal</span><label>Undiscovered ending <select class="oc-button" data-oc-hint>'+available.map(({item,i})=>'<option value="'+html(item.id)+'" '+(hintId===item.id?'selected':'')+'>#'+String(i+1).padStart(3,'0')+' · '+html(categoryOf(item))+'</option>').join('')+'</select></label>'+button(hintShown?'Hide clue':'Reveal optional clue','hint')+(hintShown?'<p role="status">'+html(getHint(selected.item))+'</p>':'')+'</div>')+'</section>';}
 function memoryDossier(){
 const items=config.decoration?.notes||[],count=completionCount(found,config);
 const unlocked=items.filter(n=>count>=n.threshold).length;
 return '<section class="oc-journal oc-memory-dossier"><p class="oc-label">PRIVATE FEDERATION RECORDS</p><h2>'+html(config.decoration?.archiveTitle||'Memory dossier')+'</h2><p>'+unlocked+' / '+items.length+' documents recovered. Discover endings to open the remaining files.</p><div class="oc-memory-notes">'+items.map((n,i)=>'<article class="oc-memory-note '+(count>=n.threshold?'oc-memory-open':'')+'"><span class="oc-label">FILE '+String(i+1).padStart(2,'0')+' · '+(count>=n.threshold?'RECOVERED':'SEALED')+'</span><h3>'+html(count>=n.threshold?n.title:'Classified document')+'</h3><p>'+html(count>=n.threshold?n.body:n.threshold+' discoveries required')+'</p>'+(count>=n.threshold&&directorMemorySlot(n.threshold)?button('♡ Listen to Wyatt','director-memory','data-value="'+n.threshold+'"'):'')+'</article>').join('')+'</div></section>';
 }
 function render(){
  if(!active)return;
  const focused=document.activeElement;const stageHadFocus=stageRoot?.contains(focused);const focusAttrs=focused&&host.contains(focused)?['data-oc','data-value','data-oc-panel','data-oc-index','data-oc-filter','data-oc-hint'].filter(k=>focused.hasAttribute(k)).map(k=>[k,focused.getAttribute(k)]):[];
  const e=state.ending;
  const front=config.controls.filter(c=>!c.requires||c.requires==='tool');const service=config.controls.filter(c=>c.requires==='open'&&c.kind!=='selector');const labs=config.controls.filter(c=>c.kind==='selector');
  const tabs=[['front','Main console'],['service','Service bay'],['labs','Experiments'],['archive','Archive'],['memories','Memory dossier']];
  const tabNav='<nav class="oc-tabs" aria-label="Control room sections">'+tabs.map(([id,label])=>button(label,'tab-'+id,'aria-current="'+(tab===id?'page':'false')+'"',tab===id?'oc-tab-active':'')).join('')+'</nav>';
  const sectionTitle=tab==='front'?'Primary equipment':tab==='service'?'Maintenance equipment':'Advanced experiment modules';
  const selectedControls=tab==='front'?front:tab==='service'?service:labs;
  const locked=tab!=='front'&&!state.open;
  const equipment='<section class="oc-equipment">'+(state.message&&!e?'<div class="oc-inline-status" role="status"><span class="oc-label">LATEST SIGNAL</span><p>'+html(state.message)+'</p></div>':'')+'<div class="oc-section-head"><div><p class="oc-label">FEDERATION HARDWARE</p><h2>'+html(sectionTitle)+'</h2></div><span class="oc-chip">'+(state.open?'SERVICE OPEN':'SEALED')+'</span></div>'+(locked?'<div class="oc-locked"><span aria-hidden="true">▣</span><h3>Service cover secured</h3><p>Inspect the objects on the main console to access the equipment.</p>'+button('Back to main console','tab-front')+'</div>':'<div class="oc-console" '+(e?'inert':'')+'>'+selectedControls.map(control).join('')+'</div>')+'</section>';
  const foundIndex=e?config.endings.findIndex(item=>item.id===e.id)+1:0;
  const outcomeArt=e?'<div class="oc-outcome-art" data-theme="'+html(categoryOf(e).toLowerCase().replace(/[^a-z]+/g,'-'))+'" aria-hidden="true"><div class="oc-orbit"></div><div class="oc-orbit oc-orbit-two"></div><div class="oc-star">✦</div><span>'+String(foundIndex).padStart(3,'0')+'</span></div>':'<div class="oc-wave" aria-hidden="true">'+Array.from({length:24},(_,i)=>'<i style="--n:'+((i*7)%13+2)+';--delay:'+i+'"></i>').join('')+'</div>';
  host.innerHTML='<main class="ev ev-command oc-page oc-game-mode '+(inspectOpen?'oc-inspect-open':'')+'">'+header()+'<section class="oc-room"><div class="oc-top"><div><p class="oc-label">OHANA-626 / EXPERIMENTAL STATION</p><h1>'+html(config.title)+'</h1><p class="oc-subtitle">Operator: '+(role==='admin'?'Director rehearsal':'Bunny')+'</p></div><div class="oc-count"><span>DISCOVERIES</span><strong>'+found.size+' <small>/ '+config.endings.length+'</small></strong><progress max="'+config.endings.length+'" value="'+found.size+'" aria-label="Total discoveries"></progress></div></div><div data-oc-stage-slot></div>'+tabNav+'<div class="oc-workbench"><aside class="oc-sidebar"><div class="oc-monitor '+(e?'oc-ending':'')+'" id="oc-monitor"><span class="oc-led"></span><p class="oc-label">'+(e?'OUTCOME '+String(foundIndex).padStart(3,'0'):'FEDERATION STATUS MONITOR')+'</p>'+outcomeArt+'<h2 tabindex="-1">'+html(e?e.title:state.open?'Maintenance mode':'System nominal')+'</h2><p role="status">'+html(e?e.text:state.message||config.intro)+'</p>'+(e?'<div class="oc-actions">'+button('Reset & discover again','reset','', 'oc-primary')+(e.final?button('Continue anniversary story','finish'):'')+'</div>':'')+'</div><div class="oc-side-info"><div><span>TOOL</span><b>'+ (state.tool?'ACQUIRED':'NOT FOUND')+'</b></div><div><span>SERVICE BAY</span><b>'+(state.open?'OPEN':'SEALED')+'</b></div><div><span>FINAL LOCK</span><b>'+completionCount(found,config)+'/625</b></div></div><div class="oc-actions oc-desktop-tools">'+button('Reset panel','reset')+button(muted?'Sound off':'Sound on','mute')+button('Read monitor','read-monitor')+button('Return to story','exit')+'</div><p class="oc-sync">'+html(cloudStatus)+' Reset keeps your discoveries.</p></aside><div class="oc-main-panel">'+(tab==='archive'?archive():tab==='memories'?memoryDossier():equipment)+'</div></div><nav class="oc-mobile-tools" aria-label="Quick controls">'+button('Monitor','jump-monitor')+button('Reset','reset')+button(muted?'Sound off':'Sound on','mute')+button('Read','read-monitor')+button('Exit','exit')+'</nav></section></main>';
  const slot=host.querySelector('[data-oc-stage-slot]');
  if(!stageRoot){stageRoot=document.createElement('section');stageRoot.className='oc-physical-stage';stageRoot.setAttribute('aria-label','Interactive 3D control room');slot.append(stageRoot);stage=mountPhysicalStage(stageRoot,(a,v)=>{act(a,v);if(a.startsWith('tab-')&&!state.ending)host.querySelector('.oc-tabs')?.scrollIntoView({block:'start'});});stageRoot.insertAdjacentHTML('beforeend',narratorMarkup('data-oc').replace('data-oc="listen"','data-oc="read-monitor"')+'<div class="oc-personal-voice"><button type="button" class="oc-button" data-oc="director-welcome">♡ Message from Wyatt</button><button type="button" class="oc-button oc-primary" data-oc="director-final" hidden>♡ Listen to the final message</button></div>');}else{slot.append(stageRoot);}
  stage?.update({ending:e,category:e?categoryOf(e):'',number:foundIndex,message:state.message||config.intro,tool:state.tool,open:state.open,redCount:state.counts.red||0,tab,code:state.code,dial:state.dial,sequence:state.sequence,inspectOpen,muted,found:found.size,total:config.endings.length,labs:config.controls.filter(c=>c.kind==='selector'),panels:state.panels,decoration:config.decoration,completed:completionCount(found,config)});
  updateNarratorUI(host,narrator.snapshot);const voiceFinal=stageRoot?.querySelector('[data-oc="director-final"]');if(voiceFinal)voiceFinal.hidden=!e?.final;
  if(stageHadFocus&&focused?.isConnected)focused.focus({preventScroll:true});
  if(focusAttrs.length){const replacement=[...host.querySelectorAll('button,select')].find(el=>focusAttrs.every(([k,v])=>el.getAttribute(k)===v));replacement?.focus({preventScroll:true});}

 }
 function resolve(action){const e=config.endings.find(e=>endingMatch(e,state,action,found,config));if(!e)return false;if(e.final){unlockFinal(e);return true;}state.ending=e;found.add(e.id);saveLocal();clearTimeout(timer);render();showMonitor();narrate(e.text);syncDiscoveries().then(()=>{if(active)render()}).catch(()=>{if(active)render()});return true;}
 function arm(){clearTimeout(timer);if(state.ending||tab==='archive'||tab==='memories')return;const wait=config.endings.find(e=>e.condition.type==='idle')?.condition.value;if(!wait)return;timer=setTimeout(()=>{if(active&&!state.ending){state.idle=wait;resolve('idle')}},wait*1000);}
 function showMonitor(){const monitor=host.querySelector('#oc-monitor');monitor?.querySelector('h2')?.focus({preventScroll:true});(stageRoot||monitor)?.scrollIntoView({block:'start',behavior:'instant'});}
 function reset(){stopSpeech();state=freshPanel();tab='front';inspectOpen=false;render();arm();}
 function click(ev){const b=ev.target.closest('[data-oc]');if(b)act(b.dataset.oc,b.dataset.value);}
 function act(a,v){
  if(finalBusy&&a!=='exit')return;
  if(a==='stage-activity'){if(!state.ending)arm();return;}
  if(a==='toggle-inspect'){inspectOpen=!inspectOpen;render();arm();if(inspectOpen)host.querySelector('.oc-tabs')?.scrollIntoView({block:'start'});return;}
  if(a.startsWith('tab-')){tab=a.slice(4);inspectOpen=true;render();arm();host.querySelector('.oc-tabs')?.scrollIntoView({block:'start'});return;}
  if(a==='jump-monitor'){showMonitor();return;}
  if(a==='read-monitor'){narrator.configure({enabled:true});narrate(state.ending?.text||state.message||config.intro,true);return;}
  if(a==='voice'){narrator.configure({enabled:!narrator.settings.enabled});return;}
  if(a==='voice-pause'){narrator.togglePause();return;}
  if(a==='voice-stop'){narrator.stop();return;}
  if(a==='voice-test'){narrator.recordedTest();return;}
  if(a==='director-memory'){const n=Number(v);const slot=directorMemorySlot(n);if(slot&&completionCount(found,config)>=n)playDirectorAudio(client,narrator,slot);return;}
  if(a==='director-welcome'){playDirectorAudio(client,narrator,'welcome');return;}
  if(a==='director-final'){if(state.ending?.final)playDirectorAudio(client,narrator,'final');return;}
  if(a==='finish'&&!state.ending?.final)return;
  if(a==='exit'||a==='finish'){destroy();(a==='finish'?onFinish:onExit)();return}
  if(a==='mute'){muted=!muted;if(muted)stopSpeech();render();return}
  if(a==='archive-prev'||a==='archive-next'){archivePage=Math.max(0,archivePage+(a==='archive-next'?1:-1));render();if(!state.ending)arm();return}
  if(a==='hint'){hintShown=!hintShown;render();if(!state.ending)arm();return}
  if(a==='reset'){reset();showMonitor();return}if(state.ending)return;
  if(a.startsWith('panel-cycle:')){if(!state.open)return;const panel=config.controls.find(c=>c.kind==='selector'&&c.id===a.slice(12));const [index,direction]=String(v).split(':').map(Number);const next=cycleExperimentValue(panel,state.panels[panel?.id],index,direction);if(next){state.panels[panel.id]=next;beep();render();arm();}return;}
  if(a.startsWith('commit:')&&!state.open)return;
  beep(['red','drawer','screw','key'].includes(a)?'switch':'click');state.counts[a]=(state.counts[a]||0)+1;state.idle=0;
  if(a==='drawer')state.tool=true;if(a==='screw'&&state.tool){state.open=true;tab='service';}
  if(a==='digit')state.code=(state.code.length>=4?'':state.code)+v;
  if(a==='clear')state.code='';
  if(a==='dial')state.dial=(state.dial+Number(v)+1000)%1000;
  if(a==='wire')state.sequence=[...state.sequence,v].slice(-3);
  if(resolve(a))return;
  state.message=config.messages[a]||config.messages[a==='submit'?'keypad':a==='tune'?'dial':'']||state.message;
  if(a==='key'&&!finalReady(found,config))state.message='Ending #626 is locked: '+(625-completionCount(found,config))+' other endings remain.';
  if(a==='submit')state.code='';
  render();arm();
 }
 function change(ev){if(ev.target.matches('[data-narrator-setting]')){narratorSetting(narrator,ev.target);return;}if(ev.target.matches('[data-oc-panel]')){if(state.ending)return;const panel=config.controls.find(p=>p.id===ev.target.dataset.ocPanel&&p.kind==='selector');const i=Number(ev.target.dataset.ocIndex);if(!panel?.groups[i]?.options.includes(ev.target.value))return;const values=state.panels[panel.id]??panel.groups.map(g=>g.options[0]);values[i]=ev.target.value;state.panels[panel.id]=values;arm();return;}if(ev.target.matches('[data-oc-filter]')){archiveFilter=ev.target.value;archivePage=0;render();if(!state.ending)arm();}else if(ev.target.matches('[data-oc-hint]')){hintId=ev.target.value;hintShown=false;render();if(!state.ending)arm();}}
 function destroy(){active=false;stage?.destroy();stage=null;stageRoot=null;clearTimeout(timer);if(sharedNarrator)stopSpeech();else narrator.destroy();audio?.close().catch(()=>{});host.removeEventListener('click',click);host.removeEventListener('change',change)}
 host.addEventListener('click',click);host.addEventListener('change',change);reset();syncDiscoveries().then(()=>{if(active)render()}).catch(()=>{if(active)render()});return destroy;
}
