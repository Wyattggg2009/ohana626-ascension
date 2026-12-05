import { mountTeaser } from './teaser.js';
import { mountRun, noticePage } from './event.js?v=cinematic';
import { mountDirector } from './director.js?v=cinematic';
import { mountMuseum } from './museum.js';

export function mountEverlasting(host, route, { client, role, rpc, chapters }) {
  const signIn = '<a class="ev-button ev-primary" href="#/login">Secure sign in ↗</a>';
  const exit = '<a class="ev-button ev-secondary" href="#/everlasting">Return to station</a>';
  const request = (action, data = {}) => rpc('everlasting_call',{ p_action:action,p_data:data });
  const bucket = () => client.storage.from('ohana-everlasting');
  const stills = new Map();
  const asset = async path => {
    if (stills.has(path)) return stills.get(path);
    const { data,error } = await bucket().createSignedUrl(path,120);
    if (!error) return data.signedUrl;
    const embedded = await request('artwork',{ path });
    if (embedded?.content) {
      const image = 'data:image/webp;base64,' + embedded.content;
      stills.set(path,image);
      return image;
    }
    throw error;
  };
  if (route === '/everlasting') return mountTeaser(host,{ getStatus:() => rpc('everlasting_signal'), signedIn:Boolean(role), director:role==='admin' });
  if (!role) {
    noticePage(host,'OHANA clearance required','Sign in with your existing agent name and password.',signIn + exit);
    return () => {};
  }
  if (route === '/everlasting/command' && role === 'admin') return mountDirector(host,{
    request, upload:async (path,file) => {
      if (!file || !file.size || file.size > 25000000) throw Error('Choose a media file under 25 MB.');
      const { error } = await bucket().upload(path,file,{ upsert:true, cacheControl:'0' });
      if (error) throw error;
    }
  });
  const preview = route === '/finale-rehearsal' ? [route] : route.match(/^\/everlasting\/rehearse(?:\/(\d{1,3}))?$/);
  if (preview && role === 'admin') return mountRun(host,{
    request,asset,mode:'preview',previewPosition:preview[1] === undefined ? undefined : Number(preview[1])
  });
  if (route === '/everlasting/play' && role === 'player') return mountRun(host,{ request,asset,mode:'live' });
  if (route === '/everlasting/archive' && role === 'player') return mountMuseum(host,{ request,asset,chapters });
  const replay = route.match(/^\/everlasting\/replay\/(\d{1,3})$/);
  if (replay && role === 'player') return mountRun(host,{ request,asset,mode:'live',replay:Number(replay[1]) });
  noticePage(host,'Access sealed','This station requires the appropriate agent clearance.',exit);
  return () => {};
}
