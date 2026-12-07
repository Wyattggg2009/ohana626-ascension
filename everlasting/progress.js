import { html, stationHeader } from './ui.js?v=admin-signout-1';
import { EASY_BOLTS } from '../easy-bolts.js';
import { BOLT_LEVELS, makeBolt } from '../bolt-difficulty.js';

export function chapterProgress(profile,day){
 const solved=Array.isArray(profile?.solved_days)&&profile.solved_days.includes(day);
 const raw=Number(profile?.gate_steps?.['d'+day]??0);
 return solved?3:Math.max(0,Math.min(3,Number.isFinite(raw)?Math.trunc(raw):0));
}
export function readableAnswer(answer,options=[]){
 return options.find(x=>String(x).replace(/[^A-Za-z0-9]/g,'').toUpperCase()===answer)??answer;
}
export function mountProgress(host,{rpc}){
 const stop=new AbortController(),{signal}=stop;
 let state=null,answers=null,day=1,shown=false,loading=false,error='',answerError='';
 const label=level=>BOLT_LEVELS.find(x=>x.id===level)?.label??level;
 const render=()=>{
  if(signal.aborted)return;
  const profile=state?.profile;
  const level=state?.bolt_difficulty??'easy';
  const rows=Array.from({length:20},(_,i)=>({day:i+1,done:chapterProgress(profile,i+1)}));
  const completed=rows.filter(x=>x.done===3).length;
  const seals=rows.reduce((n,x)=>n+x.done,0);
  const current=rows.find(x=>x.done<3);
  const matching=answers?.difficulty===level;
  host.innerHTML=`<main class="ev ev-command">
    ${stationHeader('#/everlasting/command','Finale command',false,true)}
    <section class="ev-workspace"><p class="ev-small ev-purple">DIRECTOR ONLY · PUZZLE SUPPORT</p><h1>Bella’s progress &amp; answer key</h1>
    <p>Check her game milestones and find the correct answers to help her with a clue. No progress is changed here.</p>
    <div class="ev-actions"><a class="ev-button ev-primary" href="#/everlasting/command">Back to new finale</a><button class="ev-button ev-secondary" data-progress="refresh" ${loading?'disabled':''}>Refresh progress</button><button class="ev-button ev-secondary" data-act="logout">Sign out</button></div>
    <p role="status">${html(loading?'Loading progress…':error||(!state?'Progress unavailable':!profile?'No player progress has been saved yet.':'Progress retrieved from the game.'))}</p>
    ${state&&profile?`<div class="ev-desk-grid"><section class="ev-desk-card"><h2>Completed chapters</h2><p><strong>${completed} / 20</strong> · ${seals} / 60 BOLTs</p><progress max="60" value="${seals}" aria-label="BOLTs completed"></progress><p>${current?'Next unfinished: Day '+current.day+', BOLT '+String.fromCharCode(65+current.done):'All chapters complete!'}</p><p>Difficulty: ${html(label(level))}</p></section>
    <section class="ev-desk-card"><h2>Chapter progress</h2><div class="ev-actions">${rows.map(x=>`<button type="button" data-progress="day" data-day="${x.day}" class="ev-button ev-secondary" aria-pressed="${day===x.day}">Day ${x.day} · ${x.done}/3</button>`).join('')}</div></section></div>`:''}
    <section class="ev-desk-card"><h2>Question &amp; answer reference</h2><label for="answer-day">Select chapter</label><select id="answer-day">${rows.map(x=>`<option value="${x.day}" ${day===x.day?'selected':''}>Day ${x.day} · ${profile?x.done+'/3':'—'}</option>`).join('')}</select>
    <div class="ev-actions"><button type="button" data-progress="reveal" class="ev-button ev-primary" ${loading?'disabled':''}>${shown?'Hide answers':'Reveal official answers'}</button></div>
    <p role="status">${html(answerError)}</p>
    ${(EASY_BOLTS[day]??[]).map((q,i)=>{const row=matching?answers.answers?.find(x=>x.day===day&&x.gate===i+1):null;const actual=makeBolt(day,i+1,level);return `<article class="ev-desk-card"><h3>${html(q.title)}</h3><p>${html(q.prompt)}</p><p>${profile?(chapterProgress(profile,day)>i?'Completed':'Not yet completed'):'Progress unknown'}</p>${shown?`<p><strong>Answer:</strong> ${html(row?readableAnswer(row.answer,q.options):'Unavailable — refresh or retry')}</p>${row&&row.entry!==row.answer?`<p><strong>Exact entry for ${html(label(level))}:</strong> <code>${html(row.entry)}</code></p>`:''}`:''}${actual?.options?`<p class="ev-small">Choices: ${actual.options.map(html).join(' · ')}</p>`:''}</article>`;}).join('')}
    </section></section></main>`;
 };
 async function refresh(){
  if(loading||signal.aborted)return;
  loading=true;error='';answerError='';render();
  try{
   const next=await rpc('ohana_state');
   if(signal.aborted)return;
   if(next?.role!=='admin')throw Error('Director access required');
   state=next;
   if(!shown){const unfinished=Array.from({length:20},(_,i)=>i+1).find(d=>chapterProgress(state.profile,d)<3);if(unfinished)day=unfinished;}
   if(shown){try{answers=await rpc('ohana_director_answers');}catch(err){answers=null;answerError=err.message||'Could not load answers';}}
  }catch(err){state=null;answers=null;shown=false;error=err.message||'Could not load progress';}
  finally{loading=false;render();}
 }
 host.addEventListener('click',async event=>{
  const btn=event.target.closest('[data-progress]');if(!btn||loading)return;
  const action=btn.dataset.progress;
  if(action==='day'){const next=Number(btn.dataset.day);if(next>=1&&next<=20){day=next;render();}return;}
  if(action==='refresh'){await refresh();return;}
  if(action==='reveal'){
   if(shown){shown=false;answers=null;answerError='';render();return;}
   shown=true;loading=true;answerError='';render();
   try{const next=await rpc('ohana_director_answers');if(signal.aborted)return;answers=next;if(answers.difficulty!==state?.bolt_difficulty){state=await rpc('ohana_state');}}
   catch(err){answers=null;shown=false;answerError=err.message||'Could not retrieve answers';}
   finally{loading=false;render();}
  }
 },{signal});
 host.addEventListener('change',event=>{if(event.target.id==='answer-day'){day=Number(event.target.value);render();}},{signal});
 render();refresh();
 return ()=>{stop.abort();answers=null;state=null;host.replaceChildren();};
}
