import assert from 'node:assert/strict';
import { open, readFile, stat } from 'node:fs/promises';
import test from 'node:test';
import { eventFilms, filmUrl, sceneFilm } from '../everlasting/event-films.js';
import { expeditionArt, expeditionImage } from '../everlasting/expedition-media.js';
import { appendExpeditionScenes, practiceScenes, practiceStartAt } from '../everlasting/practice.js';
import { checkPrivateMedia, draftMedia, uploadPlan } from '../everlasting/private-media.js';

test('the browser route and lazy-loaded 3D renderer resolve their imports', async () => {
  const [routes,renderer] = await Promise.all([
    import('../everlasting/routes.js'),
    import('../everlasting/cinema-world.js')
  ]);
  assert.equal(typeof routes.mountEverlasting, 'function');
  assert.equal(typeof renderer.CinemaWorld, 'function');
});

test('expedition scenes preserve the draft and use its ending chapter', () => {
  const original = [{ kind:'story', title:'Opening' }, { kind:'end', chapter:7, title:'Original ending' }];
  const snapshot = structuredClone(original);
  const updated = appendExpeditionScenes(original);
  assert.deepEqual(original, snapshot);
  assert.deepEqual(updated.map(scene=>scene.title), [
    'Opening', 'Tideglass Grotto', 'Farline Observatory', 'Original ending'
  ]);
  assert.deepEqual(updated.slice(1,3).map(scene=>scene.chapter), [7,7]);
  assert.throws(()=>appendExpeditionScenes(updated), /already has the bonus/);
});

test('expedition insertion rejects drafts that cannot be published', () => {
  assert.throws(()=>appendExpeditionScenes([]), /valid ending/);
  const end = { kind:'end', chapter:10 };
  assert.equal(appendExpeditionScenes([...Array(97).fill({ kind:'story' }),end]).length, 100);
  assert.throws(()=>appendExpeditionScenes([...Array(98).fill({ kind:'story' }),end]), /draft limit/);
  assert.throws(()=>appendExpeditionScenes([{ caption:'🪼'.repeat(101000) },end]), /draft limit/);
});

test('the rehearsal stations match their puzzle answers and telescope objects', () => {
  const relay = practiceScenes.find(scene=>scene.mechanic==='gesture');
  assert.deepEqual(relay.options.map(option=>option.id), relay.world.relays.map(point=>point.id));
  const grotto = practiceScenes.find(scene=>scene.world?.location==='grotto');
  assert.equal(new Set(grotto.solution).size,grotto.size);
  assert.deepEqual([...grotto.solution].sort(),grotto.options.map(option=>option.id).sort());
  assert.deepEqual(grotto.world.points.map(point=>point.id),grotto.options.map(option=>option.id));
  const observatory = practiceScenes.find(scene=>scene.world?.location==='observatory');
  assert.deepEqual(observatory.world.points.map(point=>point.id),observatory.objects.map((_,index)=>String(index)));
});

const surfaces = {
  bridge:['deck','nebula'],
  courtyard:['dusk','masonry'],
  valley:['basalt','meadow'],
  grotto:['slate'],
  observatory:['regolith']
};
const asset = path => new URL('../everlasting/world-assets/' + path,import.meta.url);

async function checkWebpPair(large,small) {
  const files = await Promise.all([large,small].map(url=>readFile(url)));
  for (const file of files) {
    assert.equal(file.toString('ascii',0,4),'RIFF');
    assert.equal(file.toString('ascii',8,12),'WEBP');
  }
  assert(files[1].length<files[0].length,`${small} should be smaller than ${large}`);
}

test('the rehearsal ships full-size and smaller artwork and its audio tracks', async () => {
  for (const [location,names] of Object.entries(surfaces)) {
    for (const name of names) {
      await checkWebpPair(asset(`${location}/${name}.webp`),asset(`${location}/${name}-low.webp`));
    }
    if (Object.hasOwn(expeditionArt,location)) {
      await checkWebpPair(new URL(expeditionImage(location,false)),new URL(expeditionImage(location,true)));
    }
    const audio = await readFile(asset(`ambience/${location}.mp3`));
    const hasMp3Header=audio.toString('ascii',0,3)==='ID3'||(audio[0]===0xff&&(audio[1]&0xe0)===0xe0);
    assert(hasMp3Header,`Missing MP3 header for ${location} ambience`);
  }
  for (const cue of new Set(practiceScenes.map(scene=>scene.cue).filter(Boolean))) {
    const track = await stat(new URL(`../everlasting/score/${cue}.mp3`,import.meta.url));
    assert(track.size>0,`Missing rehearsal score for cue ${cue}`);
  }
});

