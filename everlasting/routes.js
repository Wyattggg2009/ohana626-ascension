import { mountAnniversary } from './anniversary.js?v=responsive-ui';
import { mountTeaser } from './teaser.js?v=single-gift';
import { mountAnniversaryCommand } from './anniversary-command.js?v=1';
import { mountProgress } from './progress.js?v=admin-signout-1';
import { eventSignIn } from './entry.js';
import { noticePage } from './event.js?v=storybook-1';

// Retired surprise URLs always lead to the single premiere, never old playable content.
export function activeAnniversaryRoute(route,role){
 if(route==='/final-transmission'||route==='/finale-rehearsal'||route==='/legacy-finale-rehearsal'||/^\/everlasting\/(?:adventure|practice|play|rehearse|archive|world|original-film|replay)(?:\/|$)/.test(route))
  return role==='admin'?'/everlasting/command':'/everlasting';
 return route;
}
export function mountEverlasting(host,route,{client,role,rpc}){
 const getStatus=()=>rpc('everlasting_signal');
 const current=activeAnniversaryRoute(route,role);
 if(current!==route){location.hash='#'+current;return ()=>{};}
 const exit='<a class="ev-button ev-secondary" href="#/everlasting">Return to station ↗</a>';
 if(route==='/'||route==='/everlasting')return mountTeaser(host,{getStatus,signedIn:Boolean(role),director:role==='admin'});
 if(!role){noticePage(host,'OHANA clearance required','Sign in to access your anniversary surprise.','<a class="ev-button ev-primary" href="'+eventSignIn(route)+'">Secure sign in ↗</a> '+exit);return ()=>{};}
 if((route==='/everlasting/anniversary'&&role==='player')||(route==='/everlasting/anniversary-preview'&&role==='admin'))return mountAnniversary(host,{client,role});
 if(route==='/everlasting/command'&&role==='admin')return mountAnniversaryCommand(host,{getStatus});
 if(route==='/everlasting/progress'&&role==='admin')return mountProgress(host,{rpc});
 if(route==='/everlasting/progress'&&role!=='admin'){noticePage(host,'Director sign-in required','This page contains private answers. Sign out and switch accounts.','<button type="button" class="ev-button ev-primary" data-act="logout">Sign out and switch account</button> '+exit);return ()=>{};}
 noticePage(host,'Access sealed','This station requires the appropriate agent clearance.',exit);
 return ()=>{};
}
