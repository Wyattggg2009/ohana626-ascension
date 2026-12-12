import { mountTeaser } from './teaser.js?v=premiere-night2-riddles';
import { mountProgress } from './progress.js?v=admin-signout-1';
import { eventSignIn } from './entry.js';
import { noticePage } from './event.js?v=storybook-1';

// Retired surprise URLs always lead to the single premiere, never old playable content.
export function activeAnniversaryRoute(route,role){
 if(route==='/final-transmission'||route==='/finale-rehearsal'||route==='/legacy-finale-rehearsal'||/^\/everlasting\/(?:adventure|practice|play|rehearse|archive|world|original-film|replay)(?:\/|$)/.test(route))
  return role==='admin'?'/everlasting/command':'/everlasting';
 return route;
}
// The rebuilt room is the only playable anniversary experience.
function mountCurrentRoom(host,{client,role},command=false,finalePreview=false){
 const mode=role==='admin'?'preview':'live';
 let active=true,unmount;
 async function open(){
  try {
   if(command){
    const {mountRoomDirector}=await import('./room/director.js?v=premiere-night1');
    if(active)unmount=mountRoomDirector(host,{client});
   }else{
    const {mountRoom}=await import('./room/room.js?v=premiere-night2-riddles');
    if(active)unmount=mountRoom(host,{client,mode,finalePreview});
   }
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

export function mountEverlasting(host,route,{client,role,storyComplete=false,rpc}){
 const getStatus=()=>rpc('everlasting_signal');
 const current=activeAnniversaryRoute(route,role);
 if(current!==route){location.hash='#'+current;return ()=>{};}
 const exit='<a class="ev-button ev-secondary" href="#/everlasting">Return to station ↗</a>';
 if(route==='/'||route==='/everlasting')return mountTeaser(host,{getStatus,signedIn:Boolean(role),director:role==='admin',storyComplete:role==='player'&&storyComplete});
 if(!role){noticePage(host,'OHANA clearance required','Sign in to access your anniversary surprise.','<a class="ev-button ev-primary" href="'+eventSignIn(route)+'">Secure sign in ↗</a> '+exit);return ()=>{};}
 if((route==='/everlasting/anniversary'&&role==='player')||(route==='/everlasting/anniversary-preview'&&role==='admin'))return mountCurrentRoom(host,{client,role});
 if(route==='/everlasting/anniversary-finale-preview'&&role==='admin')return mountCurrentRoom(host,{client,role},false,true);
 if(route==='/everlasting/command'&&role==='admin')return mountCurrentRoom(host,{client,role},true);
 if(route==='/everlasting/progress'&&role==='admin')return mountProgress(host,{rpc});
 if(route==='/everlasting/progress'&&role!=='admin'){noticePage(host,'Director sign-in required','This page contains private answers. Sign out and switch accounts.','<button type="button" class="ev-button ev-primary" data-act="logout">Sign out and switch account</button> '+exit);return ()=>{};}
 noticePage(host,'Access sealed','This station requires the appropriate agent clearance.',exit);
 return ()=>{};
}