const file = (name,size=1)=>({name,size});

test('private upload paths match batch and single-file behavior', () => {
  const batch=uploadPlan([file('Opening Take.MP3'),file('Night sky.jpg')],'narration/v2/');
  assert.deepEqual(batch.map(({path,type})=>[path,type]),[
    ['narration/v2/Opening-Take.mp3','audio/mpeg'],['narration/v2/Night-sky.jpg','image/jpeg']
  ]);
  assert.equal(uploadPlan([file('new.wav',25_000_000)],'narration/intro.wav')[0].path,'narration/intro.wav');
});

test('private uploads detect collisions, empty and oversized files before upload', () => {
  assert.throws(()=>uploadPlan([file('Night sky.MP3'),file('Night-sky.mp3')],'narration/'), /more than one/i);
  assert.throws(()=>uploadPlan([file('large.mp3',25_000_001)],'narration/'), /25 MB/);
  assert.throws(()=>uploadPlan([file('empty.mp3',0)],'narration/'), /at least|1 byte/);
  assert.throws(()=>uploadPlan([file('index.html')],'narration/'), /supported audio or image/);
});

test('draft media reports one path with every scene that uses it', () => {
  assert.deepEqual(draftMedia([
    { art:'sky.webp', audio:'intro.mp3', photos:[{path:'sky.webp'}] },
    { photos:[{path:'sky.webp'},null] }
  ]),[{path:'sky.webp',positions:[1,2]},{path:'intro.mp3',positions:[1]}]);
});

test('media checks handle signing, embedded art, missing files and rate limits', async () => {
  const paths=['audio.mp3','legacy.webp','missing.jpg','limited.webp'];
  const bucket={ createSignedUrls:async list=>({data:list.map(path=>({
    path,signedUrl:path==='audio.mp3'?'signed':null
  }))}) };
  const request=async (action,{path})=>{
    assert.equal(action,'artwork');
    return path==='legacy.webp'?{content:'embedded'}:{rate_limited:true};
  };
  const statuses=await checkPrivateMedia(bucket,paths,request,new AbortController().signal);
  assert.deepEqual([...statuses.values()],['Available','Available','Unavailable','Could not verify']);
});

test('media checks stop requesting more batches after cancellation', async () => {
  const controller=new AbortController();
  const paths=Array.from({length:51},(_,i)=>`recording-${i}.mp3`);
  let requests=0;
  const bucket={ createSignedUrls:async list=>{
    requests++;
    assert.equal(list.length,25);
    controller.abort();
    return {data:list.map(path=>({path,signedUrl:'signed'}))};
  } };
  const statuses=await checkPrivateMedia(bucket,paths,()=>assert.fail('unexpected artwork request'),controller.signal);
  assert.equal(requests,1);
  assert.equal(statuses.size,0);
});

test('public rehearsal scene links and film mappings cover every playable stop', () => {
  const stops=practiceScenes.filter(scene=>scene.id);
  assert.equal(new Set(stops.map(scene=>scene.id)).size,stops.length);
  for (const [position,scene] of stops.entries()) {
    assert.equal(practiceStartAt(scene.id),position);
    assert.equal(sceneFilm(scene.world),scene.id);
  }
  assert.equal(practiceStartAt('expedition'),practiceStartAt('grotto'));
  assert.equal(practiceStartAt('missing-scene'),-1);
});

test('the shipped event films contain at least 400 MB with a lighter option for each stop', async context => {
  let total = 0;
  for (const id of Object.keys(eventFilms)) {
    const full = new URL(filmUrl(id,'4k'));
    const light = new URL(filmUrl(id,'720p'));
    const [master,stream] = await Promise.all([stat(full),stat(light)]);
    assert(master.size<100*1024*1024,`${id} falls outside GitHub file limits`);
    assert(stream.size>0 && stream.size<master.size,`${id} is missing a smaller stream`);
    for (const path of [full,light]) {
      const file=await open(path);
      try {
        const header=Buffer.alloc(8);
        await file.read(header);
        assert.equal(header.toString('ascii',4,8),'ftyp',path.href);
      } finally {
        await file.close();
      }
    }
    total += master.size+stream.size;
  }
  assert(total>=400_000_000,`Event films only total ${total} bytes`);
  context.diagnostic('Event films: ' + (total/1_000_000).toFixed(2) + ' MB');
});

