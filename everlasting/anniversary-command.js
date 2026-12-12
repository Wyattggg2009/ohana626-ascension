import {stationHeader} from './ui.js';
import {countdownMarkup,mountCountdown,anniversarySignal} from './countdown.js?v=premiere-night1';
export function mountAnniversaryCommand(host,{getStatus}){
 host.innerHTML=`<main class="ev ev-command"><!-- Current gift only. Legacy content is retained offline. -->
 ${stationHeader('#/everlasting/command','Director command',false,true)}
 <section class="ev-workspace"><p class="ev-small ev-purple">DIRECTOR CLEARANCE / ANNIVERSARY PREMIERE</p><h1>Anniversary command</h1>
 <p>One active anniversary gift. The original releases and rehearsals are retired.</p>
 <section class="ev-desk-card"><p class="ev-small ev-purple">CURRENT GIFT</p><h2>OHANA-626</h2><p>626 endings · 10 personal voice messages · British narrator</p>
 ${countdownMarkup()}<div class="ev-actions"><a class="ev-button ev-primary" href="#/everlasting/anniversary-preview">Preview anniversary gift ↗</a></div>
 <p class="ev-small">Player access opens automatically at the scheduled premiere. Previewing does not change Bella's progress.</p></section>
 <section class="ev-desk-card"><h2>Storybook progress</h2><p>Review Bella's existing daily adventures, progress and answers.</p><div class="ev-actions"><a class="ev-button ev-secondary" href="#/everlasting/progress">Bella's progress &amp; answers ↗</a><a class="ev-button ev-secondary" href="#/everlasting">View premiere page ↗</a></div></section>
 </section></main>`;
 return mountCountdown(host.querySelector('[data-premiere-countdown]'),()=>anniversarySignal(getStatus));
}
