import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require('playwright');
const fixture=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/season.css"><main>OHANA TEST</main><script type="module">
import * as watch from '/live-share.js';
const role=location.pathname.endsWith('director')?'admin':'player';
let route='/case/12',step=1;
window.attempts=0;window.wire=[];
Object.defineProperty(document,'hidden',{value:false,writable:true,configurable:true});
const fake={channel(topic){
 window.attempts++;
 const bc=new BroadcastChannel(topic),api={
  on(_,__,fn){bc.onmessage=message=>fn(message.data);},
  subscribe(fn){setTimeout(()=>fn('SUBSCRIBED'),0);},
  async send(message){window.wire.push(message);bc.postMessage(message);},close(){bc.close();}
 };return api;
},async removeChannel(ch){ch.close()}};
watch.configureLiveShare(fake,()=>({role,director:role==='admin',card:role==='player'?watch.watchCard(route,step):null}));
watch.refreshLiveShare();
window.change=(p,s)=>{route=p;step=s;watch.notifyLiveRoute()};
window.hide=()=>{document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));};
window.cryptoChecks=async()=>{
 const a=await watch.watchSecrets('a'.repeat(32)),b=await watch.watchSecrets('b'.repeat(32));
 const p=await watch.sealWatch(a.key,{kind:'test'});
 return a.topic!==b.topic&&!a.topic.includes('a'.repeat(32))&&!(await watch.openWatch(b.key,p))&&(await watch.openWatch(a.key,p)).kind==='test'&&watch.watchCard('/everlasting/anniversary')===null&&watch.watchCard('/evidence/12/dispatch?answer=secret')===null;
};
</script>`;
const server=http.createServer((req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname;
 if(p==='/live-share.js'||p==='/season.css'){
  res.setHeader('content-type',p.endsWith('.js')?'text/javascript':'text/css');
  return fs.createReadStream(new URL('..'+p,import.meta.url)).pipe(res);
 }
 res.setHeader('content-type','text/html');res.end(fixture);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
let b;
try{
 b=await chromium.launch({headless:true,...(process.env.PACK_TEST_CHROMIUM?{executablePath:process.env.PACK_TEST_CHROMIUM,args:['--no-zygote','--single-process']}: {})});
 const ctx=await b.newContext({viewport:{width:320,height:568}}),player=await ctx.newPage(),director=await ctx.newPage();
 await player.goto(origin+'/player');await director.goto(origin+'/director');
 const panel=player.getByRole('region',{name:'Watch Together'});
 await player.getByRole('button',{name:'Share OHANA',exact:true}).waitFor();
 const box=await panel.boundingBox();assert.ok(box.width<=300&&box.x>=0&&box.y>=0&&box.y+box.height<=568);
 assert.equal(await player.evaluate(()=>window.attempts),0,'opening a page must not publish or connect');
 assert.equal(await player.evaluate(()=>window.cryptoChecks()),true);
 await player.getByRole('button',{name:'Share OHANA',exact:true}).click();
 await player.getByRole('button',{name:'Remember this device'}).click();
 const code=await player.locator('.ohanaWatchCode').textContent();assert.match(code,/^[A-F0-9]{32}$/);
 await director.getByRole('button',{name:'Watch Together',exact:true}).click();
 await director.getByRole('textbox',{name:'Bella’s pairing code'}).fill(code);
 await director.getByRole('button',{name:'Connect',exact:true}).click();
 await director.getByText('Case 12 · Step 2',{exact:true}).waitFor();
 await player.evaluate(()=>window.change('/evidence/12/dispatch',2));
 await director.getByText('Case 12 · Dispatch · Step 3',{exact:true}).waitFor();
 assert.equal(await player.evaluate(()=>window.wire.every(x=>Object.keys(x.payload).sort().join(',')==='data,iv')),true);
 await player.evaluate(()=>window.hide());
 await director.getByText('Bella stopped sharing. Waiting for her to resume.',{exact:true}).waitFor();
 await player.reload();
 await player.getByRole('button',{name:'Resume sharing'}).waitFor();
 assert.equal(await player.evaluate(()=>window.attempts),0,'stored pairing must not start on reload');
 await player.getByRole('button',{name:'Resume sharing'}).click();
 await director.getByText('Case 12 · Step 2',{exact:true}).waitFor();
 await player.evaluate(()=>window.change('/vault',0));
 await director.getByText('Bella stopped sharing. Waiting for her to resume.',{exact:true}).waitFor();
 assert.equal(await player.locator('#ohana-watch-widget').isVisible(),false,'no private or finale routes are shared');
 await player.evaluate(()=>localStorage.removeItem('ohana-watch-v2-pairing'));
 const secondDevice=await ctx.newPage();await secondDevice.goto(origin+'/player');
 await secondDevice.getByText('Use an existing pairing',{exact:true}).click();
 await secondDevice.getByRole('textbox',{name:'Existing pairing code'}).fill(code);
 assert.equal(await secondDevice.evaluate(()=>window.attempts),0,'typing a code does not start sharing');
 await secondDevice.getByRole('button',{name:'Share with this code',exact:true}).click();
 await director.getByText('Case 12 · Step 2',{exact:true}).waitFor();

 console.log('320px Watch Together: explicit start, encrypted live scope, protected routes, stop/background, and explicit resume passed.');
}finally{if(b)await b.close();await new Promise(r=>server.close(r));}