test('event deep links return to the requested player or Director route after sign-in', async () => {
  const { eventRole, eventSignIn, eventSignInTarget } = await import('../everlasting/entry.js');
  for (const [path,role] of [
    ['/everlasting/play','player'], ['/everlasting/archive','player'], ['/everlasting/replay/23','player'],
    ['/everlasting/original-film','player'], ['/everlasting/command','admin'], ['/everlasting/rehearse/2','admin'],
    ['/legacy-finale-rehearsal','admin']
  ]) {
    assert.equal(eventRole(path),role);
    assert.equal(eventSignInTarget(decodeURIComponent(eventSignIn(path).slice(1))),path);
  }
  for (const invalid of ['//example.com','/everlasting/practice','/admin','/everlasting/play/other']) {
    assert.equal(eventSignInTarget('/login?next='+encodeURIComponent(invalid)),null);
  }
});

test('premiere status distinguishes the schedule, standby, and Storybook access', async () => {
  const { premiereAccess } = await import('../everlasting/entry.js');
  assert.match(premiereAccess({
    premiere_at:'2026-12-15T00:00:00Z',server_time:'2026-12-07T14:00:00Z',on_air:false
  }).copy,/December 14, 2026.*7:00 PM EST/);
  assert.equal(premiereAccess({
    premiere_at:'2026-12-15T00:00:00Z',server_time:'2026-12-15T00:00:01Z',on_air:false
  }).title,'Premiere on standby');
  assert.equal(premiereAccess({on_air:true}).title,'Transmission sealed');
});

test('the interactive video has 167 routes and 46 endings', async () => {
  const { adventureScenes, endingCount, storyFilmUrl } = await import('../everlasting/film-story.js');
  const visited = new Set();
  const endings = new Set();
  let paths = 0;
  function visit(id,trail) {
    assert(!trail.includes(id),'The story cycles through '+id);
    const scene=adventureScenes[id];
    assert(scene,'Missing scene '+id);
    visited.add(id);
    if (scene.ending) {
      assert(!scene.choices?.length,'An ending contains more choices');
      endings.add(id);
      paths++;
      return;
    }
    assert([3,4,5].includes(scene.choices.length));
    for (const choice of scene.choices) visit(choice.next,[...trail,id]);
  }
  visit('bridge',[]);
  assert.equal(visited.size,Object.keys(adventureScenes).length);
  assert.equal(endings.size,endingCount);
  assert.equal(endingCount,46);
  assert.equal(paths,167);
  const clips=new Set(Object.values(adventureScenes).map(scene=>scene.film));
  assert.deepEqual([...clips].sort(),Object.keys(eventFilms).sort());
  for (const id of clips) {
    assert((await stat(asset('films/'+id+'-poster.webp'))).size>0);
  }
  for (const id of endings) {
    const file=await open(new URL(storyFilmUrl(adventureScenes[id])));
    try {
      const header=Buffer.alloc(8);
      await file.read(header);
      assert.equal(header.toString('ascii',4,8),'ftyp',id);
    } finally {
      await file.close();
    }
  }
});

test('the private premiere offers three choices and keeps the ending after the saved finale', async () => {
  const { adventureScenes, nextFilmChoice, validTrail } = await import('../everlasting/film-story.js');
  const { cutFor } = await import('../everlasting/event-cut.js');
  assert.deepEqual(validTrail(['bridge','grotto','bogus','keeper']),['bridge','grotto']);
  assert.equal(nextFilmChoice(['bridge'],0,38),adventureScenes.bridge);
  assert.equal(nextFilmChoice(['bridge','portal'],11,38),undefined);
  assert.equal(nextFilmChoice(['bridge','portal'],12,38),adventureScenes.portal);
  assert.equal(nextFilmChoice(['bridge','portal','relay'],24,38),adventureScenes.relay);
  const ending=adventureScenes.rescue;
  assert.equal(cutFor({kind:'story'},ending,true).ending,undefined);
  assert.equal(cutFor({kind:'end'},ending),ending);
  assert.equal(cutFor({kind:'puzzle',theme:'cyan'},null).film,'grotto');
  assert.equal(cutFor({kind:'field',theme:'unknown'},null).film,'bridge');
});

