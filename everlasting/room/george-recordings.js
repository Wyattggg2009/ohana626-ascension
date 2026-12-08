export const georgeBucket='ohana-george-voice';
export const finalGeorgeIntro="Well, Bella. You have done it. Against all reasonable engineering advice, the final transmission is ready. I shall leave the next part to Wyatt.";
export async function georgeRecordingPath(text,scope='ending'){
 if(!['ending','final'].includes(scope)||typeof text!=='string'||!text.trim())return null;
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
 return scope+'/'+Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')+'.mp3';
}
export function georgeResolver(client){
 const resolve=async (text,scope)=>{
  if(!client?.storage||!scope)return null;
  const path=await georgeRecordingPath(text,scope);if(!path)return null;
  const {data,error}=await client.storage.from(georgeBucket).createSignedUrl(path,120);
  return !error&&data?.signedUrl?data.signedUrl:null;
 };
 resolve.studio=studioResolver(client);
 return resolve;
}

// Studio v2 is a separate library. The final readiness object is uploaded only
// after the Director's renderer verifies every required clip. Until then the
// existing narrator remains available, and the original library is untouched.
export const studioVoiceTag='ohana-studio-v2:';
export const studioReadyText='OHANA STUDIO V2 LIBRARY READY';
export const studioRecordingPath=(text,scope='ending')=>georgeRecordingPath(studioVoiceTag+text,scope);
export function studioResolver(client){
 let ready=false, checkedAt=-Infinity, checking=null;
 const signed=async path=>{
  if(!client?.storage||!path)return null;
  const {data,error}=await client.storage.from(georgeBucket).createSignedUrl(path,120);
  return !error&&data?.signedUrl?data.signedUrl:null;
 };
 return async (text,scope='ending')=>{
  if(!client?.storage)return {active:false,url:null};
  if(!ready&&performance.now()-checkedAt>30000){
   checking??=(async()=>{try{ready=Boolean(await signed(await studioRecordingPath(studioReadyText)));}catch{}finally{checkedAt=performance.now();checking=null;}})();
   await checking;
  }
  if(!ready)return {active:false,url:null};
  try{return {active:true,url:await signed(await studioRecordingPath(text,scope||'ending'))};}
  catch{return {active:true,url:null};}
 };
}
