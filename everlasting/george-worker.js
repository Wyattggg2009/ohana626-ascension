// George runs in a dedicated worker: no browser speech service or narration API.
// Only model/runtime assets are fetched. Story text is supplied to local inference.
let modelPromise,latest=null,running=false;
const MODEL='onnx-community/Kokoro-82M-v1.0-ONNX';
const VOICE='bm_george';
async function model(){
 if(!modelPromise)modelPromise=(async()=>{
  // The browser export loads George’s voice weights over HTTP.
  const {KokoroTTS}=await import('https://esm.sh/kokoro-js@1.2.1?bundle&conditions=browser');
  return KokoroTTS.from_pretrained(MODEL,{dtype:'q8',device:'wasm'});
 })();
 return modelPromise;
}
function speed(line){
 if(/^(oh\b|well\b|good grief\b|naturally\b|of course\b|brilliant\b)/i.test(line))return .84;
 if(/\?$/.test(line))return .89;
 if(/!$/.test(line))return 1.01;
 if(/\b(apparently|paperwork|budget|imaginary|complaint|technically|ridiculous)\b/i.test(line))return .86;
 return .94;
}
function wavBlob(chunks,rate){
 const count=chunks.reduce((n,a)=>n+a.length,0),buffer=new ArrayBuffer(44+count*2),v=new DataView(buffer);
 const put=(offset,s)=>{for(let i=0;i<s.length;i++)v.setUint8(offset+i,s.charCodeAt(i));};
 put(0,'RIFF');v.setUint32(4,36+count*2,true);put(8,'WAVE');put(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);put(36,'data');v.setUint32(40,count*2,true);
 let offset=44;for(const a of chunks)for(const sample of a){const x=Math.max(-1,Math.min(1,Number.isFinite(sample)?sample:0));v.setInt16(offset,x<0?x*32768:x*32767,true);offset+=2;}
 return new Blob([buffer],{type:'audio/wav'});
}
function split(text){return text.split(/(?<=[.!?])\s+/).flatMap(s=>{const out=[];let cur='';for(const w of s.trim().split(/\s+/)){if(cur&&cur.length+w.length>200){out.push(cur);cur='';}cur+=(cur?' ':'')+w;}if(cur)out.push(cur);return out;});}
async function drain(){
 if(running)return;running=true;
 try{while(latest){const job=latest;try{
  const tts=await model();if(latest!==job)continue;
  const chunks=[];let rate=24000;
  for(const sentence of split(job.text)){if(latest!==job)break;const a=await tts.generate(sentence,{voice:VOICE,speed:speed(sentence)});if(latest!==job)break;rate=a.sampling_rate||24000;if(!a.audio?.length)throw Error('Empty George audio');chunks.push(a.audio,new Float32Array(Math.round(rate*.16)));}
  if(latest===job){latest=null;self.postMessage({type:'audio',id:job.id,wav:wavBlob(chunks,rate)});}
 }catch{if(latest===job){latest=null;self.postMessage({type:'error',id:job.id});}}}}finally{running=false;}
}
self.onmessage=({data:d})=>{if(d.type==='cancel'){latest=null;return;}if(d.type==='warm'){model().then(()=>self.postMessage({type:'ready'})).catch(()=>{if(!latest)self.postMessage({type:'warm-error'});});return;}if(d.type==='speak'&&typeof d.text==='string'&&d.text.trim()){latest=d;drain();}};
