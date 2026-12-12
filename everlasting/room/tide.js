// Alternate routes share existing records so archived IDs and final clearance stay stable.
const signals = [
 ['hold','The longest three seconds','Hold the red actuator for three seconds.','Bunny, you held that button so long the lift went past the roof. Wyatt is on the moon, holding the door for you.'],
 ['quiet','Night shift for two','Leave the console untouched for thirty seconds.','I gave the two of you thirty seconds of silence. Wyatt spent all thirty drawing a little rabbit in the condensation. I shall leave the glass alone.'],
 ['bits','Two windows awake','Match the four switches to the punched strip.','Two windows just lit up on opposite sides of the city. One says Nuhu. The other says Yayu. I have absolutely no idea which of you is winning.'],
 ['chain','Postmarked September','Set the switches, tune 014, then enter the date from the tape.','Special delivery for Bunny. A September evening, folded into quarters by Wyatt. I tried to stamp it, but the fourteenth was already circled.']
];
export function tuneRecords(registry){
 const pool=registry.filter(e=>!e.personal && ['code','dial','sequence'].includes(e.condition.type));
 if(pool.length<signals.length)pool.unshift(...registry.filter(e=>!e.personal&&!pool.includes(e)));
 for(const [signal,title,hint,text] of signals){
   const entry=pool.pop();
   if(entry) Object.assign(entry,{signal,title,hint,text});
 }
}
export function signalReport(report,e){
 if(!e.signal)return report;
 return {...report,relationship:null,inputs:[],location:'Night shift • '+e.title,reconstruction:e.hint,response:'The monitor saved a transmission for Bunny.',narration:e.text};
}
const bay=(name,cmd,source,icon,tag='')=>`<button class="bay" data-er="${cmd}" data-source="${source}" ${tag}><b>${icon}</b><span>${name}</span></button>`;
export function desk(root){
 const stage=root.querySelector('.er-scenery');
 const photo=stage.querySelector('.er-photo svg').outerHTML;
 stage.className='er-scenery tide';
 stage.innerHTML=`
 <div class="bank">
 <div class="rail"><button data-er="guard" class="guard">RESET</button>
 <button data-er="archive" class="meter"><span>${'<i></i>'.repeat(16)}</span><strong data-er-count>000</strong> / 626</button></div>
 <div class="bays">
 ${bay('Tools','tray','','▰')}

 <div class="bay service" data-er-hatch><div class="er-screws"><button data-er="turn" data-value="1" aria-label="Left screw"></button><button data-er="turn" data-value="2" aria-label="Right screw"></button></div>
 <button data-er="service" data-er-service hidden>ENTER ↗</button><span data-er-access>LOCKED</span></div>
 ${bay('Switches','bits','','╽╿╽╿')}${bay('Receiver','mechanism','dial','◴','data-bus')}
 </div></div>
 <div class="core">
 <button class="tube" data-er="inspect" data-source="monitor" data-er-screen>
 <canvas data-er-monitor width="640" height="360"></canvas>
 <span data-er-kicker>OHANA • MK 626</span><strong data-er-heading>Night shift</strong><span data-er-readout>W + B  /  09 • 14</span>
 </button>
 <small data-er-save>Local archive</small>
 <button class="plunger" data-er="red" aria-label="Red actuator"></button>
 <small>EVERLASTING  /  626</small>
 </div>
 <div class="bank">
 <div class="rail"><button class="paper" data-er="manual">● ○ ● ○<br>IX · XIV</button><button data-er="settings" aria-label="Settings">⚙</button></div>
 <div class="bays">
 ${bay('Keypad','mechanism','keypad','⠿','data-bus')}
 ${bay('Contacts','mechanism','wire','●●●','data-bus')}
 ${bay('Rooms','service','','⌂','data-er-destinations data-bus')}
 ${bay('Clues','kit','','✦')}
 </div></div>
 <p data-er-caption role="status"></p>
 <span class="er-photo" hidden>${photo}</span>`;
 return stage;
}
export function sync(stage,panel,locked,count){
 const live=Boolean(panel.counts.red||panel.tool||panel.open||locked||!panel.power);
 stage.classList.toggle('live',live);stage.querySelector('.tube').classList.toggle('livecity',live);
 stage.classList.toggle('bus',panel.open);
 stage.classList.toggle('sealed',locked);
 for(const b of stage.querySelectorAll('button')){
   b.disabled=(!live && b.dataset.er!=='red') || (locked && !['guard','archive','settings'].includes(b.dataset.er)) || (b.hasAttribute('data-bus')&&!panel.open);
 }
 stage.querySelectorAll('[data-er=turn]').forEach(b=>{
   b.classList.toggle('out',!!(panel.counts.bolts & Number(b.dataset.value)));
   b.disabled ||= b.classList.contains('out');
 });
 
 stage.querySelectorAll('.meter i').forEach((b,i)=>{
   b.classList.toggle('lit',i<Math.floor(count*16/626));
   b.classList.toggle('current',count>0&&i===Math.floor(count*16/626));
 });
}
export function bindDesk(stage,held){
 const b=stage.querySelector('.plunger');
 let start;
 b.onpointerdown=e=>{start=performance.now();b.setPointerCapture(e.pointerId);b.classList.add('holding')};
 b.onpointercancel=()=>{start=null;b.classList.remove('holding')};
 b.onpointerup=()=>{b.classList.remove('holding');held(start!=null&&performance.now()-start>=2950);start=null};
 b.oncontextmenu=e=>e.preventDefault();
}
export function sceneObjects(control,selected,html,layout){
 const rotate=(g,i)=>'<button class="rx-pick" data-er="rotate" data-index="'+i+'" data-value="1"><span>'+html(g.label)+'</span><b data-pick="'+i+'">'+html(selected[i])+'</b></button>';
 const multi=control.groups.length>2;
 const tags=control.groups.map((g,i)=>{
    if(multi)return rotate(g,i);
    const [x,y]=layout[i];
    return '<div class="rx-target" style="left:'+x/6.4+'%;top:'+y/3.6+'%">'+rotate(g,i)+'</div>';
 }).join('');
 const [x,y]=layout.at(-1);
 return (multi?'<div class="rx-switches">'+tags+'</div>':tags)+
   '<button class="rx-fire" style="left:'+x/6.4+'%;top:'+y/3.6+'%" data-er="commit" data-source="'+html(control.id)+'"><span>'+html(control.submit||'Activate')+'</span></button>';
}