test('comedy covers every node without changing the branching graph or media fallback', async () => {
  const { adventureScenes, playableFilmUrl, originalFilmUrl } = await import('../everlasting/film-story.js');
  const { comedy } = await import('../everlasting/comedy.js');
  assert.equal(Object.keys(comedy).length,Object.keys(adventureScenes).length);
  for (const [id,scene] of Object.entries(adventureScenes)) {
    assert.equal(scene.id,id);
    assert(scene.quip.length>10);
    assert(scene.story.length>30);
    assert.match(playableFilmUrl(scene),/\.mp4(?:\?|$)/);
    assert.match(originalFilmUrl(scene),/\.mp4$/);
  }
});

test('narrator reacts uniquely to all choices, resets and the forbidden button', async()=>{
  const {adventureScenes}=await import('../everlasting/film-story.js');
  const {choiceReaction,reactions,buttonReaction,restartReaction}=await import('../everlasting/narrator.js');
  for(const scene of Object.values(adventureScenes).filter(s=>s.choices)){
    assert.equal(reactions[scene.id].length,scene.choices.length);
    assert.equal(new Set(scene.choices.map((_,i)=>choiceReaction(scene.id,i))).size,scene.choices.length);
  }
  assert.notEqual(buttonReaction(1),buttonReaction(2));
  assert.equal(buttonReaction(100),buttonReaction(10));
  assert.notEqual(restartReaction(1),restartReaction(2));
});

test('all original trails stay valid and the longer second act resolves before or at finale', async()=>{
  const {adventureScenes,validTrail,nextFilmChoice}=await import('../everlasting/film-story.js');
  const old=['bridge','portal','relay','rescue'];
  assert.deepEqual(validTrail(old),old);
  const sequel=['bridge','portal','relay','kitchen'];
  assert.deepEqual(validTrail(sequel),sequel);
  assert.equal(nextFilmChoice(sequel,29,38),undefined);
  assert.equal(nextFilmChoice(sequel,30,38),adventureScenes.kitchen);
  assert.equal(nextFilmChoice(sequel,37,38,true),adventureScenes.kitchen);
  assert.deepEqual(validTrail(['bridge','secret','office','refund']),['bridge','secret','office','refund']);
});

test('third act branches and heartfelt finale are reachable',async()=>{
const {adventureScenes,validTrail,nextFilmChoice}=await import('../everlasting/film-story.js');
const full=['bridge','secret','studio','credits','anniversary'];
assert.deepEqual(validTrail(full),full);assert.equal(adventureScenes.anniversary.act,3);assert(adventureScenes.anniversary.ending);
const long=['bridge','portal','relay','kitchen','gameshow'];assert.deepEqual(validTrail(long),long);assert.equal(nextFilmChoice(long,33,38,true),adventureScenes.gameshow);
});

test('fourth act keeps earlier paths and extends the finale',async()=>{
const {adventureScenes,validTrail}=await import('../everlasting/film-story.js');
assert.deepEqual(validTrail(['bridge','secret','studio','headquarters','newsdesk','interview']),['bridge','secret','studio','headquarters','newsdesk','interview']);
assert(adventureScenes.farewell.ending);
});

test('optional quiz validates answers and scores, and every prop has dialogue',async()=>{
const {quizQuestions,answerQuiz,propNames,propLines}=await import('../everlasting/bonus-games.js');
assert.equal(propNames.length,3);assert.equal(propLines.length,3);assert.equal(answerQuiz(0,0,-1),null);assert.equal(answerQuiz(3,0,0),null);
assert.equal(answerQuiz(0,0,quizQuestions[0].correct).score,1);assert.equal(answerQuiz(0,0,0).score,0);assert.equal(answerQuiz(0,0,0).index,1);
});

test('signed-in admins land on the finale only, while player routes stay untouched',async()=>{
 const {adminFinaleRoute}=await import('../everlasting/admin-finale.js');
 for(const p of ['/','/admin','/dashboard','/world-editor/20','/director/1','/director/evidence/1/dispatch','/legacy-finale-rehearsal']){
  assert.equal(adminFinaleRoute(p,'admin'),'/everlasting/command');assert.equal(adminFinaleRoute(p,'player'),p);
 }
 for(const p of ['/everlasting/command','/everlasting/rehearse/0','/everlasting/adventure','/everlasting'])assert.equal(adminFinaleRoute(p,'admin'),p);
 assert.equal(adminFinaleRoute('/admin',undefined),'/admin');
});

