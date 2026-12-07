import {html} from './ui.js';

export function freshPanel(){return {counts:{},tool:false,open:false,code:'',dial:0,sequence:[],message:'',ending:null};}
export function endingMatch(rule,state,action,found,config){
 const c=rule.condition;
 if(rule.final)return action==='key'&&config.endings.filter(e=>e.seal).every(e=>found.has(e.id));
 if(c.type==='idle')return action==='idle'&&state.idle>=c.value;
 if(c.type==='count')return action===c.id&&state.counts[c.id]>=c.value;
 if(c.type==='code')return action==='submit'&&state.code===c.value;
 if(c.type==='dial')return action==='tune'&&state.dial===c.value;
 if(c.type==='sequence')return action==='wire'&&state.sequence.join(',')===c.value.join(',');
 return false;
}
export function mountConsole(host,{config,header,role,onExit,onFinish}){
 const key='ohana-secret-console-v1-'+role;
 const found=new Set();try{for(const id of JSON.parse(localStorage.getItem(key)||'[]'))if(config.endings.some(e=>e.id===id))found.add(id)}catch{}
 let state=freshPanel(),active=true,timer=null,muted=false;
 let audio;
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
  if(c.kind==='key')return '<section class="oc-module">'+title+'<p class="oc-digits">'+config.endings.filter(e=>e.seal&&found.has(e.id)).length+' / '+config.endings.filter(e=>e.seal).length+'</p>'+button('Turn key',c.id)+'</section>';
  return '<section class="oc-module oc-small">'+button(c.label,c.id,'',c.kind==='screw'?'oc-screw':'')+'</section>';
 };
 function render(){
  if(!active)return;
  const e=state.ending;
  host.innerHTML='<main class="ev ev-command">'+header()+'<section class="oc-room"><div class="oc-top"><div><p class="ev-small ev-purple">OHANA • CLASSIFIED CONTROL ROOM</p><h1>'+html(config.title)+'</h1></div><span class="oc-count">'+found.size+' / '+config.endings.length+' discoveries</span></div><div class="oc-monitor '+(e?'oc-ending':'')+'"><span class="oc-led"></span><p class="oc-label">'+(e?'OUTCOME RECORDED':'FEDERATION STATUS MONITOR')+'</p><h2>'+html(e?e.title:state.open?'Maintenance mode':'System nominal')+'</h2><p role="status">'+html(e?e.text:state.message||config.intro)+'</p>'+(e?'<div class="oc-actions">'+button('Reset console','reset')+(e.final?button('Continue anniversary story','finish'):'')+'</div>':'')+'</div><div class="oc-console" '+(e?'inert':'')+'>'+config.controls.map(control).join('')+'</div><section class="oc-journal"><h2>Discovery archive</h2><div class="oc-archive">'+config.endings.map((item,i)=>'<span class="'+(found.has(item.id)?'oc-found':'')+'" title="'+html(found.has(item.id)?item.title:'Undiscovered')+'">'+html(found.has(item.id)?item.title:'?? '+String(i+1).padStart(2,'0'))+'</span>').join('')+'</div></section><div class="oc-actions">'+button('Reset panel','reset')+button(muted?'Sound off':'Sound on','mute')+button('Return to story','exit')+'</div><p class="ev-small">Discoveries are saved on this device. Reset keeps your discovered endings.</p></section></main>';
 }
 function resolve(action){const e=config.endings.find(e=>endingMatch(e,state,action,found,config));if(!e)return false;state.ending=e;found.add(e.id);try{localStorage.setItem(key,JSON.stringify([...found]))}catch{};clearTimeout(timer);render();narrate(e.text);return true;}
 function arm(){clearTimeout(timer);if(state.ending)return;const wait=config.endings.find(e=>e.condition.type==='idle')?.condition.value;if(!wait)return;timer=setTimeout(()=>{if(active&&!state.ending){state.idle=wait;resolve('idle')}},wait*1000);}
 function reset(){stopSpeech();state=freshPanel();render();arm();}
 function click(ev){const b=ev.target.closest('[data-oc]');if(!b)return;const a=b.dataset.oc,v=b.dataset.value;
  if(a==='exit'||a==='finish'){destroy();(a==='finish'?onFinish:onExit)();return}
  if(a==='mute'){muted=!muted;if(muted)stopSpeech();render();return}
  if(a==='reset'){reset();return}if(state.ending)return;
  beep();state.counts[a]=(state.counts[a]||0)+1;state.idle=0;
  if(a==='drawer')state.tool=true;if(a==='screw'&&state.tool)state.open=true;
  if(a==='digit')state.code=(state.code.length>=4?'':state.code)+v;
  if(a==='clear')state.code='';
  if(a==='dial')state.dial=(state.dial+Number(v)+1000)%1000;
  if(a==='wire')state.sequence=[...state.sequence,v].slice(-3);
  if(resolve(a))return;
  state.message=config.messages[a]||config.messages[a==='submit'?'keypad':a==='tune'?'dial':'']||state.message;
  if(a==='submit')state.code='';
  render();arm();
 }
 function destroy(){active=false;clearTimeout(timer);stopSpeech();audio?.close().catch(()=>{});host.removeEventListener('click',click)}
 host.addEventListener('click',click);reset();return destroy;
}
