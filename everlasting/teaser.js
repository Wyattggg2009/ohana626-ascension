import { handoffMarkup } from './handoff.js?v=1';
import { countdownMarkup, mountCountdown, anniversarySignal } from './countdown.js?v=premiere-night2-riddles';
import { mountDailyCountdown } from './daily-countdown.js?v=premiere-night2-riddles';
import { stationHeader, premiereDate, easternTime, launchDefault } from './ui.js?v=premiere-night2-riddles';
import { eventSignIn } from './entry.js';

export function mountTeaser(host,{getStatus,signedIn,director,storyComplete=false}){
 const accountLink=signedIn?(director?'#/everlasting/command':'#/dashboard'):'#/login';
 const destination=director?'#/everlasting/anniversary-preview':signedIn?'#/everlasting/anniversary':eventSignIn('/everlasting/anniversary');
 host.innerHTML=`<main class="ev ev-teaser ev-single-gift">
 ${stationHeader(accountLink,signedIn?(director?'Director command':'Storybook'):'Secure sign in',false)}
 <section class="ev-hero" aria-labelledby="ev-title">
 <div class="ev-hero-image"></div><div class="ev-grid-overlay" aria-hidden="true"></div>
 <div class="ev-hero-content"><div class="ev-eyebrow"><span class="ev-light"></span> CLASSIFIED TRANSMISSION <span class="ev-eyebrow-rule"></span> ${premiereDate.toUpperCase()}</div>
 <p class="ev-pretitle">OHANA / ONE FINAL SURPRISE</p><h1 id="ev-title">THE FINAL<br><em>TRANSMISSION.</em></h1>
 ${storyComplete ? handoffMarkup('premiere') : '<p class="ev-lede">One very special surprise is waiting for you.</p>'}
 ${countdownMarkup()}
 <div class="ev-actions ev-single-gift-action"><a class="ev-button ev-primary" id="ev-entry" href="${destination}"${storyComplete?' hidden':''}>${director?'Preview anniversary gift':'View the premiere'} <span aria-hidden="true">↗</span></a></div>
 <p id="ev-network" class="ev-gift-status" role="status">${director?'Private Director preview.':'Checking release time…'}</p>
 </div></section>
 <div class="ev-daily-wrap" data-daily-countdown></div>
 <footer class="ev-footer"><span>OHANA-626 / THE FINAL TRANSMISSION</span><span>${premiereDate.toUpperCase()}, 2026</span></footer>
 </main>`;
 const entry=host.querySelector('#ev-entry'),status=host.querySelector('#ev-network');
 const stopDaily=mountDailyCountdown(host);
 const stopCountdown=mountCountdown(host.querySelector('[data-premiere-countdown]'),()=>anniversarySignal(getStatus),onAir=>{
   if(director)return;
   if (storyComplete) {
     entry.hidden=onAir===false;
     entry.firstChild.textContent=onAir===true?'Continue to the control room ':'Check control room access ';
     status.textContent=onAir===true?'Transfer window open. The control room will check your clearance.':onAir===false?'File 626 is queued for the premiere.':'Release signal unavailable. The control room can check your clearance.';
   } else {
     entry.firstChild.textContent=onAir===true?'Check control room access ': 'View the premiere ';
     status.textContent=onAir===true?(signedIn?'The premiere window is open. You can also return to your Storybook.':'The premiere window is open. Sign in to check your clearance.'):onAir===false?'Opens '+easternTime(launchDefault)+'.':'Release signal unavailable. Access will be verified securely when you open the surprise.';
   }
 });
 return()=>{stopCountdown();stopDaily();};
}
