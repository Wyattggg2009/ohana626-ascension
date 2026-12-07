import { anniversaryNote } from './comedy.js?v=narrator-3';
import { choiceReaction,restartReaction,buttonReaction,idleLine,skipLine,backLine } from './narrator.js?v=narrator-3';
import { html, stationHeader } from './ui.js';
import { voiceFiles } from './voice-ready.js?v=george-complete-1';
import { StoryVoice,narrationFiles,storyArt,narrationControls } from './story-voice.js?v=storybook-1';
import { propNames,propLines,quizQuestions,answerQuiz } from './bonus-games.js';

import { adventureScenes, clipPoster, endingCount, playableFilmUrl, originalFilmUrl } from './film-story.js?v=narrator-3';

export function mountAdventure(host) {
  const stop = new AbortController();
  const { signal } = stop;
  const trail=['bridge'];
  const found=new Set();
  const discoveryKey='ohana-narrator-endings-v2';
  try { for(const id of JSON.parse(localStorage.getItem(discoveryKey)||'[]')) if(adventureScenes[id]?.ending)found.add(id); } catch {}
  const storyVoice=new StoryVoice();
  let muted=false;
  let idleTimer, restartCount=0, forbiddenCount=0, reaction='The narrator has prepared a perfectly normal story. Allegedly.';
  let voiceEnabled=true;
  let speech, spokenAudio;
  let voiceRequest=0;
  const inspected=new Set();
  let quizIndex=0,quizScore=0;
  const quizMarkup=()=>quizIndex>=quizQuestions.length?'<p>Final quiz score: '+quizScore+' / '+quizQuestions.length+'</p><button type="button" class="ev-button ev-secondary" data-adventure="quizreset">Play again</button>':`<p><b>Question ${quizIndex+1}:</b> ${html(quizQuestions[quizIndex].q)}</p><div class="ev-actions">${quizQuestions[quizIndex].a.map((v,i)=>`<button type="button" class="ev-button ev-secondary" data-adventure="quizanswer" data-answer="${i}">${html(v)}</button>`).join('')}</div>`;
  const say=(line,allowVoice=true)=>{
    reaction=line;
    const box=host.querySelector('[data-narrator]');
    if(box)box.textContent=line;
    if(allowVoice && voiceEnabled && !muted){
      silence();
      const request=voiceRequest;
      const fallback=()=>{
        if(request!==voiceRequest || !('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window))return;
        speech=new SpeechSynthesisUtterance(line);speech.lang='en-GB';speech.rate=.92;
        const voice=window.speechSynthesis.getVoices().find(v=>v.lang==='en-GB');if(voice)speech.voice=voice;
        window.speechSynthesis.speak(speech);
      };
      if(Object.hasOwn(voiceFiles,line)){
        spokenAudio=new Audio(new URL('./world-assets/narration/'+voiceFiles[line],import.meta.url).href);
        spokenAudio.play().catch(fallback);
      }else fallback();
    }
  };
  const silence=()=>{storyVoice.stop();voiceRequest++;if(spokenAudio){spokenAudio.pause();spokenAudio=null;}if(speech && 'speechSynthesis' in window)window.speechSynthesis.cancel();speech=null;};
  function releaseScene(){clearTimeout(idleTimer);silence();}
  function listen(reply=''){
    silence();
    if(!voiceEnabled)return;
    const status=host.querySelector('[data-story-audio-status]');
    storyVoice.play(narrationFiles(adventureScenes[trail.at(-1)],reply),message=>{if(status?.isConnected)status.textContent=message;});
  }
  function render({focus=false,play=false}={}){
    releaseScene();
    const scene=adventureScenes[trail.at(-1)];
    host.innerHTML=`<main class="ev ev-command ev-adventure ev-storybook">
      ${stationHeader('#/everlasting','Premiere station',false)}
      <section class="ev-workspace">
        <header class="ev-adventure-head">
          <div><p class="ev-small ev-purple">INTERACTIVE STORY · ANNIVERSARY EDITION</p><h1 tabindex="-1">The Narrator Has Officially Lost the Plot</h1><p class="ev-small">${scene.act===4?'ACT IV · THE DEPARTMENT OF UNNECESSARY SEQUELS':scene.act===3?'ACT III · THE CREDITS STRIKE BACK':scene.id==='secret'||scene.bonus||['office','audition','kitchen','court'].includes(scene.id)?'ACT II · THE UNAUTHORIZED SEQUEL':'ACT I · THE PLAN THAT FAILED'} · Scene ${trail.length}</p></div>
          <div class="ev-actions">
            ${trail.length>1?'<button type="button" class="ev-button ev-secondary" data-adventure="back">Back one choice</button>':''}
            <button type="button" class="ev-button ev-secondary" data-adventure="restart">Restart adventure</button>
          </div>
        </header>
        <aside class="ev-narrator-panel"><p class="ev-small ev-purple">THE NARRATOR</p><p data-narrator role="status">${html(reaction)}</p><div class="ev-actions"><button type="button" class="ev-button ev-secondary" data-adventure="voice" aria-pressed="${voiceEnabled}">${voiceEnabled?'Live narrator voice: on':'Live narrator voice: off'}</button><button type="button" class="ev-button ev-secondary" data-adventure="forbidden">Do not press this button</button></div></aside>
        <div class="ev-adventure-layout">
          <div class="ev-story-visual">${storyArt(scene)}${narrationControls()}<p class="ev-comic-quip">${html(scene.quip)}</p></div>
          <section class="ev-desk-card ev-adventure-story">
            <h2 tabindex="-1">${html(scene.title)}</h2>
            <p data-adventure-story>${html(scene.story)}</p>
            <div class="ev-adventure-choice" data-adventure-choice></div>
            <p data-adventure-prompt hidden></p>
          </section>
        </div>
        <p class="ev-adventure-endings">Endings discovered <strong data-adventure-total>${found.size} / ${endingCount}</strong></p>
      </section>
    </main>`;
    const title=host.querySelector('h2');
    if (focus) title.focus();
    const choice=host.querySelector('[data-adventure-choice]');
    const showStory=({ announce=false } = {})=>{
      if (!choice.hidden && choice.hasChildNodes()) return;
      host.querySelector('[data-adventure-story]').hidden=false;
      host.querySelector('[data-adventure-prompt]').hidden=true;
      choice.hidden=false;
      if (scene.ending) {
        found.add(scene.id);
        try{localStorage.setItem(discoveryKey,JSON.stringify([...found]));}catch{}
        host.querySelector('[data-adventure-total]').textContent=found.size+' / '+endingCount;
        choice.innerHTML=`<p class="ev-adventure-ending">${html(scene.ending)}</p><p>${html(anniversaryNote)}</p><button type="button" class="ev-button ev-primary" data-adventure="restart">Discover another ridiculous ending</button><button type="button" class="ev-button ev-secondary" data-adventure="bonus">Continue to the unauthorized sequel</button>${scene.id!=='farewell'?'<button type="button" class="ev-button ev-secondary" data-adventure="headquarters">Visit headquarters (another sequel?!)</button>':''}${scene.id!=='anniversary'&&scene.id!=='farewell'?'<button type="button" class="ev-button ev-secondary" data-adventure="studio">Wait… there is a post-credits scene?</button><button type="button" class="ev-button ev-secondary" data-adventure="anniversary">Experience the real anniversary finale</button>':''}<details class="ev-ending-gallery"><summary>Ending collection (${found.size} / ${endingCount})</summary><ul>${Object.values(adventureScenes).filter(s=>s.ending).map(s=>`<li>${found.has(s.id)?html(s.title):'??? — undiscovered'}</li>`).join('')}</ul></details>`;
      } else {
        choice.innerHTML=`<h3>Disobey the narrator?</h3>${scene.choices.map(option=>
          `<button type="button" class="ev-button ev-primary" data-adventure="choose" data-next="${option.next}">${html(option.label)}</button>`).join('')}${scene.id==='props'?`<section class="ev-narrator-panel"><h3>Inspect the exhibits</h3><p>Find all three, purely for bragging rights.</p><div class="ev-actions">${propNames.map((name,i)=>`<button type="button" class="ev-button ev-secondary" data-adventure="prop" data-prop="${i}" aria-pressed="${inspected.has(i)}">${name}${inspected.has(i)?' ✓':''}</button>`).join('')}</div><p data-prop-total role="status">${inspected.size} / 3 inspected</p></section>`:scene.id==='quizshow'?`<section class="ev-narrator-panel"><h3>The narrator's actual quiz</h3><div data-quiz>${quizMarkup()}</div></section>`:''}`;
      }
      clearTimeout(idleTimer);
      if(!scene.ending) idleTimer=setTimeout(()=>{if(!storyVoice.audio&&!spokenAudio)say(idleLine);},24000);
      if (announce) (choice.querySelector('button')??title).focus();
    };
    showStory();
    if(play&&voiceEnabled)listen(reaction);
  }

  host.addEventListener('click',event=>{
    const button=event.target.closest('[data-adventure]');
    if (!button) return;
    if(button.dataset.adventure==='listen-story'){voiceEnabled=true;host.querySelector('[data-adventure="voice"]').textContent='Live narrator voice: on';host.querySelector('[data-adventure="voice"]').setAttribute('aria-pressed','true');listen();return;}
    if(button.dataset.adventure==='stop-story'){silence();host.querySelector('[data-story-audio-status]').textContent='Narration stopped.';return;}
    if(button.dataset.adventure==='voice') {
      voiceEnabled=!voiceEnabled; button.setAttribute('aria-pressed',String(voiceEnabled)); button.textContent='Live narrator voice: '+(voiceEnabled?'on':'off');
      if(voiceEnabled)say('The narrator has been given a microphone. This was a mistake.');else silence(); return;
    }
    if(button.dataset.adventure==='forbidden') {
      reaction=buttonReaction(++forbiddenCount);say(reaction);
      if(forbiddenCount===10){trail.splice(1,trail.length-1,'secret','studio','headquarters');render({focus:true,play:voiceEnabled});}
      if(forbiddenCount===6){trail.splice(1,trail.length-1,'secret');render({focus:true,play:voiceEnabled});}
      return;
    }
    if(button.dataset.adventure==='bonus') {trail.splice(1,trail.length-1,'secret');reaction='A sequel? I had just started the credits.';render({focus:true,play:voiceEnabled});return;}
    if(button.dataset.adventure==='studio'||button.dataset.adventure==='anniversary') {
      const target=button.dataset.adventure;
      trail.splice(1,trail.length-1,'secret','studio',...(target==='anniversary'?['anniversary']:[]));
      reaction=target==='studio'?'The credits have been interrupted. I shall be filing a complaint.':'No more jokes for a moment. This part matters.';
      render({focus:true,play:voiceEnabled}); return;
    }
    if(button.dataset.adventure==='headquarters') {trail.splice(1,trail.length-1,'secret','studio','headquarters');reaction='Another sequel? I need to update my employment contract.';render({focus:true,play:voiceEnabled});return;}
    if(button.dataset.adventure==='prop' && trail.at(-1)==='props') {const i=Number(button.dataset.prop);if(!Number.isInteger(i)||i<0||i>=propLines.length)return;inspected.add(i);button.setAttribute('aria-pressed','true');if(!button.textContent.endsWith(' ✓'))button.textContent+=' ✓';host.querySelector('[data-prop-total]').textContent=inspected.size+' / 3 inspected'+(inspected.size===3?' — Achievement unlocked: professional prop inspector!':'');say(propLines[i]);return;}
    if(button.dataset.adventure==='quizreset' && trail.at(-1)==='quizshow'){quizIndex=0;quizScore=0;host.querySelector('[data-quiz]').innerHTML=quizMarkup();say('A rematch. This time I shall pretend to be a fair host.');return;}
    if(button.dataset.adventure==='quizanswer' && trail.at(-1)==='quizshow'){const result=answerQuiz(quizIndex,quizScore,Number(button.dataset.answer));if(!result)return;quizIndex=result.index;quizScore=result.score;host.querySelector('[data-quiz]').innerHTML=quizMarkup();host.querySelector('[data-quiz] button')?.focus();say(result.line);return;}
    if (button.dataset.adventure==='back') {
      trail.pop(); reaction=backLine;
      render({focus:true,play:voiceEnabled});
    }
    if (button.dataset.adventure==='restart') {
      trail.splice(1); reaction=restartReaction(++restartCount);
      render({focus:true,play:voiceEnabled});
    }
    if (button.dataset.adventure==='choose') {
      const scene=adventureScenes[trail.at(-1)];
      if (!scene.choices?.some(choice=>choice.next===button.dataset.next)) return;
      reaction=choiceReaction(scene.id,scene.choices.findIndex(c=>c.next===button.dataset.next));
      trail.push(button.dataset.next);
      render({focus:true,play:voiceEnabled});
      
    }
  },{signal});

  document.addEventListener('visibilitychange',()=>{if(document.hidden)silence();},{signal});
  render();
  return ()=>{ stop.abort(); releaseScene(); };
}
