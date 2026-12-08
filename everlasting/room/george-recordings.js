export const georgeBucket='ohana-george-voice';
export const finalGeorgeIntro="Well, Bella. You have done it. Against all reasonable engineering advice, the final transmission is ready. I shall leave the next part to Wyatt.";
export async function georgeRecordingPath(text,scope='ending'){
 if(!['ending','final'].includes(scope)||typeof text!=='string'||!text.trim())return null;
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
 return scope+'/'+Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')+'.mp3';
}
export function georgeResolver(client){
 return async (text,scope)=>{
  if(!client?.storage||!scope)return null;
  const path=await georgeRecordingPath(text,scope);if(!path)return null;
  const {data,error}=await client.storage.from(georgeBucket).createSignedUrl(path,120);
  return !error&&data?.signedUrl?data.signedUrl:null;
 };
}
