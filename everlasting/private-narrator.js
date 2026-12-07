import {voiceFiles} from './voice-ready.js?v=george-complete-1';
// Shared private narration engine. No private text is transmitted to an external TTS API.
// Browser voices marked non-local may use a network service; prefer verified local voices.
export const SAMPLE_LINE='The narrator has been given a microphone. This was a mistake.';
export const SAMPLE_FILE='reaction-2576db07667c00991ec1.mp3';

// Reuse original, already recorded George reactions when a device has no UK speech voice.
// These are commentary, not a substitute for the full private caption.
const georgeReactions={
 story:'A fascinating decision. I shall pretend I expected it.',
 keypad:'Correct! Finally, a question about my qualifications.',
 radio:'Space traffic control. You could not just wave, could you?',
 matrix:'Congratulations. You have discovered a button that does absolutely nothing with tremendous confidence.',
 constellation:'Stars. Beautiful. Someone cue the affordable orchestra.',
 portal:'The hill! My wind machine lives to see another day.',
 time:'Rewind? I can barely remember the current act.',
 command:'Customer service. A devastating promotion.',
 patience:'Still deciding? Wonderful. I shall simply stand here, narrating the passage of time.',
 memory:'No more jokes for a moment. This part matters.',
 general:'I thought we had established a boundary.'
};
export function georgeReactionFile(category='story'){
 const c=String(category).toLowerCase();
 const k=c.includes('personal')||c.includes('final')?'memory':c.includes('keypad')?'keypad':c.includes('radio')||c.includes('frequency')?'radio':c.includes('matrix')||c.includes('wire')?'matrix':c.includes('constellation')?'constellation':c.includes('portal')?'portal':c.includes('time')||c.includes('chronology')?'time':c.includes('command')?'command':c.includes('patience')?'patience':c==='story'?'story':'general';
 return voiceFiles[georgeReactions[k]]||SAMPLE_FILE;
}

