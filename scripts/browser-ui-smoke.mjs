// Headless browser smoke test against synthetic private data; no production credentials or writes.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
const root=process.cwd(),mime={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.mp3':'audio/mpeg','.webp':'image/webp'};
const harness='<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/season.css"><link rel="stylesheet" href="/everlasting/everlasting.css"><link rel="stylesheet" href="/everlasting/secret-console.css"></head><body><div id="app"></div></body></html>';
const server=createServer(async(req,res)=>{try{const url=new URL(req.url,'http://localhost');if(url.pathname==='/test-ui'){res.writeHead(200,{'Content-Type':'text/html'});return res.end(harness);}const file=resolve(root,'.'+decodeURIComponent(url.pathname));if(!file.startsWith(root+sep))throw Error('bad path');const bytes=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'});res.end(bytes);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const [name,width,height,touch] of [['Chromebook-like',1366,768,false],['Phone-like',390,844,true],['Small-phone',320,667,true],['Landscape-phone',844,390,true]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{window.Worker=class{postMessage(d){if(d.type==='warm'){queueMicrotask(()=>this.onmessage?.({data:{type:'ready'}}));}if(d.type==='speak'){fetch('/everlasting/world-assets/narration/reaction-2576db07667c00991ec1.mp3').then(r=>r.blob()).then(wav=>this.onmessage?.({data:{type:'audio',id:d.id,wav}}));}}terminate(){}};let current;const voices=[{name:'Test British',lang:'en-GB',localService:true}];Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>voices,addEventListener(){},removeEventListener(){},cancel(){current=null},resume(){},pause(){},speak(u){current=u;setTimeout(()=>{if(current===u)u.onstart?.()},10)}}});window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};});
  await page.goto(base+'/test-ui');
  await page.evaluate(async()=>{const {mountAnniversary}=await import('/everlasting/anniversary.js');const story={title:'Synthetic test',subtitle:'Test only',start:'intro',scenes:{intro:{title:'Test scene',chapter:'Test chapter',narration:'This is a test narration.',choices:[['Next','next']]},next:{title:'Next scene',chapter:'Test chapter',narration:'Another test line.',choices:[]}},console:{title:'Test console',intro:'Test console intro',controls:[{id:'red',kind:'red',label:'Red switch'}],messages:{red:'Pressed'},endings:[{id:'red-one',title:'Test outcome',text:'Test outcome narration.',condition:{type:'count',id:'red',value:1}},{id:'true',title:'Final',text:'Sealed',condition:{type:'key'},final:true}]}};
   const client={storage:{from(){return {createSignedUrl:async()=>({data:{signedUrl:new URL('/everlasting/world-assets/narration/reaction-2576db07667c00991ec1.mp3',location.href).href}})}}},auth:{getSession:async()=>({data:{session:{user:{id:'test'}}}})},from(table){return {select(){return this},eq(){return Promise.resolve({data:[]})},maybeSingle:async()=>({data:{story}}),upsert:async()=>({error:null})}}};window.unmountTest=mountAnniversary(document.getElementById('app'),{client,role:'admin'});});
  await page.locator('.ohana-story-body h1').waitFor();
  await page.locator('.ohana-director-audio details summary').click();await page.locator('[data-secret="director-check"]').click();await page.locator('[data-director-check-results]').filter({hasText:'10 / 10 clips available'}).waitFor();
  await page.locator('[data-secret="director-welcome"]').click();await page.locator('[data-narrator-status]').filter({hasText:/Playing|Resume audio|Personal message completed/}).waitFor();await page.locator('[data-secret="voice-stop"]').click();
  await page.locator('[data-secret="listen"]').click();await page.locator('[data-narrator-status]').filter({hasText:/Playing George|Resume audio/}).waitFor();
  if((await page.locator('[data-secret="voice-pause"]').innerText())==='Resume audio'){await page.locator('[data-secret="voice-pause"]').click();await page.locator('[data-narrator-status]').filter({hasText:'Playing George'}).waitFor();}await page.locator('[data-secret="voice-pause"]').click();assert.match(await page.locator('[data-narrator-status]').innerText(),/paused/i);
  await page.locator('[data-secret="voice-stop"]').click();assert.match(await page.locator('[data-narrator-status]').innerText(),/stopped/i);
  await page.locator('[data-secret="choice"]').click();assert.match(await page.locator('.ohana-story-body h1').innerText(),/Next scene/);
  await page.locator('[data-secret="console"]').click();await page.locator('.oc-physical-stage').waitFor();
  await page.locator('[data-stage-save]').filter({hasText:'Discoveries synced'}).waitFor();

  const gear=page.locator('.oc-settings>summary');
  await gear.click();await page.locator('.oc-settings-panel').waitFor();
  assert(await page.locator('.oc-settings-panel [data-stage="quality"]').isVisible());
  await page.locator('.oc-settings-panel [data-stage="settings-close"]').click();
  assert.equal(await page.locator('.oc-settings-panel').isVisible(),false);
  assert(await page.locator('.oc-control-deck').isVisible(),'Control deck must be visible on entry');
  const adjacent=await page.evaluate(()=>{const m=document.querySelector('.oc-stage-window').getBoundingClientRect(),a=document.querySelector('.oc-stage-actions').getBoundingClientRect(),d=document.querySelector('.oc-control-deck').getBoundingClientRect();return Math.abs(a.top-m.bottom)<8&&(Math.abs(d.left-a.right)<24||d.top>=m.bottom);});assert(adjacent,'Monitor actions and control deck must be adjacent');
  await page.locator('.oc-console [data-oc="red"]').click();await page.locator('[data-stage-transcript]').filter({hasText:'Test outcome'}).waitFor();
  await page.locator('.oc-stage-actions [data-oc="reset"]').click();
  await page.locator('.oc-stage-actions [data-oc="tab-archive"]').click();await page.locator('.oc-journal').waitFor();assert.match(await page.locator('.oc-journal').innerText(),/Test outcome/);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Horizontal page overflow');
  const audio=await page.evaluate(async()=>{const {SAMPLE_FILE}=await import('/everlasting/private-narrator.js');const r=await fetch('/everlasting/world-assets/narration/'+SAMPLE_FILE);if(!r.ok)return 0;const ctx=new AudioContext();try{return (await ctx.decodeAudioData(await r.arrayBuffer())).duration;}finally{await ctx.close();}});assert(audio>.2,'Recorded George clip failed browser decoding');
  await page.evaluate(()=>window.unmountTest());await page.evaluate(async()=>{const {mountAnniversary}=await import('/everlasting/anniversary.js');window.unmountTest=mountAnniversary(document.getElementById('app'),{client:{from(){return {select(){return this},maybeSingle:async()=>({data:null,error:null})}}},role:'player'});});await page.locator('h1').filter({hasText:'Sealed until the premiere'}).waitFor();assert.equal(await page.locator('[data-secret="director-welcome"]').count(),0);await page.evaluate(()=>window.unmountTest());assert.deepEqual(errors,[]);console.log(name+': story choices, narrator controls, console reset, archive, responsive layout and actual MP3 decode passed');await context.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));}