// Pixel scenes for the four night-shift signals.
export function paintSignal(ctx,w,h,key,t){
 ctx.save();ctx.scale(w/160,h/90);
 const box=(x,y,width,height,color)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),width,height)};
 box(0,0,160,90,'#09162b');
 const ivory='#fff0bf',mint='#86ede5',gold='#ffc267',pink='#ff8e99';
 for(let i=0;i<70;i++)box(i*37%160,i*i*7%66,1,1,Math.sin(i+t*2)>.45?ivory:'#36537b');
 for(let i=0;i<19;i++){
   const y=56+i*11%19;
   box(i*9,y,9,40,'#234361');
   for(let j=0;j<3;j++)box(i*9+2,y+j*6+3,2,2,'#41829c');
 }
 const moon=(x,y)=>{for(let i=-12;i<=12;i++){const a=Math.round(Math.sqrt(144-i*i));box(x-a,y+i,a*2,1,ivory)}};
 const heart=(x,y)=>['0110110','1111111','1111111','0111110','0011100','0001000'].forEach((row,i)=>[...row].forEach((v,j)=>{if(+v)box(x+j*2,y+i*2,2,2,pink)}));
 if(key==='hold'){
   moon(80,18);const y=Math.max(26,88-t*16);
   box(68,y,24,32,gold);box(70,y+2,20,28,'#112638');
   const gap=Math.max(0,Math.min(9,(t-4)*6));
   box(70,y+2,10-gap,28,mint);box(80+gap,y+2,10-gap,28,mint);
   if(gap>=8)heart(73,36);
 }else if(key==='bits'){
   for(const x of [14,113]){
     box(x,25,32,65,'#142c42');box(x+6,34,20,22,t>(x===14?.4:1.5)?gold:'#354d68');
     box(x+15,34,2,22,'#142c42');box(x+6,44,20,2,'#142c42');
   }
   heart(73+21*Math.sin(t*2),31-6*Math.sin(t));
 }else if(key==='quiet'){
   moon(121,18);
   for(let i=0;i<100;i++)box(i*29%160,(i*i+5*t)%90,1,1,mint);
   for(let i=0;i<46&&i<t*11;i++){
     box(76-18*Math.cos(i*.14),48+17*Math.sin(i*.14),2,2,ivory);
     for(const x of [65,82])box(x+4*Math.sin(i*.14),24+12*Math.cos(i*.14),2,2,ivory);
   }
   box(69,44,2,3,ivory);box(82,44,2,3,ivory);box(75,49,3,2,pink);
 }else{
   const y=Math.max(22,88-t*32);
   box(50,y,60,39,ivory);box(51,y+1,58,37,'#fcd194');
   for(let i=0;i<30;i++){box(50+i,y+i*.7,2,2,'#bf795c');box(108-i,y+i*.7,2,2,'#bf795c')}
   heart(73,y+16);
   if(t>2.5){ctx.fillStyle='#762f38';ctx.font='bold 7px "Liberation Mono", monospace';ctx.fillText('09 / 14',55,y+36)}
 }
 ctx.restore();
}
