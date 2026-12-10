// Spoiler-free countdown art. This is presentation only, not release authorization.
const phases=[
 ['First light','A new signal has appeared. The sky is beginning to change.','#7498d9','#a7c2f1','star'],
 ['The signal awakens','Two lights are now in sync. Watch the waves travel across the sky; a new signal arrives tomorrow.','#799fe8','#94eadc','signal'],
 ['The northern lights','Tonight the horizon is alive with emerald and violet light. A new sky awaits tomorrow.','#6ec6a5','#a6d8ff','aurora'],
 ['A constellation forms','Seven stars form a new pattern across the violet sky. Follow their light as the next day draws closer.','#bca0eb','#e3c5ff','constellation'],
 ['The golden gateway','A distant doorway has begun to glow. The signal is getting stronger.','#d6a761','#f6df9b','gate'],
 ['The heart of the sky','A new light has appeared among the stars. The station is almost ready.','#dc91b4','#f7b6cd','heart'],
 ['One last night','The sky is holding its breath. Tomorrow, the final transmission arrives.','#8d94e9','#f3d69f','moon'],
 ['Premiere day','Today is the day. Watch the countdown for the official transmission.','#e3bc7b','#f3d9ab','dawn']
];
const start=Date.UTC(2026,11,7,5);
export function countdownPhase(now=Date.now()){return Math.max(0,Math.min(7,Math.floor((Number(now)-start)/86400000)||0));}
const escape=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function art(i,mode,accent,light){
 const stars=Array.from({length:48},(_,n)=>'<circle cx="'+((n*83+21)%440)+'" cy="'+(12+(n*41)%120)+'" r="'+(n%7===0?1.8:.8)+'" fill="'+light+'" opacity="'+(.34+(n%6)*.1)+'"/>').join('');
 const lines=Array.from({length:4},(_,n)=>'<path d="M-20 '+(70+n*12)+' Q90 '+(9+n*10)+' 200 '+(74+n*11)+' T460 '+(41+n*12)+'" stroke="'+accent+'" stroke-width="'+(3+n*2)+'" opacity="'+(.22+n*.09)+'" fill="none"/>').join('');
 let shape='';
 if(mode==='star')shape='<path d="M220 32V104M184 68H256M195 43L245 93M245 43L195 93" stroke="'+light+'" stroke-width="2"/><circle cx="220" cy="68" r="12" fill="'+light+'"/>';
 if(mode==='signal')shape='<g class="daily-signal-rings">'+[18,31,44,57].map((r,n)=>'<circle cx="220" cy="69" r="'+r+'" stroke="'+light+'" stroke-width="'+(n===0?2:1)+'" fill="none" opacity="'+(.85-n*.16)+'"/>').join('')+'</g><g class="daily-signal-waves" fill="none" stroke-linecap="round"><path d="M0 69H44L55 60L65 79L77 42L89 96L102 62L115 69H154M286 69H325L337 60L349 79L361 42L373 96L386 62L399 69H440" stroke="'+light+'" stroke-width="1.8"/><path d="M0 95Q55 70 110 95T220 95T330 95T440 95" stroke="'+accent+'" stroke-width="2" opacity=".65"/></g><circle cx="220" cy="69" r="7" fill="'+light+'"/><circle cx="77" cy="42" r="3" fill="'+light+'"/><circle cx="361" cy="42" r="3" fill="'+light+'"/><g fill="'+light+'" font-size="8" font-family="monospace" letter-spacing="1"><text x="18" y="24">SIGNAL A</text><text x="422" y="24" text-anchor="end">SIGNAL B</text><text x="220" y="141" text-anchor="middle">TWO LIGHTS IN SYNC</text></g>';
 if(mode==='aurora')shape='<g class="daily-aurora-curtain">'+Array.from({length:19},(_,n)=>'<path d="M-20 '+(30+n*3)+' C65 '+(4+n*2)+' 92 '+(108+n*2)+' 180 '+(57+n*2)+' S320 '+(8+n*3)+' 460 '+(64+n*2)+'" fill="none" stroke="'+(n%5===0?'#c6a5ff':n%3===0?'#a6d8ff':'#6ec6a5')+'" stroke-width="'+(n%4===0?5:2)+'" opacity="'+(.12+n%5*.07)+'"/>').join('')+'</g><g class="daily-aurora-shimmer" fill="none"><path d="M-10 42Q90 4 150 70T290 43T450 49" stroke="#b6ffe3" stroke-width="2" opacity=".8"/><path d="M-10 82Q100 36 175 91T330 70T450 82" stroke="#c6a5ff" stroke-width="3" opacity=".6"/></g><g fill="#d5f8ed"><circle cx="330" cy="25" r="8"/><circle cx="334" cy="22" r="8" fill="#182b40"/><path d="M75 22v12m-6-6h12M260 17v8m-4-4h8" stroke="#d5f8ed" stroke-width="1.2"/></g><path d="M0 128L440 128" stroke="#6ec6a5" opacity=".22"/>';
 if(mode==='constellation'){
 const points=[[106,103],[151,61],[192,83],[232,34],[274,64],[326,43],[352,96]];
 shape='<g fill="none" stroke="'+light+'"><ellipse cx="229" cy="73" rx="145" ry="57" stroke-dasharray="2 7" opacity=".28"/><path d="M106 103L151 61L192 83L232 34L274 64L326 43L352 96" stroke-width="1.5" opacity=".55"/><path class="daily-constellation-trace" d="M106 103L151 61L192 83L232 34L274 64L326 43L352 96" stroke-width="2.4" stroke-dasharray="18 250" stroke-linecap="round"/></g>'+points.map(([x,y],n)=>'<g class="daily-constellation-node" style="--star-delay:'+n*.55+'s"><circle cx="'+x+'" cy="'+y+'" r="9" fill="'+accent+'" opacity=".23"/><circle cx="'+x+'" cy="'+y+'" r="'+(n===3?4:2.8)+'" fill="'+light+'"/><path d="M'+(x-6)+' '+y+'h12M'+x+' '+(y-6)+'v12" stroke="'+light+'" opacity=".6"/></g>').join('')+'<g fill="'+light+'" font-size="8" font-family="monospace" letter-spacing="1"><text x="18" y="20">CELESTIAL ATLAS</text><text x="422" y="20" text-anchor="end">07 STARS</text><text x="220" y="126" text-anchor="middle">A SKY CONNECTED</text></g>';
 }

 if(mode==='gate')shape='<ellipse cx="220" cy="91" rx="52" ry="70" stroke="'+light+'" stroke-width="4" fill="none"/><ellipse cx="220" cy="91" rx="42" ry="61" stroke="'+accent+'" stroke-width="2" fill="none"/><path d="M179 160L212 102L230 102L268 160Z" fill="'+accent+'" opacity=".2"/>';
 if(mode==='heart')shape='<path d="M220 118C140 66 183 21 220 59C257 21 300 66 220 118Z" fill="'+accent+'" stroke="'+light+'" stroke-width="2" opacity=".9"/>';
 if(mode==='moon')shape='<circle cx="220" cy="72" r="43" fill="'+light+'"/><circle cx="239" cy="58" r="39" fill="#172239"/>'+lines;
 if(mode==='dawn')shape='<circle cx="220" cy="131" r="53" fill="'+light+'"/><path d="M0 145Q110 107 220 143T440 140V170H0Z" fill="'+accent+'" opacity=".5"/>';
 return '<svg viewBox="0 0 440 170" role="img" aria-label="'+escape(phases[i][0])+'" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="daily-sky-'+i+'" x2="0" y2="1"><stop stop-color="#10172d"/><stop offset="1" stop-color="'+accent+'" stop-opacity=".46"/></linearGradient><radialGradient id="daily-halo-'+i+'"><stop stop-color="'+light+'" stop-opacity=".42"/><stop offset="1" stop-color="'+accent+'" stop-opacity="0"/></radialGradient></defs><rect width="440" height="170" fill="#10172d"/><rect width="440" height="170" fill="url(#daily-sky-'+i+')"/><ellipse cx="220" cy="70" rx="145" ry="100" fill="url(#daily-halo-'+i+')"/><g class="daily-star-field">'+stars+'</g><g class="daily-sky-symbol">'+shape+'</g>'+'<path d="M0 145L75 117L143 143L204 121L276 146L349 112L440 147V170H0Z" fill="#101926"/><path d="M0 155L91 143L155 158L235 139L320 159L390 143L440 157V170H0Z" fill="#0c1420"/></svg>';
}
export function dailyCountdownMarkup(now=Date.now()){
 const i=countdownPhase(now),[title,body,accent,light,mode]=phases[i];
 return '<section class="ohana-daily" data-daily-phase="'+i+'" style="--daily-accent:'+accent+';--daily-light:'+light+'"><div class="ohana-daily-art">'+art(i,mode,accent,light)+'</div><div class="ohana-daily-copy"><div class="ohana-daily-kicker"><span class="ohana-live-dot"></span> DAILY SIGNAL '+String(i+1).padStart(2,'0')+' / 08</div><h2>'+escape(title)+'</h2>'+(i===1?'<div class="daily-signal-badge"><span aria-hidden="true">◉</span> DUAL SIGNAL · IN SYNC</div>':i===2?'<div class="daily-aurora-label">✧ NORTHERN SKY · AURORA ACTIVE</div>':i===3?'<div class="daily-constellation-label">✧ CELESTIAL ATLAS · SEVEN STARS</div>':'')+'<p>'+escape(body)+'</p><div class="ohana-daily-steps" aria-label="'+(i+1)+' of 8 daily signals">'+phases.map((p,n)=>'<span class="'+(n<i?'past':n===i?'current':'future')+'" title="December '+(n+7)+'"></span>').join('')+'</div><small>'+ (i===7?'DECEMBER 14 · PREMIERE DAY':'DECEMBER '+(i+7)+' · NEXT SIGNAL TOMORROW')+'</small></div></section>';
}
export function mountDailyCountdown(host){
 let phase=-1;
 function update(){const slot=host.querySelector('[data-daily-countdown]');if(!slot)return;const i=countdownPhase();if(i!==phase||!slot.firstElementChild){phase=i;slot.innerHTML=dailyCountdownMarkup();slot.closest('.shell,.ev-teaser')?.setAttribute('data-countdown-phase',String(i));}}
 update();const timer=setInterval(update,15000);return()=>clearInterval(timer);
}