export function chooseBritishVoice(voices=[],allowNetwork=false){
 const eligible=voices.filter(v=>/^en[-_]GB$/i.test(v.lang||'')&&(allowNetwork||v.localService===true));
 const score=v=>(v.localService?100:0)+(/\bgeorge\b/i.test(v.name)?60:0)+(/daniel|ryan|oliver|arthur|guy|\bmale\b/i.test(v.name)?35:0)+(/natural|enhanced|premium|neural/i.test(v.name)?25:0)+(v.default?1:0);
 return [...eligible].sort((a,b)=>score(b)-score(a)||String(a.name).localeCompare(String(b.name)))[0]||null;
}
export function splitNarration(text,max=200){
 const words=String(text??'').trim().split(/\s+/).filter(Boolean),chunks=[];let current='';
 for(const word of words){if(current&&current.length+word.length+1>max){chunks.push(current);current='';}if(word.length>max){if(current){chunks.push(current);current='';}for(let i=0;i<word.length;i+=max)chunks.push(word.slice(i,i+max));}else current+=(current?' ':'')+word;}if(current)chunks.push(current);return chunks;
}
export function voiceSettings(storage){
 try{const v=JSON.parse(storage?.getItem('ohana-narrator-settings-v1')||'{}');return {enabled:v.enabled!==false,rate:[.82,.92,1.05].includes(v.rate)?v.rate:.92,volume:Number.isFinite(v.volume)?Math.max(0,Math.min(1,v.volume)):1,network:v.network===true};}catch{return {enabled:true,rate:.92,volume:1,network:false};}
}
// Original comic delivery: dry understatement, dramatic questions and mock outrage.
export function comicDelivery(text,rate=.92,index=0){
 const line=String(text).trim();
 if(/^(oh\b|well\b|good grief\b|right\b|of course\b|brilliant\b|excellent\b|congratulations\b)/i.test(line))return {rate:rate*.9,pitch:1.08};
 if(/\?$/.test(line))return {rate:rate*.94,pitch:1.12};
 if(/!$/.test(line))return {rate:Math.min(1.18,rate*1.08),pitch:1.06};
 if(/\b(apparently|obviously|naturally|technically|paperwork|complaint|budget|contract|mistake|ridiculous|unfortunately)\b/i.test(line))return {rate:rate*.89,pitch:.89};
 return {rate:rate*(index%3===2?.93:1),pitch:index%3===2?.92:.97};
}
const reactionAlternates={
 story:['A fascinating decision. I shall pretend I expected it.','Oh! You listened. I was not emotionally prepared for that.','Extra content? I was told this was a short film.','I have been fired by the protagonist. A career milestone.'],
 matrix:['Congratulations. You have discovered a button that does absolutely nothing with tremendous confidence.','I thought we had established a boundary.','The button has requested a holiday.','Please allow the button to enjoy its retirement.'],
 general:['I thought we had established a boundary.','Oh! You listened. I was not emotionally prepared for that.','You have filed a complaint about the narrator with the narrator. Brilliant.','My new boss is a fish.'],
 patience:['Still deciding? Wonderful. I shall simply stand here, narrating the passage of time.','The button has requested a holiday.'],
 command:['Customer service. A devastating promotion.','You paid nothing. I shall refund you precisely that.','I have been fired by the protagonist. A career milestone.']
};
export class PrivateNarrator{
 constructor({win=globalThis.window,storage,onStatus=()=>{}}={}){
  this.win=win;this.synth=win?.speechSynthesis;this.settings=voiceSettings(storage);this.storage=storage;this.onStatus=onStatus;this.serial=0;this.state='ready';this.detail='Tap Listen to start narration.';this.last='';this.current=null;this.audio=null;this.reactionCounts=new Map();
  this.changed=()=>this.refresh();this.synth?.addEventListener?.('voiceschanged',this.changed);this.refresh();
 }
 get voice(){return chooseBritishVoice(this.synth?.getVoices?.()||[],this.settings.network);}
 get snapshot(){const v=this.voice;return {state:this.state,detail:this.detail,voice:v?.name||'',local:v?.localService===true,available:Boolean(this.synth&&this.win?.SpeechSynthesisUtterance),...this.settings};}
 report(state,detail){this.state=state;this.detail=detail;this.onStatus(this.snapshot);}
 refresh(){if(['ready','unavailable','muted'].includes(this.state)){const v=this.voice;this.report(!this.settings.enabled?'muted':v?'ready':'unavailable',!this.settings.enabled?'Narration off. Captions remain available.':v?'Ready: '+v.name+' · British English':'No eligible British voice yet. Try the recorded George test, or enable network voices.');}else this.onStatus(this.snapshot);}
 configure(patch){this.settings={...this.settings,...patch};if(this.audio){this.audio.volume=this.settings.volume;this.audio.playbackRate=this.settings.rate;}try{this.storage?.setItem('ohana-narrator-settings-v1',JSON.stringify(this.settings));}catch{}if(!this.settings.enabled)this.stop('muted','Narration off. Captions remain available.');else if(!['playing','paused','loading'].includes(this.state))this.refresh();else this.onStatus(this.snapshot);}
 stop(state='ready',detail='Narration stopped.'){this.serial++;clearTimeout(this.watchdog);this.watchdog=null;this.current=null;const a=this.audio;this.audio=null;if(a){a.pause();a.removeAttribute('src');a.load();}this.synth?.cancel?.();this.report(state,detail);}
 speak(text,{force=false,reaction=null}={}){
  const line=String(text??'').trim();if(!line)return false;this.last=line;if(!this.settings.enabled&&!force)return false;
  if(this.win?.Audio&&Object.hasOwn(voiceFiles,line))return this.playRecording(new URL('./world-assets/narration/'+voiceFiles[line],import.meta.url).href,'George · full recorded line');
  this.stop();const voice=this.voice;if(!voice||!this.win?.SpeechSynthesisUtterance){if(reaction!==null&&this.win?.Audio)return this.react(reaction);this.report('unavailable','British voice unavailable. Captions are ready; try the recorded test or voice settings.');return false;}
  const token=this.serial, comedic=reaction!==null&&!/personal|final|memory/i.test(String(reaction)), chunks=comedic?line.split(/(?<=[.!?])\s+/).flatMap(part=>splitNarration(part)):splitNarration(line);let i=0;
  const next=()=>{if(token!==this.serial)return;clearTimeout(this.watchdog);if(i>=chunks.length){this.current=null;this.report('ready','Narration complete.');return;}
   const u=new this.win.SpeechSynthesisUtterance(chunks[i++]);this.current=u;u.lang='en-GB';u.voice=voice;const delivery=comedic?comicDelivery(u.text,this.settings.rate,i-1):{rate:this.settings.rate,pitch:1};u.rate=delivery.rate;u.volume=this.settings.volume;u.pitch=delivery.pitch;
   const fail=reason=>{if(token!==this.serial||this.current!==u)return;if(reaction!==null&&this.win?.Audio){this.react(reaction);return;}this.stop('error',reason);};
   u.onstart=()=>{if(token!==this.serial||this.current!==u)return;clearTimeout(this.watchdog);this.report('playing','Speaking · '+voice.name);this.watchdog=setTimeout(()=>fail('Narration stalled. Tap Listen to retry.'),Math.max(35000,u.text.length*400));};
   u.onend=()=>{if(token===this.serial&&this.current===u)next();};u.onerror=ev=>fail(ev?.error==='not-allowed'?'Audio blocked. Tap Listen to enable it.':'Narration could not play. Tap Listen to retry.');
   this.report('loading','Starting British narrator…');this.watchdog=setTimeout(()=>fail('Voice did not start. Tap Listen to retry.'),8000);
   try{this.synth.resume?.();this.synth.speak(u);}catch{fail('Speech unavailable. Captions remain available.');}
  };next();return true;
 }
 react(category='story'){
  const key=String(category).toLowerCase(),base=georgeReactionFile(key);
  const group=Object.hasOwn(reactionAlternates,key)?key:base===georgeReactionFile('general')?'general':null;
  const count=this.reactionCounts.get(key)||0;this.reactionCounts.set(key,count+1);
  const alternates=group?reactionAlternates[group].map(line=>voiceFiles[line]).filter(Boolean):[];
  const file=count&&alternates.length?alternates[count%alternates.length]:base;
  return this.playRecording(new URL('./world-assets/narration/'+file,import.meta.url).href,'George reaction · read the full caption');
 }
 recordedTest(){return this.playRecording(new URL('./world-assets/narration/'+SAMPLE_FILE,import.meta.url).href,'recorded AI voice · George');}
 playRecording(url,label='recorded message'){
  this.stop();if(!this.win?.Audio){this.report('unavailable','Recorded audio unavailable.');return false;}const token=this.serial,a=new this.win.Audio(url);this.audio=a;a.volume=this.settings.volume;a.playbackRate=this.settings.rate;a.preload='auto';const fail=()=>{if(token===this.serial&&this.audio===a)this.stop('error','Recorded audio blocked or unavailable. Tap Listen again.');};
  a.addEventListener('playing',()=>{if(token===this.serial){clearTimeout(this.watchdog);this.report('playing','Playing '+label);}});a.addEventListener('ended',()=>{if(token===this.serial){clearTimeout(this.watchdog);this.audio=null;this.report('ready',label.includes('George reaction')?'George reaction completed. Full caption remains available.':label.includes('full recorded line')?'George narration completed.':label.includes('George')?'Recorded George test completed.':'Personal message completed.');}},{once:true});a.addEventListener('error',fail,{once:true});this.report('loading','Loading '+label+'…');this.watchdog=setTimeout(fail,10000);const blocked=err=>{if(token!==this.serial||this.audio!==a)return;if(err?.name==='NotAllowedError'){clearTimeout(this.watchdog);this.report('blocked','Audio needs a tap. Press Resume audio.');}else fail();};try{Promise.resolve(a.play()).catch(blocked);}catch(err){blocked(err);}return true;
 }
 togglePause(){if(this.state==='blocked'&&this.audio){const a=this.audio,token=this.serial;this.report('loading','Starting recorded message…');const fail=()=>{if(token===this.serial&&this.audio===a)this.report('blocked','Tap Resume audio again, or select the message again.');};this.watchdog=setTimeout(fail,10000);try{Promise.resolve(a.play()).catch(()=>{clearTimeout(this.watchdog);fail();});}catch{clearTimeout(this.watchdog);fail();}return;}if(this.state==='paused'){if(this.audio){const token=this.serial;Promise.resolve(this.audio.play()).catch(()=>{if(token===this.serial)this.stop('error','Tap Listen to retry.');});}else this.synth?.resume?.();this.report('playing','Narration resumed.');if(this.current){const token=this.serial;this.watchdog=setTimeout(()=>{if(token===this.serial)this.stop('error','Narration stalled. Tap Listen to retry.');},60000);}}else if(this.state==='playing'){clearTimeout(this.watchdog);if(this.audio)this.audio.pause();else this.synth?.pause?.();this.report('paused','Narration paused.');}}
 destroy(){this.synth?.removeEventListener?.('voiceschanged',this.changed);this.onStatus=()=>{};this.stop();}
}
export function narratorMarkup(attr='data-secret'){
 return '<section class="ohana-narrator" aria-label="British narrator controls"><div class="ohana-narrator-heading"><span class="ohana-narrator-icon" aria-hidden="true">◉</span><div><strong>British narrator</strong><p data-narrator-status role="status">Checking voice…</p></div></div><div class="ohana-narrator-actions"><button type="button" '+attr+'="listen">▶ Listen</button><button type="button" '+attr+'="voice-pause">Pause</button><button type="button" '+attr+'="voice-stop">Stop</button><button type="button" '+attr+'="voice-test">Test George</button><button type="button" '+attr+'="voice" aria-pressed="true">Narration on</button></div><details><summary>Voice settings &amp; diagnostics</summary><p data-narrator-info></p><label>Speed <select data-narrator-setting="rate"><option value="0.82">Slow</option><option value="0.92">Normal</option><option value="1.05">Fast</option></select></label><label>Volume <input type="range" min="0" max="1" step=".05" data-narrator-setting="volume"></label><label><input type="checkbox" data-narrator-setting="network"> Allow online browser voices (may send narration text to your device provider)</label><p>George is your dry British comedy narrator. Exact recorded lines use George; custom lines use expressive British speech, with a rotating recorded reaction if speech is unavailable. Personal messages stay sincere. Online voices are optional for privacy.</p></details></section>';
}
export function updateNarratorUI(root,state){
 for(const e of root.querySelectorAll('[data-narrator-status]'))e.textContent=state.detail;
 for(const e of root.querySelectorAll('[data-narrator-info]'))e.textContent=state.voice?'Selected: '+state.voice+(state.local?' · on-device':' · online voice'):'No British voice selected. '+(state.available?'Speech API available.':'Speech API unavailable.');
 for(const e of root.querySelectorAll('[data-secret="voice"],[data-oc="voice"]')){e.textContent=state.enabled?'Narration on':'Narration off';e.setAttribute('aria-pressed',String(state.enabled));}
 for(const e of root.querySelectorAll('[data-secret="voice-pause"],[data-oc="voice-pause"]')){e.textContent=state.state==='blocked'?'Resume audio':state.state==='paused'?'Resume':'Pause';e.disabled=!['playing','paused','blocked'].includes(state.state);}
 for(const e of root.querySelectorAll('[data-narrator-setting]')){const k=e.dataset.narratorSetting;if(k==='network')e.checked=state.network;else if(e!==root.ownerDocument?.activeElement)e.value=String(state[k]);}
}
export function narratorSetting(engine,target){const k=target.dataset.narratorSetting;if(k==='network')engine.configure({network:target.checked});if(k==='rate'&&[.82,.92,1.05].includes(Number(target.value)))engine.configure({rate:Number(target.value)});if(k==='volume'&&Number.isFinite(Number(target.value)))engine.configure({volume:Math.max(0,Math.min(1,Number(target.value)))});}
