import { mountAnniversary } from './anniversary.js?v=milestone-voice';
import { mountAdventure } from './adventure.js?v=storybook-1';
import { eventSignIn } from './entry.js?v=secret-1';
import { mountTeaser } from './teaser.js?v=voice-studio-2';
import { mountRun, noticePage } from './event.js?v=storybook-1';
import { mountDirector } from './director.js?v=secret-1';
import { mountProgress } from './progress.js?v=admin-signout-1';
import { checkPrivateMedia } from './private-media.js';
import { html, stationHeader } from './ui.js';
import { practiceScenes, practiceStartAt } from './practice.js';
import { mountMuseum } from './museum.js?v=narrator-3';

export function mountEverlasting(host, route, { client, role, rpc, chapters, openOriginal }) {
  const signIn = '<a class="ev-button ev-primary" href="'+eventSignIn(route)+'">Secure sign in ↗</a>';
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
  if (route === '/' || route === '/everlasting') return mountTeaser(host,{ getStatus:() => rpc('everlasting_signal'), signedIn:Boolean(role), director:role==='admin' });
  if (route === '/everlasting/adventure') return mountAdventure(host);
  const practice = route.match(/^\/everlasting\/practice(?:\/([^/]+))?$/);
  if (practice) {
    const id = practice[1];
    const practiceStart = practiceStartAt(id);
    if (practiceStart >= 0) return mountRun(host,{ mode:'practice',practiceScenes,practiceStart });
    host.innerHTML = `<main class="ev ev-command">
      ${stationHeader('#/everlasting','Premiere station',false)}
      <section class="ev-workspace ev-rehearsal-picker">
        <h1>Rehearsal scenes</h1>
        ${id !== 'scenes' ? '<p>That scene link is unavailable. Choose a scene below.</p>' : '<p>Choose where to start testing. You can continue through the remaining scenes.</p>'}
        <nav class="ev-desk-grid" aria-label="Rehearsal scenes">
          ${practiceScenes.filter(scene=>scene.id).map(scene=>`<a class="ev-desk-card ev-rehearsal-card"
            href="#/everlasting/practice/${scene.id}"><strong>${html(scene.title)}</strong><span>${html(scene.caption)}</span></a>`).join('')}
        </nav>
      </section>
    </main>`;
    host.querySelector('h1').tabIndex=-1;
    host.querySelector('h1').focus();
    return () => {};
  }
  if (!role) {
    noticePage(host,'OHANA clearance required','Sign in with your existing agent name and password.',signIn + exit);
    return () => {};
  }
  if ((route === '/everlasting/anniversary' && role === 'player') || (route === '/everlasting/anniversary-preview' && role === 'admin')) return mountAnniversary(host,{client,role});
  if (route === '/everlasting/progress' && role === 'admin') return mountProgress(host,{rpc});
  if (route === '/everlasting/progress' && role !== 'admin') {
    noticePage(host,'Director sign-in required','This page contains private answers. Sign out of the player account and sign in as Wyatt / Director.', '<button type="button" class="ev-button ev-primary" data-act="logout">Sign out and switch account</button> '+exit);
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
  if (route === '/everlasting/original-film' && role === 'player') {
    let active=true;
    const archive='<a class="ev-button ev-secondary" href="#/everlasting/archive">Return to archive ↗</a>';
    noticePage(host,'Opening the original film','Checking your Memory Archive access.');
    request('availability').then(access=>{
      if (!active) return;
      if (access?.completed) openOriginal();
      else noticePage(host,'Original film sealed','Complete the live event to unlock the original film.',exit);
    }).catch(()=>{
      if (active) noticePage(host,'Archive unavailable','The connection could not confirm your access. Try again from the archive.',archive);
    });
    return ()=>{ active=false; };
  }
  if (route === '/everlasting/play' && role === 'player') return mountRun(host,{ request,asset,mode:'live',getStatus:()=>rpc('everlasting_signal') });
  if (['/everlasting/archive','/everlasting/world'].includes(route) && role === 'player') return mountMuseum(host,{ request,asset,chapters });
  const replay = route.match(/^\/everlasting\/replay\/(\d{1,3})$/);
  if (replay && role === 'player') return mountRun(host,{ request,asset,mode:'live',replay:Number(replay[1]) });
  noticePage(host,'Access sealed','This station requires the appropriate agent clearance.',exit);
  return () => {};
}
