// Spoiler-free countdown art. This is presentation only, not release authorization.
const phases=[
 ['First light','A new signal has appeared. The sky is beginning to change.','#7498d9','#a7c2f1','star'],
 ['The signal awakens','The station has detected a second light. Return tomorrow to see what follows.','#799fe8','#94eadc','signal'],
 ['The northern lights','An unusual ribbon of light is traveling across the horizon.','#6ec6a5','#a6d8ff','aurora'],
 ['A constellation forms','Something in the sky is starting to take shape.','#bca0eb','#e3c5ff','constellation'],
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
 if(mode==='signal')shape=[18,31,44,57].map(r=>'<circle cx="220" cy="69" r="'+r+'" stroke="'+light+'" fill="none" opacity=".5"/>').join('')+'<circle cx="220" cy="69" r="7" fill="'+light+'"/>';
 if(mode==='aurora')shape=lines;
 if(mode==='constellation')shape='<path d="M118 103L167 50L213 77L249 32L306 78" stroke="'+light+'" stroke-width="1.5" fill="none"/>'+[[118,103],[167,50],[213,77],[249,32],[306,78]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="'+light+'"/>').join('');
 if(mode==='gate')shape='<ellipse cx="220" cy="91" rx="52" ry="70" stroke="'+light+'" stroke-width="4" fill="none"/><ellipse cx="220" cy="91" rx="42" ry="61" stroke="'+accent+'" stroke-width="2" fill="none"/><path d="M179 160L212 102L230 102L268 160Z" fill="'+accent+'" opacity=".2"/>';
 if(mode==='heart')shape='<path d="M220 118C140 66 183 21 220 59C257 21 300 66 220 118Z" fill="'+accent+'" stroke="'+light+'" stroke-width="2" opacity=".9"/>';
 if(mode==='moon')shape='<circle cx="220" cy="72" r="43" fill="'+light+'"/><circle cx="239" cy="58" r="39" fill="#172239"/>'+lines;
 if(mode==='dawn')shape='<circle cx="220" cy="131" r="53" fill="'+light+'"/><path d="M0 145Q110 107 220 143T440 140V170H0Z" fill="'+accent+'" opacity=".5"/>';
 return '<svg viewBox="0 0 440 170" role="img" aria-label="'+escape(phases[i][0])+'" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="daily-sky-'+i+'" x2="0" y2="1"><stop stop-color="#10172d"/><stop offset="1" stop-color="'+accent+'" stop-opacity=".46"/></linearGradient><radialGradient id="daily-halo-'+i+'"><stop stop-color="'+light+'" stop-opacity=".42"/><stop offset="1" stop-color="'+accent+'" stop-opacity="0"/></radialGradient></defs><rect width="440" height="170" fill="#10172d"/><rect width="440" height="170" fill="url(#daily-sky-'+i+')"/><ellipse cx="220" cy="70" rx="145" ry="100" fill="url(#daily-halo-'+i+')"/><g class="daily-star-field">'+stars+'</g><g class="daily-sky-symbol">'+shape+'</g>'+'<path d="M0 145L75 117L143 143L204 121L276 146L349 112L440 147V170H0Z" fill="#101926"/><path d="M0 155L91 143L155 158L235 139L320 159L390 143L440 157V170H0Z" fill="#0c1420"/></svg>';
}
export function dailyCountdownMarkup(now=Date.now()){
 const i=countdownPhase(now),[title,body,accent,light,mode]=phases[i];
 return '<section class="ohana-daily" data-daily-phase="'+i+'" style="--daily-accent:'+accent+';--daily-light:'+light+'"><div class="ohana-daily-art">'+art(i,mode,accent,light)+'</div><div class="ohana-daily-copy"><div class="ohana-daily-kicker"><span class="ohana-live-dot"></span> DAILY SIGNAL '+String(i+1).padStart(2,'0')+' / 08</div><h2>'+escape(title)+'</h2><p>'+escape(body)+'</p><div class="ohana-daily-steps" aria-label="'+(i+1)+' of 8 daily signals">'+phases.map((p,n)=>'<span class="'+(n<i?'past':n===i?'current':'future')+'" title="December '+(n+7)+'"></span>').join('')+'</div><small>'+ (i===7?'DECEMBER 14 · PREMIERE DAY':'DECEMBER '+(i+7)+' · NEXT SIGNAL TOMORROW')+'</small></div></section>';
}
export function mountDailyCountdown(host){
 let phase=-1;
 function update(){const slot=host.querySelector('[data-daily-countdown]');if(!slot)return;const i=countdownPhase();if(i!==phase||!slot.firstElementChild){phase=i;slot.innerHTML=dailyCountdownMarkup();slot.closest('.shell,.ev-teaser')?.setAttribute('data-countdown-phase',String(i));}}
 update();const timer=setInterval(update,15000);return()=>clearInterval(timer);
}