test('director progress route is protected and chapter completion matches saved bolts',async()=>{
 const {eventRole,eventSignInTarget,eventSignIn}=await import('../everlasting/entry.js');
 const {chapterProgress,readableAnswer}=await import('../everlasting/progress.js');
 assert.equal(eventRole('/everlasting/progress'),'admin');assert.equal(eventSignInTarget(eventSignIn('/everlasting/progress').slice(1)),'/everlasting/progress');
 const p={solved_days:[1],gate_steps:{d2:2,d3:99}};
 assert.equal(chapterProgress(p,1),3);assert.equal(chapterProgress(p,2),2);assert.equal(chapterProgress(p,3),3);assert.equal(chapterProgress(null,1),0);assert.equal(readableAnswer('ABCD',['A B C D']),'A B C D');
});

test('illustrated finale uses real narration MP3s and no embedded video',async()=>{
 const {adventureScenes}=await import('../everlasting/film-story.js');
 const {narrationFiles,storyArt,narrationControls}=await import('../everlasting/story-voice.js');
 const {cutMarkup}=await import('../everlasting/event-cut.js');
 for(const scene of Object.values(adventureScenes)){
  assert.equal(narrationFiles(scene).length,2);
  for(const file of narrationFiles(scene))assert((await stat(asset('narration/'+file))).size>1024);
  assert.match(storyArt(scene),/<img/);assert.doesNotMatch(cutMarkup(scene),/<video/);
 }
 assert.match(narrationControls(),/listen-story/);
});


