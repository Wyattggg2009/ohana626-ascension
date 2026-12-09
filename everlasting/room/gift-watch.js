// Consensual ephemeral scene sharing, plus separately approved element-restricted video.
// Scene mode sends no typed input or private gift text; video never captures other apps or audio.
import { roomArt, hardwareArt } from './room-art.js?v=hardware-5';
const enc=new TextEncoder(),dec=new TextDecoder();
const hex=b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
const bytes=s=>Uint8Array.from(s.match(/.{2}/g)||[],x=>parseInt(x,16));
async function keys(code){
 if(!/^[0-9A-F]{32}$/.test(code))throw Error('Enter the 32-character private code.');
 const raw=bytes(code), hash=await crypto.subtle.digest('SHA-256',raw);
 return {topic:'ohana-gift-view-'+hex(new Uint8Array(hash)),key:await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt'])};
}
async function seal(key,value){const iv=crypto.getRandomValues(new Uint8Array(12));return {iv:hex(iv),data:hex(new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(value))))) };}
async function open(key,payload){
 if(typeof payload?.iv!=='string'||!/^[0-9a-f]{24}$/.test(payload.iv)||typeof payload?.data!=='string'||payload.data.length>65536||!/^([0-9a-f]{2})+$/.test(payload.data))return null;
 try{return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(payload.iv)},key,bytes(payload.data))))}catch{return null}
}
const validScene=s=>typeof s==='string'&&s.length<=100;
const safeSnapshot=s=>({scene:validScene(s?.scene)?s.scene:'Game room',skin:typeof s?.skin==='string'&&/^[a-z-]{0,32}$/.test(s.skin)?s.skin:'',count:Math.max(0,Math.min(626,Number(s?.count)||0)),power:s?.power!==false,open:s?.open===true});
export function createGiftLink(client, role, {snapshot=()=>({}),onStatus=()=>{},onSnapshot=()=>{},onVideo=()=>{},captureElement=()=>null}={}){
 let channel=null,key=null,code='',timer=0,epoch=0,ready=false,ended=false,last=0,connecting=false,stream=null,peer=null,peerId='',captureHandle='',capturing=false,iceQueue=[];
 const viewerId=hex(crypto.getRandomValues(new Uint8Array(12)));
 const report=(message)=>onStatus({message,active:ready,connecting:capturing||connecting||Boolean(channel&&!ready),code,video:Boolean(stream)});
 async function send(kind,data={}){
  const ch=channel,k=key;if(!ready||!ch||!k)return;
  const payload=await seal(k,{kind,...data});
  if(ch===channel&&ready)await ch.send({type:'broadcast',event:'gift',payload});
 }
 function closePeer(){if(peer){peer.ontrack=null;peer.onicecandidate=null;peer.close();peer=null;}peerId='';iceQueue=[];onVideo(null);}
 function stopCapture(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}captureHandle='';if(role==='player')try{navigator.mediaDevices?.setCaptureHandleConfig?.({handle:'',permittedOrigins:[]});}catch{} }
 function makePeer(id){closePeer();peerId=id;const p=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});peer=p;p.onicecandidate=e=>{if(e.candidate&&peer===p)void send('ice',{to:id,candidate:e.candidate.toJSON()}).catch(()=>{});};if(role==='admin')p.ontrack=e=>{if(peer===p&&ready)onVideo(e.streams[0]||new MediaStream([e.track]));};else if(stream)stream.getTracks().forEach(t=>p.addTrack(t,stream));return p;}
 async function flushIce(p){for(const item of iceQueue.splice(0)){if(p===peer)try{await p.addIceCandidate(item)}catch{}}}
 async function handleVideo(message){
  if(role==='player'&&message.kind==='refresh'&&stream&&/^[0-9a-f]{24}$/.test(message.viewer||'')){if(peer&&peerId===message.viewer&& !['failed','closed'].includes(peer.connectionState))return;const p=makePeer(message.viewer);const offer=await p.createOffer();if(peer!==p)return;await p.setLocalDescription(offer);if(peer===p)await send('offer',{to:message.viewer,description:p.localDescription.toJSON()});}
  else if(role==='admin'&&message.kind==='offer'&&message.to===viewerId){const p=makePeer(viewerId);await p.setRemoteDescription(message.description);await flushIce(p);const answer=await p.createAnswer();if(peer!==p)return;await p.setLocalDescription(answer);if(peer===p)await send('answer',{to:viewerId,description:p.localDescription.toJSON()});}
  else if(role==='player'&&message.kind==='answer'&&peer&&message.to===peerId){await peer.setRemoteDescription(message.description);await flushIce(peer);}
  else if(message.kind==='ice'&&peer&&message.to===peerId){if(peer.remoteDescription)await peer.addIceCandidate(message.candidate);else iceQueue.push(message.candidate);}
 }
 function publish(){if(role==='player'&&!document.hidden)void send('state',{snapshot:safeSnapshot(snapshot())}).catch(()=>{});}
 async function stop(notify=true){
  const ch=channel,k=key;const wasReady=ready;epoch++;ready=false;connecting=false;capturing=false;closePeer();stopCapture();channel=null;key=null;code='';ended=false;clearInterval(timer);timer=0;last=0;onSnapshot(null);report('Not sharing / disconnected.');
  if(ch){try{if(notify&&wasReady&&role==='player'&&k)await ch.send({type:'broadcast',event:'gift',payload:await seal(k,{kind:'stop'})});}catch{}try{await client.removeChannel(ch)}catch{}}
 }
 async function connect(raw){
  if(channel||connecting)return;
  const ticket=++epoch;ended=false;connecting=true;code=raw;report('Connecting…');
  try{
   const pair=await keys(raw);if(ticket!==epoch)return;
   key=pair.key;const ch=client.channel(pair.topic,{config:{broadcast:{self:false}}});channel=ch;
   ch.on('broadcast',{event:'gift'},async({payload})=>{
    const message=await open(pair.key,payload);if(ticket!==epoch||!ready||!message||ended)return;
    if(role==='player'&&message.kind==='refresh')publish();
    try{await handleVideo(message)}catch{if(ticket===epoch&&role==='admin')report('Video unavailable on this network; game view continues.');}
    if(role==='admin'&&message.kind==='state'){last=Date.now();onSnapshot(safeSnapshot(message.snapshot));report('Live app view · updates every second');}
    if(role==='admin'&&message.kind==='stop'){ended=true;onSnapshot(null);void stop(false).then(()=>report('Bella stopped sharing.'));}
   });
   await new Promise((resolve,reject)=>{let settled=false;const timeout=setTimeout(()=>{if(!settled){settled=true;reject(Error('Connection timed out.'))}},12000);
    ch.subscribe(status=>{if(ticket!==epoch)return;if(status==='SUBSCRIBED'){ready=true;if(!settled){settled=true;clearTimeout(timeout);resolve()}else if(role==='player')publish();else void send('refresh',{viewer:viewerId}).catch(()=>{})}
    else if(['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(status)){ready=false;if(!settled){settled=true;clearTimeout(timeout);reject(Error('Live channel unavailable.'))}else{onSnapshot(null);report('Connection interrupted.')}}});
   });
   if(ticket!==epoch)return;connecting=false;
   report(role==='player'?(stream?'Sharing is ON · OHANA game video and progress':'Sharing is ON · only game scene and progress'):'Waiting for Bella to share.');
   if(role==='player'){publish();timer=setInterval(publish,1000);}else{await send('refresh',{viewer:viewerId});timer=setInterval(()=>{if(last&&Date.now()-last>5000){last=0;closePeer();onSnapshot(null);report('No recent app updates. Waiting for Bella.');}void send('refresh',{viewer:viewerId}).catch(()=>{});},3000);}
  }catch(error){if(ticket===epoch){await stop(false);report(error?.message||'Could not connect.');}}
 }
 async function startVideo(){
  if(role!=='player'||channel||connecting||capturing)return;
  const media=navigator.mediaDevices,element=captureElement();
  if(!element||!media?.getDisplayMedia||!media.setCaptureHandleConfig||!globalThis.RestrictionTarget?.fromElement){report('App-only video is not supported here. Use game view instead.');return;}
  const ticket=++epoch;capturing=true;report('Choose the current OHANA tab in the browser permission dialog.');
  let captured;
  try{
   captureHandle=hex(crypto.getRandomValues(new Uint8Array(16)));media.setCaptureHandleConfig({handle:captureHandle,exposeOrigin:true,permittedOrigins:[location.origin]});
   captured=await media.getDisplayMedia({video:{displaySurface:'browser',frameRate:12},audio:false,preferCurrentTab:true,selfBrowserSurface:'include',surfaceSwitching:'exclude',monitorTypeSurfaces:'exclude'});
   const track=captured.getVideoTracks()[0],handle=track?.getCaptureHandle?.();
   if(ticket!==epoch||!element.isConnected||track?.getSettings().displaySurface!=='browser'||handle?.handle!==captureHandle||handle?.origin!==location.origin||!track.restrictTo)throw Error('Select this OHANA tab on a supported browser. Nothing was transmitted.');
   await track.restrictTo(await RestrictionTarget.fromElement(element));
   if(ticket!==epoch||!element.isConnected)throw Error('Sharing cancelled.');
   stream=captured;capturing=false;track.addEventListener('ended',()=>void stop(),{once:true});track.addEventListener('capturehandlechange',()=>{if(track.getCaptureHandle()?.handle!==captureHandle)void stop();});
   await connect(hex(crypto.getRandomValues(new Uint8Array(16))).toUpperCase());
  }catch(error){captured?.getTracks().forEach(t=>t.stop());if(ticket===epoch){capturing=false;stopCapture();report(error?.message||'Video sharing not started.');}}
 }
 return {startVideo,start:()=>role==='player'?connect(hex(crypto.getRandomValues(new Uint8Array(16))).toUpperCase()):Promise.resolve(),join:raw=>role==='admin'?connect(String(raw).trim().toUpperCase()):Promise.resolve(),stop,refresh:()=>role==='player'?publish():void send('refresh',{viewer:viewerId}).catch(()=>{}),get active(){return Boolean(channel)||connecting;},get code(){return code;}};
}
export function giftSnapshotMarkup(target,s){
 if(!target)return;target.replaceChildren();
 if(!s){target.textContent='No live app view.';return;}
 const name=document.createElement('h3');name.textContent=s.scene;
 const art=document.createElement('div');art.className='er-watch-art';
 // Only known artwork from the local catalog; arbitrary supplied strings are never used as markup.
 if(s.skin&&roomArt(s.skin))art.innerHTML=roomArt(s.skin,true);
 else art.innerHTML=hardwareArt(s.open?'switchboard':'dial');
 const stat=document.createElement('p');stat.textContent=s.count+' / 626 endings · '+(s.power?'Power on':'Power off')+' · '+(s.open?'Chambers unlocked':'Chambers locked');
 target.append(name,art,stat);
}
export function mountGiftViewer(container,client){
 container.innerHTML='<section class="er-watch-box"><h2>Live gift view</h2><p>Bella must turn on sharing in the game and send you her private code. This shows her live game view. If Bella explicitly approves supported OHANA-only video, it will appear here as well.</p><label>Private session code <input data-watch-code autocomplete="off" maxlength="32" spellcheck="false"></label><div class="er-watch-actions"><button type="button" data-watch="join">Connect</button><button type="button" data-watch="refresh">Refresh now</button><button type="button" data-watch="stop">Disconnect</button></div><p data-watch-status role="status">Disconnected.</p><video data-watch-video autoplay playsinline muted controls hidden style="width:100%;max-width:900px"></video><div data-watch-view>No live app view.</div></section>';
 const input=container.querySelector('[data-watch-code]'),status=container.querySelector('[data-watch-status]'),view=container.querySelector('[data-watch-view]');
 const video=container.querySelector('[data-watch-video]');
 const link=createGiftLink(client,'admin',{onStatus:s=>{status.textContent=s.message;},onSnapshot:s=>{giftSnapshotMarkup(view,s);if(!s){video.srcObject=null;video.hidden=true;}},onVideo:stream=>{video.srcObject=stream;video.hidden=!stream;if(stream)void video.play().catch(()=>{});}});
 const click=e=>{const cmd=e.target.closest('[data-watch]')?.dataset.watch;if(cmd==='join')void link.join(input.value);if(cmd==='refresh')link.refresh();if(cmd==='stop')void link.stop();};
 container.addEventListener('click',click);
 return ()=>{container.removeEventListener('click',click);void link.stop();};
}
