import {html} from './ui.js';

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
export function mountConsole(host,{config,header,role,client,onExit,onFinish}){
 const key='ohana-secret-console-v1-'+role;
 const found=new Set();try{for(const id of JSON.parse(localStorage.getItem(key)||'[]'))if(config.endings.some(e=>e.id===id&&!e.final))found.add(id)}catch{}
 let state=freshPanel(),active=true,timer=null,muted=false,archiveFilter='all',archivePage=0,hintId='',hintShown=false;
 const synced=new Set(),validIds=new Set(config.endings.filter(e=>!e.final).map(e=>e.id));let loadedCloud=false;
 let audio,viewer=null,syncQueue=Promise.resolve(),finalBusy=false,cloudStatus='Connecting to discovery archive…';
 const saveLocal=()=>{try{localStorage.setItem(key,JSON.stringify([...found]))}catch{}};
 async function account(){if(viewer)return viewer;const {data,error}=await client.auth.getSession();if(error||!data?.session?.user?.id)throw error||Error('Sign in again.');return viewer=data.session.user.id;}
 function syncDiscoveries(){const task=async()=>{const uid=await account();if(!loadedCloud){const {data,error}=await client.from('ohana_console_discoveries').select('ending_id').eq('viewer',uid);if(error)throw error;for(const row of data||[])if(validIds.has(row.ending_id)){found.add(row.ending_id);synced.add(row.ending_id);}loadedCloud=true;}const ids=[...found].filter(id=>validIds.has(id)&&!synced.has(id));if(ids.length){const {error}=await client.from('ohana_console_discoveries').upsert(ids.map(ending_id=>({viewer:uid,ending_id})),{onConflict:'viewer,ending_id',ignoreDuplicates:true});if(error)throw error;for(const id of ids)synced.add(id);}if(finalReady(found,config)){try{if(localStorage.getItem(key+'-626-complete')==='yes')found.add(config.endings.find(e=>e.final).id)}catch{}}saveLocal();cloudStatus='Discoveries synced to your account.';};syncQueue=syncQueue.catch(()=>{}).then(task).catch(err=>{cloudStatus='Cloud sync unavailable; local discoveries kept. Retry when connected.';throw err});return syncQueue;}
 async function unlockFinal(e){if(finalBusy)return;finalBusy=true;clearTimeout(timer);state.message='Verifying all 625 discoveries with the archive…';render();try{await syncDiscoveries();const uid=await account();const {data,error}=await client.from('ohana_console_finale').select('content').eq('viewer',uid).maybeSingle();if(error||!data?.content)throw error||Error('Still sealed');if(!active)return;state.ending={...e,...data.content};found.add(e.id);try{localStorage.setItem(key+'-626-complete','yes')}catch{}saveLocal();render();narrate(state.ending.text);}catch{if(active){state.message='Final transmission still sealed. Reconnect and try the key again.';render();}}finally{finalBusy=false;}}
 const stopSpeech=()=>{if('speechSynthesis' in window)window.speechSynthesis.cancel()};
 const narrate=line=>{if(muted||!('speechSynthesis' in window))return;stopSpeech();const u=new SpeechSynthesisUtterance(line);u.lang='en-GB';u.rate=.92;const v=window.speechSynthesis.getVoices().find(v=>v.lang==='en-GB');if(v)u.voice=v;window.speechSynthesis.speak(u)};
 const beep=()=>{if(muted)return;try{const C=window.AudioContext||window.webkitAudioContext;audio??=new C();audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=440+Math.random()*180;g.gain.setValueAtTime(.035,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.12);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+.13)}catch{}};
 const button=(label,action,extra='',cls='')=>'<button type="button" class="oc-button '+cls+'" data-oc="'+html(action)+'" '+extra+'>'+html(label)+'</button>';
 const control=c=>{
  if(c.requires&&!state[c.requires])return '';
  const title='<span class="oc-label">'+html(c.label)+'</span>';
  if(c.kind==='red')return '<section class="oc-module oc-red">'+title+button('●',c.id,'aria-label="'+html(c.label)+'"','oc-danger')+'</section>';
  if(c.kind==='keypad')return '<section class="oc-module">'+title+'<output class="oc-digits" aria-label="Entered code">'+html(state.code.padEnd(4,'–'))+'</output><div class="oc-pad">'+[1,2,3,4,5,6,7,8,9,'CLR',0,'↵'].map(n=>button(String(n),n==='CLR'?'clear':n==='↵'?'submit':'digit','data-value="'+html(n)+'"')).join('')+'</div></section>';
  if(c.kind==='dial')return '<section class="oc-module">'+title+'<output class="oc-digits">'+String(state.dial).padStart(3,'0')+'</output><div class="oc-pad">'+[100,10,1].map(n=>button('+'+n,'dial','data-value="'+n+'"')).join('')+[100,10,1].map(n=>button('−'+n,'dial','data-value="-'+n+'"')).join('')+'</div>'+button('Tune signal','tune')+'</section>';
  if(c.kind==='wire')return '<section class="oc-module">'+title+'<p class="oc-digits">'+html(state.sequence.join(' / ')||'– – –')+'</p><div class="oc-wires">'+['gold','blue','green','pink'].map(n=>button(n,'wire','data-value="'+n+'"','oc-wire oc-'+n)).join('')+'</div></section>';
  if(c.kind==='selector'){const values=state.panels[c.id]??c.groups.map(g=>g.options[0]);return '<section class="oc-module"><span class="oc-label">'+html(c.label)+'</span>'+c.groups.map((g,i)=>'<label style="font-size:12px">'+html(g.label)+'<select class="oc-button" style="display:block;width:100%;margin-top:4px" data-oc-panel="'+html(c.id)+'" data-oc-index="'+i+'">'+g.options.map(o=>'<option value="'+html(o)+'" '+(values[i]===o?'selected':'')+'>'+html(o)+'</option>').join('')+'</select></label>').join('')+button(c.submit||'Activate','commit:'+c.id)+'</section>';}
  if(c.kind==='key')return '<section class="oc-module">'+title+'<p class="oc-digits">'+completionCount(found,config)+' / 625</p><p class="ev-small">'+(finalReady(found,config)?'All discoveries complete. Final transmission ready.':'ENDING #626 SEALED · '+(625-completionCount(found,config))+' discoveries remaining')+'</p>'+button(finalReady(found,config)?'Unlock ending #626':'Check final lock',c.id)+'</section>';
  return '<section class="oc-module oc-small">'+button(c.label,c.id,'',c.kind==='screw'?'oc-screw':'')+'</section>';
 };
 const categoryOf=item=>item.category||({idle:'Patience',count:'Interactions',code:'Keypad',dial:'Radio',sequence:'Matrix',key:'Finale'}[item.condition.type]||'Other');
 const categories=[...new Set(config.endings.map(categoryOf))];
 const getHint=item=>item?.hint||({idle:'Sometimes the best action is no action.',count:'Try interacting with ordinary objects more than once.',code:'Inspect the engraved plate and look for meaningful numbers.',dial:'Inspect the maintenance notes for unusual frequencies.',sequence:'Inspect the notes and experiment with the signal colors.',key:'Discover all 625 other endings, then turn the emergency key.'}[item?.condition.type]||'Explore the equipment.');
 function archive(){const indexed=config.endings.map((item,i)=>({item,i}));const available=indexed.filter(({item})=>!found.has(item.id));const selected=available.find(({item})=>item.id===hintId)||available[0];hintId=selected?.item.id||'';const filtered=indexed.filter(({item})=>archiveFilter==='all'||(archiveFilter==='new'?!found.has(item.id):archiveFilter==='found'?found.has(item.id):categoryOf(item)===archiveFilter));const pageSize=40,pages=Math.max(1,Math.ceil(filtered.length/pageSize));archivePage=Math.min(archivePage,pages-1);const shown=filtered.slice(archivePage*pageSize,(archivePage+1)*pageSize);const options=[['all','All endings'],['new','Undiscovered'],['found','Discovered'],...categories.map(c=>[c,c])];return '<section class="oc-journal"><h2>Discovery archive</h2><progress max="'+config.endings.length+'" value="'+found.size+'" style="width:100%;accent-color:#b5ffc9" aria-label="Ending progress"></progress><div class="oc-actions" style="margin-top:12px"><label>Filter <select class="oc-button" data-oc-filter>'+options.map(([id,label])=>'<option value="'+html(id)+'" '+(archiveFilter===id?'selected':'')+'>'+html(label)+'</option>').join('')+'</select></label></div><div class="oc-archive">'+shown.map(({item,i})=>'<span class="'+(found.has(item.id)?'oc-found':'')+'" title="'+html(found.has(item.id)?item.title:'Undiscovered · '+categoryOf(item))+'">'+html(found.has(item.id)?item.title:'?? '+String(i+1).padStart(3,'0')+' · '+categoryOf(item))+'</span>').join('')+'</div><div class="oc-actions">'+(archivePage>0?button('Previous page','archive-prev'):'')+'<span class="oc-label">Page '+(archivePage+1)+' / '+pages+'</span>'+(archivePage+1<pages?button('Next page','archive-next'):'')+'</div>'+(!available.length?'<p>Every ending discovered!</p>':'<div class="oc-module"><span class="oc-label">Optional clue terminal</span><label>Undiscovered ending <select class="oc-button" data-oc-hint>'+available.map(({item,i})=>'<option value="'+html(item.id)+'" '+(hintId===item.id?'selected':'')+'>#'+String(i+1).padStart(3,'0')+' · '+html(categoryOf(item))+'</option>').join('')+'</select></label>'+button(hintShown?'Hide clue':'Reveal optional clue','hint')+(hintShown?'<p role="status">'+html(getHint(selected.item))+'</p>':'')+'</div>')+'</section>';}
 function render(){
  if(!active)return;
  const e=state.ending;
  host.innerHTML='<main class="ev ev-command">'+header()+'<section class="oc-room"><div class="oc-top"><div><p class="ev-small ev-purple">OHANA • CLASSIFIED CONTROL ROOM</p><h1>'+html(config.title)+'</h1></div><span class="oc-count">'+found.size+' / '+config.endings.length+' discoveries</span></div><div class="oc-monitor '+(e?'oc-ending':'')+'"><span class="oc-led"></span><p class="oc-label">'+(e?'OUTCOME RECORDED':'FEDERATION STATUS MONITOR')+'</p><h2>'+html(e?e.title:state.open?'Maintenance mode':'System nominal')+'</h2><p role="status">'+html(e?e.text:state.message||config.intro)+'</p>'+(e?'<div class="oc-actions">'+button('Reset console','reset')+(e.final?button('Continue anniversary story','finish'):'')+'</div>':'')+'</div><div class="oc-console" '+(e?'inert':'')+'>'+config.controls.map(control).join('')+'</div>'+archive()+'<div class="oc-actions">'+button('Reset panel','reset')+button(muted?'Sound off':'Sound on','mute')+button('Return to story','exit')+'</div><p class="ev-small">'+html(cloudStatus)+' Reset keeps your discovered endings.</p></section></main>';
 }
 function resolve(action){const e=config.endings.find(e=>endingMatch(e,state,action,found,config));if(!e)return false;if(e.final){unlockFinal(e);return true;}state.ending=e;found.add(e.id);saveLocal();clearTimeout(timer);render();narrate(e.text);syncDiscoveries().then(()=>{if(active)render()}).catch(()=>{if(active)render()});return true;}
 function arm(){clearTimeout(timer);if(state.ending)return;const wait=config.endings.find(e=>e.condition.type==='idle')?.condition.value;if(!wait)return;timer=setTimeout(()=>{if(active&&!state.ending){state.idle=wait;resolve('idle')}},wait*1000);}
 function reset(){stopSpeech();state=freshPanel();render();arm();}
 function click(ev){const b=ev.target.closest('[data-oc]');if(!b)return;const a=b.dataset.oc,v=b.dataset.value;
  if(finalBusy&&a!=='exit')return;
  if(a==='exit'||a==='finish'){destroy();(a==='finish'?onFinish:onExit)();return}
  if(a==='mute'){muted=!muted;if(muted)stopSpeech();render();return}
  if(a==='archive-prev'||a==='archive-next'){archivePage=Math.max(0,archivePage+(a==='archive-next'?1:-1));render();if(!state.ending)arm();return}
  if(a==='hint'){hintShown=!hintShown;render();if(!state.ending)arm();return}
  if(a==='reset'){reset();return}if(state.ending)return;
  beep();state.counts[a]=(state.counts[a]||0)+1;state.idle=0;
  if(a==='drawer')state.tool=true;if(a==='screw'&&state.tool)state.open=true;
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
 function change(ev){if(ev.target.matches('[data-oc-panel]')){if(state.ending)return;const panel=config.controls.find(p=>p.id===ev.target.dataset.ocPanel&&p.kind==='selector');const i=Number(ev.target.dataset.ocIndex);if(!panel?.groups[i]?.options.includes(ev.target.value))return;const values=state.panels[panel.id]??panel.groups.map(g=>g.options[0]);values[i]=ev.target.value;state.panels[panel.id]=values;arm();return;}if(ev.target.matches('[data-oc-filter]')){archiveFilter=ev.target.value;archivePage=0;render();if(!state.ending)arm();}else if(ev.target.matches('[data-oc-hint]')){hintId=ev.target.value;hintShown=false;render();if(!state.ending)arm();}}
 function destroy(){active=false;clearTimeout(timer);stopSpeech();audio?.close().catch(()=>{});host.removeEventListener('click',click);host.removeEventListener('change',change)}
 host.addEventListener('click',click);host.addEventListener('change',change);reset();syncDiscoveries().then(()=>{if(active)render()}).catch(()=>{if(active)render()});return destroy;
}