test('626 console gate requires all 625 non-final IDs, not just a count', async () => {
 const { freshPanel, finalReady, completionCount, endingMatch } = await import('../everlasting/secret-console.js');
 const ordinary=Array.from({length:625},(_,i)=>({id:'test-'+i,condition:{type:'code',value:String(i).padStart(4,'0')}}));
 const final={id:'final',final:true,condition:{type:'key'}};
 const config={endings:[...ordinary,final],controls:[]};
 const found=new Set(ordinary.slice(0,624).map(e=>e.id));
 found.add('unrecognized');found.add('final');
 assert.equal(completionCount(found,config),624);
 assert.equal(finalReady(found,config),false);
 assert.equal(endingMatch(final,freshPanel(),'key',found,config),false);
 found.add(ordinary[624].id);
 assert.equal(finalReady(found,config),true);
 assert.equal(endingMatch(final,freshPanel(),'key',found,config),true);
 assert.equal(endingMatch(final,freshPanel(),'digit',found,config),false);
});
test('workbench preserves the selector experiment rules', async () => {
 const {freshPanel,endingMatch}=await import('../everlasting/secret-console.js');
 const config={endings:[],controls:[{id:'module',kind:'selector',groups:[{options:['A','B']},{options:['X','Y']}]}]};
 const rule={condition:{type:'panel',panel:'module',value:['B','Y']}};
 const state=freshPanel();
 assert.equal(endingMatch(rule,state,'commit:module',new Set(),config),false);
 state.panels.module=['B','Y'];
 assert.equal(endingMatch(rule,state,'commit:module',new Set(),config),true);
 assert.equal(endingMatch(rule,state,'commit:wrong',new Set(),config),false);
});
test('workbench defines phone, Chromebook and reduced-motion layout rules', async () => {
 const css=await readFile(new URL('../everlasting/secret-console.css',import.meta.url),'utf8');
 const code=await readFile(new URL('../everlasting/secret-console.js',import.meta.url),'utf8');
 assert.match(css,/max-width:599px/);
 assert.match(css,/max-width:899px/);
 assert.match(css,/prefers-reduced-motion:reduce/);
 assert.match(css,/env\(safe-area-inset-bottom/);
 assert.match(code,/oc-unified/);
 assert.match(code,/oc-tabs/);
 assert.match(code,/preventScroll:true/);
});


test('interactive 3D monitor chooses a distinct animation family for every puzzle category', async()=>{
 const {visualSeed,monitorMode}=await import('../everlasting/console-stage.js');
 assert.equal(monitorMode({}),'city');
 assert.equal(monitorMode({ending:{id:'test',final:true},category:'Finale'}),'finale');
 const families=['Constellations','Time machine','Multiverse portals','Matrix','Radio','Reality switches','Command terminal','Keypad','Interactions'];
 assert.equal(new Set(families.map(category=>monitorMode({ending:{id:'test'},category}))).size,families.length);
 assert.equal(visualSeed('test'),visualSeed('test'));
 assert.notEqual(visualSeed('test'),visualSeed('another'));
});
test('3D machine uses bundled WebGL renderer, live canvas texture and native fallback',async()=>{
 const code=await readFile(new URL('../everlasting/console-stage.js',import.meta.url),'utf8');
 const game=await readFile(new URL('../everlasting/secret-console.js',import.meta.url),'utf8');
  const renderer=await import('../everlasting/vendor/three-0.187.js');
  for(const [,name] of code.matchAll(/\bT\.([A-Za-z]\w*)/g)){
   assert.ok(name in renderer, `Three.js must export ${name}`);
  }
 assert.match(code,/new T\.WebGLRenderer/);
 assert.match(code,/new T\.CanvasTexture/);
 assert.match(code,/new T\.Raycaster/);
 assert.match(code,/oc-stage-fallback/);
 assert.match(game,/mountPhysicalStage/);
 assert.match(game,/stage\?\.destroy\(\)/);
});


test('physical experiment selectors cycle in either direction without changing prior state',async()=>{
 const {cycleExperimentValue,outcomeVisual}=await import('../everlasting/console-stage.js');
 const panel={groups:[{options:['A','B','C']},{options:['X','Y']}]};
 assert.deepEqual(cycleExperimentValue(panel,undefined,0,-1),['C','X']);
 const old=['B','Y'];assert.deepEqual(cycleExperimentValue(panel,old,1,1),['B','X']);assert.deepEqual(old,['B','Y']);
 assert.equal(cycleExperimentValue(panel,old,4,1),null);assert.equal(cycleExperimentValue(panel,old,0,2),null);
 assert.deepEqual(outcomeVisual({id:'sample',condition:{type:'panel',panel:'example',value:['A','Y']}}).parts,['A','Y']);
 assert.equal(outcomeVisual({id:'sample',condition:{type:'panel',panel:'example',value:['A','Y']}}).panel,'example');
});


test('daily countdown changes at Eastern midnight and never reveals a future phase',async()=>{
 const {countdownPhase,dailyCountdownMarkup}=await import('../everlasting/daily-countdown.js');
 assert.equal(countdownPhase(Date.UTC(2026,11,7,4,59)),0);
 for(let i=0;i<8;i++){const at=Date.UTC(2026,11,7+i,5);assert.equal(countdownPhase(at),i);assert.match(dailyCountdownMarkup(at),new RegExp('data-daily-phase="'+i+'"'));if(i>0)assert.equal(countdownPhase(at-1),i-1);}
 assert.equal(countdownPhase(Date.UTC(2026,11,16)),7);
});


test('British narrator selects a local UK voice and never silently switches to another accent',async()=>{
 const {chooseBritishVoice,splitNarration,voiceSettings}=await import('../everlasting/private-narrator.js');
 const voices=[{lang:'en-US',name:'George',localService:true},{lang:'en-GB',name:'Google UK',localService:false},{lang:'en_GB',name:'Daniel',localService:true},{lang:'en-GB',name:'Other',localService:true}];
 assert.equal(chooseBritishVoice(voices).name,'Daniel');
 assert.equal(chooseBritishVoice(voices.slice(0,2)),null);
 assert.equal(chooseBritishVoice(voices.slice(0,2),true).name,'Google UK');
 assert.equal(chooseBritishVoice([{lang:'en-US',name:'George',localService:true}],true),null);
 const long=('This is a deliberately long narration sentence. ').repeat(25).trim();
 const chunks=splitNarration(long);assert(chunks.length>1);assert(chunks.every(s=>s.length<=200));assert.equal(chunks.join(' '),long);
 assert.equal(splitNarration('').length,0);
 assert.equal(voiceSettings({getItem:()=>'{'}).network,false);
 assert.deepEqual(voiceSettings({getItem:()=>JSON.stringify({enabled:false,rate:99,volume:3,network:true})}),{enabled:false,rate:.92,volume:1,network:true});
});
test('private narrator waits for British voices, handles playback, pause, replay, cancellation and errors',async()=>{
 const {PrivateNarrator}=await import('../everlasting/private-narrator.js');
 let voices=[],listeners=new Map(),utterances=[],cancelled=0,paused=0,resumed=0;
 const synth={getVoices:()=>voices,addEventListener:(k,v)=>listeners.set(k,v),removeEventListener:k=>listeners.delete(k),cancel:()=>cancelled++,pause:()=>paused++,resume:()=>resumed++,speak:u=>utterances.push(u)};
 class Utterance{constructor(text){this.text=text}}
 const storage={value:null,getItem(){return this.value},setItem(k,v){this.value=v}};
 const n=new PrivateNarrator({win:{speechSynthesis:synth,SpeechSynthesisUtterance:Utterance},storage});
 try{
  assert.equal(n.state,'unavailable');assert.equal(n.speak('A line'),false);
  voices=[{lang:'en-GB',name:'Daniel',localService:true}];listeners.get('voiceschanged')();assert.equal(n.state,'ready');
  n.configure({rate:1.05,volume:.5});assert.equal(JSON.parse(storage.value).rate,1.05);
  assert.equal(n.speak('A line'),true);let first=utterances.at(-1);assert.equal(first.lang,'en-GB');assert.equal(first.voice.name,'Daniel');assert.equal(first.rate,1.05);assert.equal(first.volume,.5);
  first.onstart();assert.equal(n.state,'playing');n.togglePause();assert.equal(n.state,'paused');assert.equal(paused,1);n.togglePause();assert.equal(n.state,'playing');assert(resumed>=1);
  n.speak('A replacement line');const second=utterances.at(-1);first.onend();first.onerror({error:'interrupted'});assert.equal(n.state,'loading');second.onstart();second.onend();assert.equal(n.detail,'Narration complete.');
  n.speak('A blocked line');utterances.at(-1).onerror({error:'not-allowed'});assert.equal(n.state,'error');assert.match(n.detail,/blocked/);
  n.configure({enabled:false});assert.equal(n.state,'muted');assert.equal(n.speak('Muted'),false);
  n.configure({enabled:true});assert.equal(n.speak('New line'),true);n.stop();assert(cancelled>0);assert.equal(n.state,'ready');
 }finally{n.destroy()}assert.equal(listeners.size,0);
});
test('recorded George AI voice test is a real saved clip and reports success or failure',async()=>{
 const {PrivateNarrator,SAMPLE_FILE,SAMPLE_LINE}=await import('../everlasting/private-narrator.js');
 const {voiceFiles}=await import('../everlasting/voice-ready.js');assert.equal(voiceFiles[SAMPLE_LINE],SAMPLE_FILE);
 assert((await stat(asset('narration/'+SAMPLE_FILE))).size>1024);
 let audio;class MockAudio{constructor(url){this.url=url;this.listeners={};audio=this;}addEventListener(k,v){this.listeners[k]=v;}play(){return Promise.resolve()}pause(){}removeAttribute(){}load(){}}
 const n=new PrivateNarrator({win:{Audio:MockAudio}});
 try{assert.equal(n.recordedTest(),true);assert.equal(n.state,'loading');assert(audio.url.endsWith(SAMPLE_FILE));audio.listeners.playing();assert.match(n.detail,/George/);audio.listeners.ended();assert.match(n.detail,/completed/);n.recordedTest();audio.listeners.error();assert.equal(n.state,'error');}finally{n.destroy();}
});
test('private narrator controls are attached to story and game and expose accessible diagnostics',async()=>{
 const {narratorMarkup}=await import('../everlasting/private-narrator.js');
 const markup=narratorMarkup('data-oc');assert.match(markup,/data-oc="voice-test"/);assert.match(markup,/data-oc="voice-stop"/);assert.match(markup,/data-narrator-setting="network"/);assert.match(markup,/role="status"/);
 const story=await readFile(new URL('../everlasting/anniversary.js',import.meta.url),'utf8');const game=await readFile(new URL('../everlasting/secret-console.js',import.meta.url),'utf8');
 assert.match(story,/narratorMarkup\(\)/);assert.match(game,/narratorMarkup\('data-oc'\)/);assert.match(story,/narrator\.destroy\(\)/);assert.match(game,/narrator\.recordedTest\(\)/);
});


test('recorded British fallback uses only existing public reaction clips',async()=>{
 const {georgeReactionFile,PrivateNarrator}=await import('../everlasting/private-narrator.js');
 const categories=['story','keypad','radio','matrix','constellations','portal','time machine','command','patience','personal','final','switches'];
 for(const category of categories){assert.match(georgeReactionFile(category),/^reaction-[a-f0-9]+\.mp3$/);assert((await stat(asset('narration/'+georgeReactionFile(category)))).size>1024);}
 let audio;class FakeAudio{constructor(url){this.url=url;this.listeners={};audio=this;}addEventListener(k,v){this.listeners[k]=v;}play(){return Promise.reject(Object.assign(new Error('blocked'),{name:'NotAllowedError'}));}pause(){}removeAttribute(){}load(){}}
 const n=new PrivateNarrator({win:{Audio:FakeAudio}});
 try{assert.equal(n.speak('private caption',{reaction:'matrix'}),true);await Promise.resolve();await Promise.resolve();assert.equal(n.state,'blocked');assert(audio.url.endsWith(georgeReactionFile('matrix')));audio.play=()=>Promise.resolve();n.togglePause();audio.listeners.playing();assert.equal(n.state,'playing');audio.listeners.ended();assert.match(n.detail,/Full caption/);}finally{n.destroy();}
});
test('private voice upload verification is slot-safe and never returns signed URLs to the UI',async()=>{
 const {directorAudioSlots,directorAudioPath,checkDirectorAudio,uploadDirectorAudio,playDirectorAudio}=await import('../everlasting/director-audio.js');
 assert.equal(directorAudioSlots.length,10);assert.equal(new Set(directorAudioSlots).size,10);assert.throws(()=>directorAudioPath('../other'));
 const calls=[];const client={storage:{from(bucket){assert.equal(bucket,'ohana-director-audio');return {createSignedUrl:async path=>({data:path==='final.mp3'?null:{signedUrl:'https://example.invalid/private'},error:path==='final.mp3'?Error('sealed'):null}),upload:async(path,file)=>{calls.push(path);return {error:null};}}}}};
 const results=await checkDirectorAudio(client);assert.equal(results.filter(r=>r.available).length,9);assert(results.every(r=>Object.keys(r).sort().join(',')==='available,slot'));
 await assert.rejects(uploadDirectorAudio(client,'welcome',{name:'final.mp3',size:2048}),/matching welcome/);await uploadDirectorAudio(client,'welcome',{name:'welcome.mp3',size:2048});assert.deepEqual(calls,['welcome.mp3']);
 const n={serial:0,stop(){this.serial++},report(state){this.state=state},playRecording(){this.played=true;return true;}};assert.equal(await playDirectorAudio(client,n,'welcome'),true);assert(n.played);assert.equal(await playDirectorAudio(client,n,'final'),false);assert.equal(n.state,'unavailable');
});


test('only one current anniversary surprise is routed and all legacy entries are retired',async()=>{
 const {activeAnniversaryRoute}=await import('../everlasting/routes.js');
 const {anniversarySignal}=await import('../everlasting/countdown.js');
 for(const path of ['/final-transmission','/finale-rehearsal','/legacy-finale-rehearsal','/everlasting/play','/everlasting/adventure','/everlasting/practice','/everlasting/practice/scenes','/everlasting/practice/expedition','/everlasting/archive','/everlasting/world','/everlasting/original-film','/everlasting/replay/2','/everlasting/rehearse/0']){
  assert.equal(activeAnniversaryRoute(path,'player'),'/everlasting');assert.equal(activeAnniversaryRoute(path,'admin'),'/everlasting/command');assert.equal(activeAnniversaryRoute(path,null),'/everlasting');
 }
 for(const path of ['/everlasting','/everlasting/anniversary','/everlasting/anniversary-preview','/everlasting/command','/everlasting/progress'])assert.equal(activeAnniversaryRoute(path,'admin'),path);
 const before=await anniversarySignal(async()=>({server_time:'2026-12-14T23:59:59Z',premiere_at:'2020-01-01T00:00:00Z',on_air:true}));
 assert.equal(before.premiere_at,'2026-12-15T00:00:00Z');assert.equal(before.on_air,false);
 const after=await anniversarySignal(async()=>({server_time:'2026-12-15T00:00:00Z',on_air:false}));assert.equal(after.on_air,true);
 const teaser=await readFile(new URL('../everlasting/teaser.js',import.meta.url),'utf8');
 assert.equal((teaser.match(/class="ev-button ev-primary"/g)||[]).length,1);
 assert.doesNotMatch(teaser,/everlasting\/(?:practice|adventure|play|archive)/);
 const director=await readFile(new URL('../everlasting/anniversary-command.js',import.meta.url),'utf8');
 assert.match(director,/everlasting\/anniversary-preview/);assert.match(director,/everlasting\/progress/);
 assert.doesNotMatch(director,/everlasting\/(?:rehearse|adventure|practice)/);
});
