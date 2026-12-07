import { mountTeaser } from './teaser.js?v=expedition';
import { mountRun, noticePage } from './event.js?v=expedition';
import { mountDirector } from './director.js?v=expedition';
import { checkPrivateMedia } from './private-media.js';
import { practiceScenes } from './practice.js';
import { mountMuseum } from './museum.js?v=expedition';

export function mountEverlasting(host, route, { client, role, rpc, chapters }) {
  const signIn = '<a class="ev-button ev-primary" href="#/login">Secure sign in ↗</a>';
  const exit = '<a class="ev-button ev-secondary" href="#/everlasting">Return to station</a>';
  const request = (action, data = {}) => rpc('everlasting_call',{ p_action:action,p_data:data });
  const bucket = () => client.storage.from('ohana-everlasting');
  const currentMedia = new Map();
  const loadAsset = async path => {
    const { data,error } = await bucket().createSignedUrl(path,120);
    if (!error && data?.signedUrl) return data.signedUrl;
    const embedded = await request('artwork',{ path });
    if (embedded?.content) return 'data:image/webp;base64,' + embedded.content;
    throw error ?? Error('Private media unavailable.');
  };
  const asset = path => {
    const now = Date.now();
    for (const [key,value] of currentMedia) if (value.expires <= now) currentMedia.delete(key);
    if (currentMedia.has(path)) return currentMedia.get(path).url;
    const url = loadAsset(path);
    currentMedia.set(path, { url, expires:now+90000 });
    url.catch(() => {
      if (currentMedia.get(path)?.url === url) currentMedia.delete(path);
    });
    return url;
  };
  if (route === '/everlasting') return mountTeaser(host,{ getStatus:() => rpc('everlasting_signal'), signedIn:Boolean(role), director:role==='admin' });
  if (route === '/everlasting/practice' || route === '/everlasting/practice/expedition') {
    const practiceStart=route.endsWith('/expedition') ? practiceScenes.findIndex(scene=>scene.world?.location==='grotto') : 0;
    return mountRun(host,{ mode:'practice',practiceScenes,practiceStart });
  }
  if (!role) {
    noticePage(host,'OHANA clearance required','Sign in with your existing agent name and password.',signIn + exit);
    return () => {};
  }
  if (route === '/everlasting/command' && role === 'admin') return mountDirector(host,{
    request,
    upload:async ({path,file,type}, replace) => {
      const { error } = await bucket().upload(path,file,{ upsert:replace,cacheControl:'0',contentType:type });
      if (error) throw error;
    },
    checkMedia:(paths, signal) => checkPrivateMedia(bucket(),paths,request,signal)
  });
  const preview = route === '/finale-rehearsal' ? [route] : route.match(/^\/everlasting\/rehearse(?:\/(\d{1,3}))?$/);
  if (preview && role === 'admin') return mountRun(host,{
    request,asset,mode:'preview',previewPosition:preview[1] === undefined ? undefined : Number(preview[1])
  });
  if (route === '/everlasting/play' && role === 'player') return mountRun(host,{ request,asset,mode:'live' });
  if (['/everlasting/archive','/everlasting/world'].includes(route) && role === 'player') return mountMuseum(host,{ request,asset,chapters });
  const replay = route.match(/^\/everlasting\/replay\/(\d{1,3})$/);
  if (replay && role === 'player') return mountRun(host,{ request,asset,mode:'live',replay:Number(replay[1]) });
  noticePage(host,'Access sealed','This station requires the appropriate agent clearance.',exit);
  return () => {};
}
