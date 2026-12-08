import { mountAnniversary } from './anniversary.js?v=george-all-1';
import { mountTeaser } from './teaser.js?v=single-gift';
import { mountAnniversaryCommand } from './anniversary-command.js?v=1';
import { mountProgress } from './progress.js?v=admin-signout-1';
import { eventSignIn } from './entry.js';
import { readLocal, roomCacheKey, roomClient } from './room/connection.js';
import { noticePage } from './event.js?v=storybook-1';

// Retired surprise URLs always lead to the single premiere, never old playable content.
export function activeAnniversaryRoute(route,role){
 if(route==='/final-transmission'||route==='/finale-rehearsal'||route==='/legacy-finale-rehearsal'||/^\/everlasting\/(?:adventure|practice|play|rehearse|archive|world|original-film|replay)(?:\/|$)/.test(route))
  return role==='admin'?'/everlasting/command':'/everlasting';
 return route;
}
function roomOrLegacy(host,{client,role,getStatus},command=false,finalePreview=false){
 const mode=role==='admin'?'preview':'live';
 let active=true,unmount;
 function legacy(){
  if(!active)return;
  unmount?.();
  unmount=command ? mountAnniversaryCommand(host,{getStatus}) : mountAnniversary(host,{client,role});
 }
 async function open(){
  try {
   if(command){
    const {mountRoomDirector}=await import('./room/director.js?v=george-1');
    if(active)unmount=mountRoomDirector(host,{client,onLegacy:legacy});
    return;
   }
   let enabled;
   try{enabled=(await roomClient(client,mode)('entry')).enabled;}
   catch(error){
    if(error.code==='PGRST202'){legacy();return;}
    const {data}=await client.auth.getSession();
    if(mode!=='live'||!data?.session?.user?.id||
        !readLocal(roomCacheKey(mode,data.session.user.id)+':accessible')?.config)throw error;
    enabled=true;
   }
   if(!enabled){legacy();return;}
   const {mountRoom}=await import('./room/room.js?v=george-1');
   if(active)unmount=mountRoom(host,{client,mode,finalePreview});
  }catch{
   if(!active)return;
   noticePage(host,'Room unavailable','Reconnect to the anniversary vault and try again.','<button type="button" class="ev-button ev-primary" data-room-retry>Retry</button>');
   host.querySelector('[data-room-retry]')?.addEventListener('click',open,{once:true});
  }
 }
 noticePage(host,'Checking clearance','Contacting the anniversary vault.');
 void open();
 return ()=>{active=false;unmount?.();};
}

export function mountEverlasting(host,route,{client,role,rpc}){
 const getStatus=()=>rpc('everlasting_signal');
 const current=activeAnniversaryRoute(route,role);
 if(current!==route){location.hash='#'+current;return ()=>{};}
 const exit='<a class="ev-button ev-secondary" href="#/everlasting">Return to station ↗</a>';
 if(route==='/'||route==='/everlasting')return mountTeaser(host,{getStatus,signedIn:Boolean(role),director:role==='admin'});
 if(!role){noticePage(host,'OHANA clearance required','Sign in to access your anniversary surprise.','<a class="ev-button ev-primary" href="'+eventSignIn(route)+'">Secure sign in ↗</a> '+exit);return ()=>{};}
 if((route==='/everlasting/anniversary'&&role==='player')||(route==='/everlasting/anniversary-preview'&&role==='admin'))return roomOrLegacy(host,{client,role,getStatus});
 if(route==='/everlasting/anniversary-finale-preview'&&role==='admin')return roomOrLegacy(host,{client,role,getStatus},false,true);
 if(route==='/everlasting/command'&&role==='admin')return roomOrLegacy(host,{client,role,getStatus},true);
 if(route==='/everlasting/progress'&&role==='admin')return mountProgress(host,{rpc});
 if(route==='/everlasting/progress'&&role!=='admin'){noticePage(host,'Director sign-in required','This page contains private answers. Sign out and switch accounts.','<button type="button" class="ev-button ev-primary" data-act="logout">Sign out and switch account</button> '+exit);return ()=>{};}
 noticePage(host,'Access sealed','This station requires the appropriate agent clearance.',exit);
 return ()=>{};
}
