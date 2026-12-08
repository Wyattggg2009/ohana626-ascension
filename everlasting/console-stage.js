// Original low-poly OHANA machine. No remote assets or puzzle solutions.
export function visualSeed(id='idle'){let h=2166136261;for(const c of String(id))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
function random(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
export function monitorMode(info={}){
 if(!info.ending)return 'city';
 const c=String(info.category||'').toLowerCase();
 if(info.ending.final)return 'finale';
 if(c.includes('constellation'))return 'stars';
 if(c.includes('time'))return 'clock';
 if(c.includes('portal'))return 'portal';
 if(c.includes('matrix')||c.includes('wiring'))return 'aurora';
 if(c.includes('radio'))return 'signal';
 if(c.includes('switch'))return 'reality';
 if(c.includes('command'))return 'machine';
 if(c.includes('keypad'))return 'terminal';
 return 'incident';
}
// The animation recipe uses only the unlocked ending data supplied by the game.
export function outcomeVisual(ending){
 const c=ending?.condition||{},v=c.value,parts=Array.isArray(v)?v:[v];
 return {panel:c.panel||'',parts:parts.map(x=>String(x??'')),seed:visualSeed(ending?.id||'idle')};
}
function paintEventDetails(ctx,w,h,info,t){
 if(!info.ending||info.ending.final)return;
 const {panel,parts,seed}=outcomeVisual(info.ending);
 const r=random(seed),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const rect=(x,y,a,b,color)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.ceil(a),Math.ceil(b));};
 const dot=(x,y,r,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();};
 const stroke=(x,y,a,b,color,width=1)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke();};
 const [a,b,c]=parts;
 function sprite(name,x,y,size,phase=0){
  const key=String(name).toLowerCase();ctx.save();ctx.translate(x,y);ctx.scale(size,size);
  if(key.includes('duck')){rect(-10,0,20,9,'#e5c95f');rect(1,-9,10,11,'#f4d974');rect(11,-4,5,4,'#d98c53');rect(7,-6,2,2,'#343326');}
  else if(key.includes('letter')){rect(-13,-9,26,18,'#e2d9ad');stroke(-13,-9,0,1,'#988668');stroke(13,-9,0,1,'#988668');rect(-2,0,4,4,'#bd6268');}
  else if(key.includes('cake')||key.includes('biscuit')||key.includes('potato')){if(key.includes('cake')){rect(-12,-3,24,13,'#a66e64');rect(-13,-6,26,5,'#efd5b5');for(let i=-7;i<=7;i+=7){rect(i,-13,2,7,'#d5c7a6');dot(i+1,-15,2,'#f1b36e');}}else{dot(0,0,11,'#caa56c');for(let i=0;i<5;i++)rect(-7+(i*5)%13,-5+(i*7)%10,2,2,'#947353');}}
  else if(key.includes('crown')){rect(-12,2,24,7,'#dcb86d');for(let i=-10;i<=10;i+=10){rect(i-2,-7,4,11,'#efca75');dot(i,-8,2,'#f9e1a0');}rect(-2,3,4,4,'#9f646e');}
  else if(key.includes('heart')){dot(-5,-3,6,'#e6a5b3');dot(5,-3,6,'#e6a5b3');ctx.fillStyle='#e6a5b3';ctx.beginPath();ctx.moveTo(-10,0);ctx.lineTo(10,0);ctx.lineTo(0,13);ctx.fill();}
  else if(key.includes('bunny')||key.includes('rabbit')){rect(-7,-19,4,14,'#e3d7bc');rect(3,-19,4,14,'#e3d7bc');dot(0,2,11,'#d8d0b7');rect(-4,-1,2,2,'#263b39');rect(3,-1,2,2,'#263b39');rect(-1,4,3,2,'#b97579');}
  else if(key.includes('star')||key.includes('sun')){for(let i=0;i<8;i++){let q=i*Math.PI/4;stroke(Math.cos(q)*5,Math.sin(q)*5,Math.cos(q)*13,Math.sin(q)*13,'#e4d092',2);}dot(0,0,6,'#f1e0a2');}
  else if(key.includes('moon')){dot(0,0,12,'#c3d3cf');dot(5,-4,10,'#293e43');}
  else if(key.includes('clock')){dot(0,0,12,'#d2d7b8');stroke(0,0,Math.sin(phase)*8,-Math.cos(phase)*8,'#344c4a',2);stroke(0,0,5,2,'#344c4a',2);}
  else if(key.includes('cup')||key.includes('tea')){rect(-10,-7,19,14,'#d6d1b0');rect(-11,-8,21,3,'#89674b');stroke(10,-4,15,-4,'#d6d1b0',3);stroke(15,-4,15,4,'#d6d1b0',3);stroke(15,4,9,4,'#d6d1b0',3);stroke(-3,-11,-1,-17,'#b9c6b7');}
  else if(key.includes('cloud')){dot(-8,2,7,'#b7d4d0');dot(0,-4,9,'#c3d9d3');dot(9,1,7,'#b7d4d0');}
  else if(key.includes('carrot')){rect(-3,-12,6,7,'#90b77c');rect(-5,-5,10,5,'#dfa06a');rect(-3,0,6,8,'#dfa06a');rect(-1,8,2,4,'#dfa06a');}
  else if(key.includes('narrator')||key.includes('robot')){rect(-10,-11,20,21,'#92b0aa');rect(-7,-6,5,4,'#263b3f');rect(3,-6,5,4,'#263b3f');stroke(-5,5,5,5,'#263b3f',2);}
  else{rect(-8,-8,16,16,'#b5c6a7');rect(-5,-5,10,10,'#668d83');}
  ctx.restore();
 }
 if(panel==='chronology'){
  const x=160,y=88,scale=c==='Make it tiny'?.62:c==='Make it glow'?1.45:1.15;
  if(c==='Make it glow')dot(x,y,28+Math.sin(t*2)*4,'#e2c78235');
  if(c==='Send it home')sprite(b,45+((t*35)%230),y,scale,t);
  else sprite(b,x,y+Math.sin(t*2)*7,scale,t);
  if(c==='Make it sing')for(let i=0;i<4;i++){const dy=(t*18+i*13)%55;rect(180+i*9,79-dy,3,8,'#d6d6ad');dot(178+i*9,87-dy,3,'#d6d6ad');}
 }else if(panel==='command'){
  const copies=a==='Duplicate'?3:1;const scale=a==='Shrink'?.68:1.45;
  for(let i=0;i<copies;i++){let x=160+(i-(copies-1)/2)*48;let y=91+(a==='Freeze'?0:Math.sin(t*2+i)*6);if(a==='Teleport')x=48+Math.floor(t/1.5)%4*74;sprite(b,x,y,scale,t);}
  if(a==='Crown')sprite('crown',160,57,.7);
 }else if(panel==='constellation'){
  parts.forEach((v,i)=>sprite(v,77+i*83,86+Math.sin(t*1.5+i)*9,1.1,t));
 }else if(panel==='portal'){
  // Distinct silhouettes inside the moving portal.
  const key=a.toLowerCase();ctx.save();ctx.globalAlpha=.8;
  if(key.includes('castle')){rect(128,65,64,43,'#95a6a1');for(let i=0;i<3;i++){rect(130+i*25,52,13,56,'#a8b5aa');rect(128+i*25,48,17,5,'#a8b5aa');}rect(153,89,14,19,'#253e3c');}
  else if(key.includes('forest')||key.includes('garden')){for(let i=0;i<7;i++){let x=113+i*15,y=76+(i%3)*7;rect(x-2,y,4,29,'#8d8469');dot(x,y-4,12,'#91b98a');}}
  else if(key.includes('ocean')){for(let i=0;i<5;i++){let x=117+((i*22+t*8)%90),y=65+i*9;dot(x,y,5,'#afd4d2');rect(x-7,y-2,4,5,'#afd4d2');}}
  else if(key.includes('moon')||key.includes('space')){dot(160,84,25,'#b7c7bc');dot(150,75,6,'#829b95');dot(169,90,5,'#8aa39c');rect(156,68,7,12,'#e4d2a9');}
  else{for(let i=0;i<5;i++){rect(114+i*21,75-i%2*12,18,35+i%2*12,'#839b9b');rect(118+i*21,80,4,5,'#dbd6a8');}}
  ctx.restore();
  if(b.includes('party')||b.includes('parade')||b.includes('contest'))for(let i=0;i<20;i++){let x=70+r()*180,y=34+((t*(13+i%5)+i*11)%91);rect(x,y,2,3,['#ebbf7d','#a4d3ba','#e5a9b9'][i%3]);}
 }else if(panel==='switchbank'){
  parts.forEach((value,i)=>{const x=79+i*40;rect(x-11,100,22,21,'#172a2c');rect(x-7,104,14,13,value==='On'?'#91d6a7':'#697875');});
 }else if(info.ending.condition?.type==='sequence'){
  const colors={gold:'#e5c170',blue:'#84bde7',green:'#83ce99',pink:'#dfa6c5'};
  parts.forEach((value,i)=>{dot(129+i*31,129,5,colors[value]||'#c5d9ca');stroke(129+i*31,123,129+i*31,116,colors[value]||'#c5d9ca',2);});
 }
}

// Memory scenes are selected by private ending metadata. No personal text or dates are shipped here.
export function memoryVisual(ending){return typeof ending?.visual==='string'&&ending.personal?ending.visual:null;}
function paintMemory(ctx,w,h,ending,t){
 const mode=memoryVisual(ending);if(!mode)return;
 const R=(x,y,a,b,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.ceil(a),Math.ceil(b));};
 const D=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();};
 const L=(x,y,a,b,c,n=1)=>{ctx.strokeStyle=c;ctx.lineWidth=n;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke();};
 const T=(v,x,y,size=10,c='#d8e8c8')=>{ctx.fillStyle=c;ctx.font='bold '+size+'px monospace';ctx.textAlign='center';ctx.fillText(String(v),x,y);ctx.textAlign='start';};
 const heart=(x,y,k=1)=>{ctx.save();ctx.translate(x,y);ctx.scale(k,k);ctx.fillStyle='#df97a9';ctx.beginPath();ctx.moveTo(0,10);ctx.bezierCurveTo(-22,-4,-12,-20,0,-9);ctx.bezierCurveTo(12,-20,22,-4,0,10);ctx.fill();ctx.restore();};
 const star=(x,y,k=1)=>{L(x-3*k,y,x+3*k,y,'#e6dca6');L(x,y-3*k,x,y+3*k,'#e6dca6');};
 const bg=ctx.createLinearGradient(0,15,0,h);bg.addColorStop(0,'#101f36');bg.addColorStop(1,'#35584c');ctx.fillStyle=bg;ctx.fillRect(0,15,w,h-32);
 for(let i=0;i<32;i++){const x=(i*73+17)%w,y=22+(i*37)%90;D(x,y,1,'#d1dfb3');if(i%8===0&&Math.sin(t*1.8+i)>0)star(x,y);}
 if(mode==='store'){
  D(252,41,16,'#d4d7a9');R(0,122,w,41,'#172b2c');R(43,69,184,52,'#a4a08a');R(39,64,192,9,'#e4bb58');R(62,76,143,13,'#d0b459');T('GENERAL STORE',133,86,9,'#2d3630');R(58,95,50,24,'#506a65');R(117,94,26,27,'#3a5352');R(151,95,56,24,'#506a65');R(243,111,41,21,'#4f6b50');R(240,108,47,5,'#78906d');D(250,133,3,'#1b2e29');D(279,133,3,'#1b2e29');
  for(let i=0;i<2;i++){let x=198+i*10;D(x,126,4,'#b4bba0');R(x-3,130,6,13,i?'#d9aab1':'#849f9e');}heart(203,116,.48+Math.sin(t*2)*.04);
 }else if(mode==='lions'){
  for(let j=0;j<3;j++){ctx.beginPath();for(let x=0;x<w;x+=4){let y=45+j*13+Math.sin(x/42+t*.4+j)*13;if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.strokeStyle=['#86d6a488','#b299e188','#e5c37c66'][j];ctx.lineWidth=7;ctx.stroke();}
  D(239,39,18,'#e2d9a7');R(0,128,w,35,'#18352e');
  for(let i=0;i<2;i++){let x=137+i*49,y=119;R(x-17,y,34,19,i?'#b99564':'#c6a164');D(x+(i?-9:9),y-10,13,i?'#d6b77b':'#825e39');D(x+(i?-9:9),y-10,8,'#d9b877');D(x+(i?-12:12),y-12,2,'#303b30');L(x-17,y+9,x-25,y+5,'#ad8858',3);}heart(161,94,.52);
 }else if(mode==='chat'){
  const replies=ending.visualLines||[];for(let i=0;i<4;i++){const n=Math.min(i,Math.floor(t*1.3));if(i>n)break;const x=i%2?166:42,y=36+i*29;R(x,y,110,22,i%2?'#3f6a62':'#52637b');T(replies[i%replies.length]||'···',x+55,y+15,13);}
 }else if(mode==='date'){
  const digits=String(ending.condition?.value||'');T(digits.length===4?digits.slice(0,2)+' / '+digits.slice(2):digits,w/2,91,35,'#ebd1a2');heart(w/2,119,.65);
 }else if(mode==='letter'){
  let y=88+Math.sin(t*1.4)*5;R(105,y-24,110,56,'#d8d0a9');L(105,y-24,160,y+10,'#8f866b',2);L(215,y-24,160,y+10,'#8f866b',2);heart(160,y+10,.56);for(let i=0;i<5;i++)star(94+i*32,56+(i%2)*9);
 }else if(mode==='bunny'||mode==='blue'){
  const x=160+Math.sin(t*1.3)*13,y=99+Math.sin(t*2)*4,col=mode==='blue'?'#84bdd7':'#ddcbb3';D(x-12,y-24,7,col);D(x+12,y-24,7,col);R(x-18,y-25,12,25,col);R(x+6,y-25,12,25,col);D(x,y,22,col);D(x-8,y-5,2.5,'#233b3b');D(x+8,y-5,2.5,'#233b3b');heart(x,y+6,.3);heart(207,72,.55);
 }else if(mode==='heart'){
  heart(120,88,1.8);heart(200,88,1.8);star(160,70,1.5);
 }else if(mode==='tea'){
  R(120,84,73,43,'#d4c6a5');R(193,93,15,23,'#d4c6a5');R(197,98,7,13,'#2b514c');R(123,81,67,7,'#936d4d');for(let i=0;i<3;i++)L(139+i*18,73,144+i*18+Math.sin(t+i)*5,53,'#b8d0bd',2);
 }else if(mode==='credits'){
  T('PRODUCTION CREDITS',160,56,15);for(let i=0;i<4;i++){R(83,71+i*14,154,2,'#96b3a1');}heart(160,139,.6);
 }else if(mode==='radio'){
  for(let i=0;i<18;i++){let v=10+Math.abs(Math.sin(t*2+i*.8))*47;R(49+i*13,123-v,8,v,'#8dc9ac');}heart(160,48,.45);
 }else if(mode==='potato'){
  for(let i=0;i<3;i++){let x=104+i*56,y=95+Math.sin(t*2+i)*8;D(x,y,22,'#c7a16a');D(x-8,y-4,3,'#907344');D(x+8,y+8,2,'#907344');}
 }
}

export function paint(ctx,w,h,info,t){
 const mode=monitorMode(info),seed=visualSeed(info.ending?.id||'idle'),r=random(seed),hue=seed%360;
 const box=(x,y,a,b,color)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.ceil(a),Math.ceil(b));};
 const circle=(x,y,rad,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,Math.max(0,rad),0,Math.PI*2);ctx.fill();};
 const line=(x,y,a,b,color,width=1)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke();};
 const label=(text,x,y,color='#b9e6b5',size=8)=>{ctx.font=size+'px monospace';ctx.fillStyle=color;ctx.fillText(String(text),x,y);};
 const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,mode==='city'?'#70956d':'#081c25');sky.addColorStop(1,mode==='city'?'#a1b984':'hsl('+hue+' 36% 24%)');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
 for(let i=0;i<(mode==='city'?0:55);i++){let x=r()*w,y=r()*h*.72;box(x,y,1+(i%8===0),1+(i%8===0),'rgba(205,236,211,'+(.22+.4*(.5+.5*Math.sin(t*1.3+i)))+')');}
 if(mode==='city'||mode==='reality'||mode==='incident'){
  if(mode==='city'){circle(247,43,15,'#c7d5a0');for(let i=0;i<5;i++){let x=((t*3+i*79)%390)-40,y=32+i%3*17;box(x,y,35,6,'#c1cf9b');box(x+9,y-5,23,6,'#c1cf9b');box(x+15,y-9,11,5,'#c1cf9b');}}else{circle(247,43,17,'#eea26e');circle(253,39,15,'#142e34');}
  for(let i=0;i<24;i++){let x=i*14-8,b=18+r()*65+(i>8&&i<16?14:0),y=h-24-b;box(x,y,12,b,mode==='city'?'#263e2a':'#173331');if(i%5===0){box(x+4,y-7,5,7,'#263e2a');line(x+6,y-7,x+6,y-12,'#263e2a');}for(let j=0;j<Math.floor(b/7);j++)if(r()>.35)box(x+3,y+4+j*7,2,3,(Math.floor(t/2+i+j)%9===0)?'#819c83':'#b4c18b');}
  // Layered skyline, street signals and slowly drifting cloud banks.
  for(let i=0;i<3;i++){const x=((t*4+i*121)%390)-35;box(x,32+i*10,39,3,'#819e8b30');box(x+9,29+i*10,22,3,'#a6b9a32b');}
  for(let i=0;i<9;i++){const x=i*40;line(x,h-24,x,h-43,'#789284',1);box(x-3,h-45,7,2,'#d3c58b');}
  box(0,h-24,w,24,mode==='city'?'#263e2a':'#10251f');line(0,h-23,w,h-23,'#67866a');
  for(let i=0;i<3;i++){const x=((t*(14+i*3)+i*107)%360)-20;box(x,h-16-i*3,10,3,i===1?'#eba776':'#c1ddab');}
  if(mode==='reality'){for(let i=0;i<4;i++)box((i*83+t*19)%w,28+i*11,18,12,'hsl('+((hue+i*50)%360)+' 55% 63%)');}
  if(mode==='incident'){const x=160+Math.sin(t)*38;circle(x,77,12+Math.sin(t*2)*3,'#f2b97e');box(x-6,62,12,4,'#784d3a');}
 }else if(mode==='stars'||mode==='finale'){
  const pts=Array.from({length:9},()=>[35+r()*250,30+r()*95]);for(let i=1;i<pts.length;i++)line(...pts[i-1],...pts[i],'#7dabc388');
  for(let i=0;i<pts.length;i++){const [x,y]=pts[i];circle(x,y,2+(.5+.5*Math.sin(t*2+i))*2,'#e2daf7');}
  if(mode==='finale'){ctx.save();ctx.translate(160,84);ctx.scale(1+Math.sin(t*1.4)*.05,1+Math.sin(t*1.4)*.05);ctx.beginPath();ctx.moveTo(0,32);ctx.bezierCurveTo(-84,-20,-20,-53,0,-19);ctx.bezierCurveTo(20,-53,84,-20,0,32);ctx.fillStyle='#e6a5b3';ctx.fill();ctx.restore();}
 }else if(mode==='portal'){
  const x=w/2,y=h*.48;for(let i=0;i<8;i++){const q=(i*13+t*20)%105;ctx.strokeStyle='hsla('+((hue+i*22)%360)+' 65% 65% / '+(1-q/120)+')';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y,Math.max(1,q*1.35),Math.max(1,q*.65),t*.25,0,Math.PI*2);ctx.stroke();}
  for(let i=0;i<15;i++){let a=i*.42+t*.65,q=30+(i*19%65);circle(x+Math.cos(a)*q,y+Math.sin(a)*q*.54,2,'#d4e8d8');}
 }else if(mode==='clock'){
  const x=160,y=83;circle(x,y,54,'#112c36');ctx.strokeStyle='#91d8ce';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,53,0,Math.PI*2);ctx.stroke();
  for(let i=0;i<12;i++){let a=i*Math.PI/6;line(x+Math.cos(a)*43,y+Math.sin(a)*43,x+Math.cos(a)*49,y+Math.sin(a)*49,'#c1e4c8',2);}
  for(let i=0;i<3;i++){let a=t*(i+1)*(seed%2?1:-1)+seed%10;line(x,y,x+Math.cos(a)*(18+i*12),y+Math.sin(a)*(18+i*12),i===2?'#e3ad80':'#bee7ce',3-i);}circle(x,y,4,'#e8e3b9');
 }else if(mode==='aurora'||mode==='signal'){
  for(let j=0;j<5;j++){ctx.beginPath();for(let x=0;x<w;x+=3){let y=70+j*14+Math.sin(x/27+t*1.4+j)*14+Math.sin(x/51-t+j)*9;if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.strokeStyle='hsla('+((hue+j*48)%360)+' 73% 70% / .8)';ctx.lineWidth=mode==='aurora'?6:2;ctx.stroke();}
 }else if(mode==='machine'){
  for(let i=0;i<4;i++){let x=62+i*65,y=90+Math.sin(t+i)*15;box(x-16,y-17,32,34,'hsl('+((hue+i*33)%360)+' 30% 37%)');box(x-12,y-13,24,26,'#14333a');box(x-8,y-5,4,4,'#b5e9bf');box(x+4,y-5,4,4,'#b5e9bf');line(x-7,y+7,x+7,y+7,'#d2dbaf',2);}
 }else{
  for(let i=0;i<8;i++){let width=35+r()*205;box(21,31+i*12,width,5,'#213c37');box(21,31+i*12,width*(.25+.65*(.5+.5*Math.sin(t+i))),3,'hsl('+((hue+i*12)%360)+' 49% 65%)');}
 }
 paintEventDetails(ctx,w,h,info,t);
 paintMemory(ctx,w,h,info.ending,t);
 if(info.ending?.themed){ctx.fillStyle='#e8a7bb';ctx.font='bold 11px monospace';ctx.fillText('♥',w-16,h-25);}
 // Small telemetry overlay responds to real console state, not a pre-rendered video.
 if(!info.ending&&info.open){box(7,20,112,18,'#091b1cbb');label('CODE '+String(info.code||'----').padEnd(4,'-')+'  FREQ '+String(info.dial||0).padStart(3,'0'),11,32,'#b8e6aa',8);}
 if(info.ending&&t<2){const p=Math.min(1,t/1.4);box(0,15,w,3,'#d7c08a25');box(0,15,w*p,3,'#d7c08a');label('SIGNAL ACQUIRED',7,26,'#e5d8ae',8);}
 box(0,0,w,15,'#091b1ce8');box(0,h-17,w,17,'#091b1ce8');
 label('OHANA / '+(mode==='city'?'EXTERNAL CAMERA':mode.toUpperCase()+' FEED'),7,10);
 label(info.ending?'EVENT '+String(info.number||0).padStart(3,'0'):'STATION '+(info.open?'SERVICE':'STANDBY'),7,h-5);
 label('● LIVE',w-45,10,'#a6dbad');
 for(let y=0;y<h;y+=2)box(0,y,w,1,'#07110e28');
}
// Selectors share exactly the same data and rules as the accessible equipment controls.
export function cycleExperimentValue(panel,values,index,direction){
 const options=panel?.groups?.[index]?.options;
 if(!Array.isArray(options)||!options.length||!Number.isInteger(index)||![-1,1].includes(direction))return null;
 const next=panel.groups.map((g,i)=>g.options.includes(values?.[i])?values[i]:g.options[0]);
 const at=options.indexOf(next[index]);next[index]=options[(at+direction+options.length)%options.length];return next;
}
function drawExperiment(ctx,panel,values,index,total){
 const w=512,h=256;ctx.fillStyle='#101d1c';ctx.fillRect(0,0,w,h);
 const text=(v,x,y,size=13,color='#b9e6b5')=>{ctx.font='bold '+size+'px monospace';ctx.fillStyle=color;ctx.fillText(String(v),x,y,Math.max(1,ctx.textAlign==='right'?w-170:w-x-8));};
 ctx.fillStyle='#2c4540';ctx.fillRect(0,0,w,35);text('EXPERIMENT MODULE '+String(index+1).padStart(2,'0')+' / '+total,12,23,15);
 text(panel?.label||'Awaiting module',12,57,20,'#e0e9c9');
 const groups=panel?.groups||[];
 groups.forEach((g,i)=>{const y=76+i*30;ctx.fillStyle=i%2?'#1c302c':'#223a34';ctx.fillRect(9,y,w-18,26);text(String(i+1)+'. '+g.label,17,y+17,12,'#a4bdad');ctx.save();ctx.textAlign='right';text(values?.[i]??g.options[0],w-65,y+18,14,'#eff4c8');ctx.restore();});
 text('SELECT WITH +/-  •  EXECUTE BELOW',12,244,12,'#a0bda8');
}

export function mountPhysicalStage(root,onAction){
 root.innerHTML='<div class="oc-stage-bar"><div><strong>REALITY CONTROL TERMINAL</strong><span data-oc-stage-label>EXTERNAL CAMERA • ONLINE</span></div><details class="oc-settings" data-stage-settings><summary aria-label="Game settings" title="Game settings"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.7 2.4 2.9-.1 1 2.7 2.7 1.1-.1 2.9 2.4 1.7-1.7 2.4-2.9-.1-1.1 2.7-2.7 1-.1 2.9-2.4-1.7-2.4 1.7-1.1-2.7-2.9.1-1-2.7-2.7-1.1.1-2.9-2.4-1.7 1.7-2.4 2.9.1 1.1-2.7 2.7-1 .1-2.9z" transform="translate(1 1) scale(.88)"/><circle cx="12" cy="12" r="3.2"/></svg></summary><div class="oc-settings-panel"><div class="oc-settings-head"><strong>Game settings</strong><button type="button" data-stage="settings-close" aria-label="Close settings">×</button></div><p class="oc-label">CAMERA &amp; GRAPHICS</p><div class="oc-stage-view"><button type="button" data-stage="left" aria-label="Rotate console left">◀</button><button type="button" data-stage="center" aria-label="Center console">◎</button><button type="button" data-stage="right" aria-label="Rotate console right">▶</button><button type="button" data-stage="zoom" aria-label="Toggle close-up view">＋</button><button type="button" data-stage="quality" aria-label="Switch between 3D and lightweight view">3D</button><button type="button" data-stage="fullscreen" aria-label="Toggle fullscreen" title="Fullscreen">⛶</button></div><p class="oc-label">AUDIO &amp; NARRATION</p><button class="oc-button" type="button" data-oc="mute">Sound on</button><div data-oc-voice-settings></div></div></details></div><div class="oc-stage-window"><canvas class="oc-stage-fallback" width="320" height="180" aria-label="Animated external camera monitor"></canvas><div class="oc-stage-webgl" aria-hidden="true"></div><p class="oc-stage-help">Loading interactive console…</p></div><div class="oc-stage-actions"><button class="oc-button oc-reset" type="button" data-oc="reset">↻ Reset</button><button class="oc-button" type="button" data-oc="toggle-inspect">Controls</button><button class="oc-button" type="button" data-oc="tab-archive">Archive</button><button class="oc-button" type="button" data-oc="tab-memories">Memories</button><button class="oc-button" type="button" data-oc="read-monitor">▶ Read</button><button class="oc-button" type="button" data-oc="voice-pause">Pause</button><button class="oc-button" type="button" data-oc="director-welcome">♡ Wyatt</button><button class="oc-button" type="button" data-oc="exit">Exit</button><button class="oc-button oc-primary" type="button" data-oc="director-final" hidden>♡ Final voice message</button><button class="oc-button oc-primary" type="button" data-oc="finish" hidden>Continue story</button></div><div class="oc-stage-status"><span><i></i> <b data-stage-state>STANDBY</b></span><span data-stage-lock>SEALED</span><span data-stage-progress>0 / 626</span></div><p class="oc-stage-transcript" data-stage-transcript role="status" tabindex="-1" hidden></p><p class="oc-voice-status" data-narrator-status role="status"></p><p class="oc-stage-save" role="status" data-stage-save>Connecting to discovery archive…</p>';
 const fallback=root.querySelector('.oc-stage-fallback'),ctx=fallback.getContext('2d'),surface=root.querySelector('.oc-stage-webgl'),help=root.querySelector('.oc-stage-help'),label=root.querySelector('[data-oc-stage-label]'),transcript=root.querySelector('[data-stage-transcript]');
 let info={},labIndex=0,labOpen=false,destroyed=false,visible=true,raf=0,last=0,epoch=performance.now(),signature='',three=null,lightweight=false,angle=0,desired=0,zoom=0,desiredZoom=0,pressAt=-100,previousRed=0;
 function currentLab(){return info.labs?.[labIndex];}
 function refreshLab(){
  if(!three)return;const panel=currentLab();const show=Boolean(labOpen&&info.open&&!info.ending&&panel&&!lightweight);
  three.labGroup.visible=show;three.labRows.forEach((row,i)=>{row.visible=show&&i<(panel?.groups.length||0);});
  if(show){drawExperiment(three.labCtx,panel,info.panels?.[panel.id],labIndex,info.labs.length);three.labTexture.needsUpdate=true;}
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const renderFrame=now=>{
  if(destroyed)return;raf=requestAnimationFrame(renderFrame);
  if(!visible||document.hidden||now-last<(reduced?1000:42))return;last=now;
  const t=reduced?0:(now-epoch)/1000;if(ctx)paint(ctx,320,180,info,t);
  if(three&&!lightweight){three.texture.needsUpdate=true;angle+=(desired-angle)*(reduced?1:.15);zoom+=(desiredZoom-zoom)*(reduced?1:.12);const distance=(three.camera.aspect<1.25?6.65:6.8)-zoom*1.35;three.camera.position.set(Math.sin(angle)*distance,3.65-zoom*.28,Math.cos(angle)*distance);three.camera.lookAt(0,1.65+zoom*.03,0);three.red.position.y=1.27-(reduced?0:Math.max(0,1-(now-pressAt)/250)*.12);three.knob.rotation.y=(info.dial||0)*Math.PI/90;three.needle.rotation.z=-.78+Math.min(1,(info.dial||0)/999)*1.56+(reduced?0:Math.sin(t*2)*.035);three.beacon.material.emissiveIntensity=info.ending?1.0+(reduced?0:Math.sin(t*1.8)*.2):.28;three.fan.rotation.z=reduced?0:t*2;three.meters.forEach((m,i)=>{m.material.emissiveIntensity=info.ending?.final ? .9 : info.ending ? .55 : reduced ? .35 : .32+Math.sin(t*2+i)*.18;});try{three.renderer.render(three.scene,three.camera);}catch{setLight(true);help.textContent='3D interrupted. All puzzle controls remain available in Lite mode.';}}
 };
 function update(next){
  const sig=next.ending?.id||'idle';if(sig!==signature){epoch=performance.now();signature=sig;}
  if((next.redCount||0)>previousRed)pressAt=performance.now();previousRed=next.redCount||0;info=next;root.querySelector('[data-stage-state]').textContent=next.ending?'OUTCOME RECORDED':next.open?'SERVICE MODE':'STANDBY';root.querySelector('[data-stage-lock]').textContent=next.tool?'TOOL ACQUIRED':'TOOL NOT FOUND';root.querySelector('[data-stage-progress]').textContent=(next.found||0)+' / '+(next.total||626);root.querySelector('[data-stage-save]').textContent=next.cloudStatus||'Connecting to discovery archive…';root.classList.toggle('oc-stage-outcome',Boolean(next.ending));if(three&&next.decoration?.placards){for(const [id,card] of Object.entries(three.memorySigns)){const lines=next.decoration.placards[id];if(Array.isArray(lines))card.userData.rewrite(lines);}}if(!next.open||next.ending){labOpen=false;labIndex=0;}refreshLab();root.querySelector('[data-oc="toggle-inspect"]').textContent=next.inspectOpen?'Hide controls':'Show controls';root.querySelector('[data-oc="toggle-inspect"]').setAttribute('aria-expanded',String(Boolean(next.inspectOpen)));root.querySelector('[data-oc="mute"]').textContent=next.muted?'Sound off':'Sound on';root.querySelector('[data-oc="finish"]').hidden=!next.ending?.final;transcript.textContent=next.ending?next.ending.title+' — '+next.ending.text:next.message||'';transcript.hidden=!transcript.textContent;label.textContent=(next.ending?'EVENT '+String(next.number).padStart(3,'0'):'CAMERA '+(next.open?'SERVICE':'ONLINE'))+' • '+(next.found||0)+' / '+(next.total||626);
  if(three){three.screw.visible=Boolean(next.tool);three.drawer.position.z=next.tool?1.92:1.66;three.drawerHandle.position.z=next.tool?2.07:1.81;three.tool.visible=Boolean(next.tool);three.hatch.rotation.x=next.open?-.72:0;three.hatch.position.y=next.open?1.42:1.13;three.light.material.color.set(next.ending?0xffbd68:next.open?0x70e4a1:0x91ccab);three.controls.forEach(o=>{o.visible=!(o.userData.action==='screw'&&!next.tool)&&(!o.userData.serviceOnly||next.open)&&(!o.userData.coverUntilOpen||!next.open);});}
  if(ctx)paint(ctx,320,180,info,0);
 }
 const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??true;}):null;observer?.observe(root);
 function setLight(value){lightweight=value;refreshLab();root.classList.toggle('oc-stage-lite',value||!three);root.querySelector('[data-stage="quality"]').textContent=value||!three?'Lite':'3D';root.querySelector('[data-stage="quality"]').setAttribute('aria-pressed',String(value||!three));help.textContent=value||!three?'Lite mode · use the control deck.':'Tap the machine or use the control deck.';}
 function action(ev){const b=ev.target.closest('[data-stage]');if(!b){if(root.classList.contains('oc-expanded')&&ev.target.closest('[data-oc="toggle-inspect"],[data-oc^="tab-"],[data-oc="exit"],[data-oc="finish"]')){root.classList.remove('oc-expanded');root.querySelector('[data-stage="fullscreen"]').setAttribute('aria-pressed','false');if(document.fullscreenElement===document.documentElement)document.exitFullscreen?.().catch(()=>{});}return;}const a=b.dataset.stage;if(a==='settings-close'){const settings=root.querySelector('[data-stage-settings]');settings.open=false;settings.querySelector('summary').focus();return;}if(a==='left')desired=Math.max(-.7,desired-.22);if(a==='right')desired=Math.min(.7,desired+.22);if(a==='center'){desired=0;desiredZoom=0;root.querySelector('[data-stage="zoom"]').textContent='＋';}if(a==='zoom'){desiredZoom=desiredZoom?0:1;b.textContent=desiredZoom?'−':'＋';}if(a==='quality'&&three)setLight(!lightweight);if(a==='fullscreen'){root.querySelector('[data-stage-settings]').open=false;const expanded=!root.classList.contains('oc-expanded');root.classList.toggle('oc-expanded',expanded);b.setAttribute('aria-pressed',String(expanded));if(expanded&&document.documentElement.requestFullscreen&&!document.fullscreenElement){document.documentElement.requestFullscreen().catch(()=>{});}else if(!expanded&&document.fullscreenElement===document.documentElement){document.exitFullscreen?.().catch(()=>{});}}}
 const closeSettings=ev=>{if(ev.key==='Escape'){const settings=root.querySelector('[data-stage-settings]');if(settings.open){settings.open=false;settings.querySelector('summary').focus();ev.stopPropagation();}}};root.addEventListener('keydown',closeSettings);root.addEventListener('click',action);const fullChange=()=>{const b=root.querySelector('[data-stage="fullscreen"]');if(!document.fullscreenElement){root.classList.remove('oc-expanded');b.setAttribute('aria-pressed','false');}};document.addEventListener('fullscreenchange',fullChange);raf=requestAnimationFrame(renderFrame);root.classList.add('oc-stage-lite');
 async function build(){
  let T,renderer;try{
   T=await import('./vendor/three-0.187.js?v=locations');if(destroyed)return;
   renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.setClearColor(0x1d2837);surface.append(renderer.domElement);
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1,.1,60);camera.position.set(0,4.5,8);camera.lookAt(0,1.25,0);
   scene.add(new T.HemisphereLight(0xc9d9f0,0x303b42,1.75));const lamp=new T.DirectionalLight(0xdbe9ff,2.3);lamp.position.set(-4,7,5);scene.add(lamp);const rim=new T.DirectionalLight(0x80d6d1,1.2);rim.position.set(5,4,-3);scene.add(rim);
   const mat=(c,metal=.15)=>new T.MeshStandardMaterial({color:c,roughness:.64,metalness:metal});
   const dark=mat(0x344454,.25),metal=mat(0x8294a0,.22),edge=mat(0x192a32,.3),brass=mat(0x92927d,.35),red=mat(0xc5362c,.1),black=mat(0x0c181b),ivory=mat(0xb0b3a0);
   const controls=[];
   function mesh(g,m,x,y,z,action){const o=new T.Mesh(g,m);o.position.set(x,y,z);scene.add(o);if(action){o.userData.action=action;controls.push(o);}return o;}
   const box=(a,b,c,m,x,y,z,act)=>mesh(new T.BoxGeometry(a,b,c),m,x,y,z,act);
   const cyl=(a,b,h,m,x,y,z,act)=>mesh(new T.CylinderGeometry(a,b,h,24),m,x,y,z,act);
   box(22,.16,20,black,0,-1.28,0);
   box(5.6,.48,3.2,edge,0,.28,.08);box(5.45,.66,3.04,dark,0,.65,.08);box(5.36,.14,2.98,metal,0,1.03,.08);box(5.53,.12,3.12,brass,0,.45,.08);
   box(4.75,.36,.55,dark,0,1.22,-1.1);box(4.65,2.03,.55,edge,0,2.15,-1.19);box(4.53,1.92,.3,metal,0,2.15,-.94);
   box(4.04,1.75,.14,black,0,2.16,-.75);
   if(!ctx)throw Error('Canvas unavailable');const texture=new T.CanvasTexture(fallback);texture.minFilter=T.NearestFilter;texture.magFilter=T.NearestFilter;if(T.SRGBColorSpace)texture.colorSpace=T.SRGBColorSpace;
   mesh(new T.PlaneGeometry(3.76,1.64),new T.MeshBasicMaterial({map:texture}),0,2.17,-.665,'monitor-view');
   for(let x of [-2.13,2.13])for(let y of [1.33,2.96]){let v=cyl(.055,.055,.035,brass,x,y,-.77);v.rotation.x=Math.PI/2;}
   const light=box(.11,.11,.05,mat(0x91ccab),2.04,1.43,-.64);
   const redBase=cyl(.42,.46,.13,edge,0,1.13,.78,'red');const redButton=cyl(.33,.36,.18,red,0,1.27,.78,'red');
   const plate=box(1.03,.06,.45,brass,-1.51,1.15,-.02,'plate');
   const drawer=box(1.46,.43,.16,metal,.1,.69,1.66,'drawer');const drawerHandle=box(.46,.1,.18,edge,.1,.7,1.81,'drawer');
   const screw=cyl(.12,.12,.07,ivory,-.49,1.15,1.13,'screw');
   const cup=cyl(.29,.22,.46,ivory,1.94,1.32,.7,'cup');cyl(.245,.245,.025,mat(0x4d3225),1.94,1.56,.7,'cup');const handle=mesh(new T.TorusGeometry(.15,.055,8,16),ivory,2.23,1.34,.7,'cup');handle.rotation.y=Math.PI/2;
   const clock=cyl(.34,.34,.13,brass,1.63,1.16,-.08,'clock');cyl(.28,.28,.14,ivory,1.63,1.18,-.08,'clock');box(.035,.025,.21,black,1.63,1.263,-.04,'clock');box(.13,.025,.03,black,1.69,1.264,-.08,'clock');
   const panel=box(1.3,.095,.95,metal,1.55,1.13,.15,'tab-service');const hatch=panel;for(let i=0;i<3;i++)box(.93,.025,.025,dark,1.55,1.192,-.11+i*.25,'tab-service');
   const lab=box(.72,.09,.5,edge,1.05,1.13,1.05,'tab-labs');lab.userData.serviceOnly=true;lab.visible=false;for(let i=0;i<3;i++){const switchMesh=cyl(.075,.075,.08,brass,.88+i*.17,1.21,1.05,'tab-labs');switchMesh.userData.serviceOnly=true;switchMesh.visible=false;}
   function textPlane(text,x,z,width,act){const c=document.createElement('canvas');c.width=256;c.height=64;const p=c.getContext('2d');p.fillStyle='#25322f';p.fillRect(0,0,256,64);p.fillStyle='#e1d7ae';p.textAlign='center';p.font='bold 24px monospace';p.fillText(text,128,41);const map=new T.CanvasTexture(c);const o=mesh(new T.PlaneGeometry(width,width/4),new T.MeshBasicMaterial({map,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),x,1.205,z,act);o.rotation.x=-Math.PI/2;return o;}
   textPlane('STATION 626',-1.51,-.02,.94,'plate');textPlane('SERVICE',1.55,-.42,1.04,'tab-service');const labLabel=textPlane('EXPERIMENTS',1.05,1.4,.82,'tab-labs');labLabel.userData.serviceOnly=true;labLabel.visible=false;
   for(let i=0;i<6;i++)box(.11,.06,.34,edge,-2.3+i*.17,1.12,-.38);
   // The maintenance face exposes a real number pad and four signal contacts.
   // Every mesh invokes the same authorized game action as its native equivalent.
   const servicePart=(o,value)=>{o.userData.serviceOnly=true;if(value!==undefined)o.userData.value=String(value);o.visible=false;return o;};
   const serviceBackdrop=box(1.36,.46,.095,dark,-1.52,.68,1.68);serviceBackdrop.userData.serviceOnly=true;controls.push(serviceBackdrop);serviceBackdrop.userData.action='tab-service';serviceBackdrop.visible=false;
   function frontLabel(text,x,y,z,width,height,action,value){
    const c=document.createElement('canvas');c.width=128;c.height=64;const p=c.getContext('2d');p.fillStyle='#263735';p.fillRect(0,0,128,64);p.fillStyle='#e2e7cc';p.textAlign='center';p.font='bold 38px monospace';p.fillText(text,64,45);const map=new T.CanvasTexture(c);return servicePart(mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map}),x,y,z,action),value);
   }
   [1,2,3,4,5,6,7,8,9,'CLR',0,'↵'].forEach((n,i)=>{
     const x=-2.02+(i%4)*.31,y=.83-Math.floor(i/4)*.145,a=n==='CLR'?'clear':n==='↵'?'submit':'digit';
     servicePart(box(.28,.12,.075,metal,x,y,1.76,a),n);
     frontLabel(String(n),x,y,1.802,.255,.11,a,n);
   });
   [['gold',0xe5bf63],['blue',0x70b7f4],['green',0x71d68e],['pink',0xec9ac7]].forEach(([value,color],i)=>{
     const o=cyl(.09,.09,.075,mat(color),.94+i*.29,.72,1.72,'wire');o.rotation.x=Math.PI/2;servicePart(o,value);
   });
   servicePart(box(.36,.16,.09,brass,2.23,.72,1.71,'key'));
   frontLabel('KEY',2.23,.72,1.765,.33,.14,'key');

   // Physical station scenery: a grounded cabinet, support legs, instrument rails,
   // conduit, fasteners, indicator lamps and an analogue meter.
   const wood=mat(0x58636a,.02),wall=mat(0x3a4a58,.05),rubber=mat(0x141d1f),steel=mat(0x9da79d,.65);
   box(7.9,.22,4.4,wood,0,-.04,.15);
   for(const x of [-3.4,3.4])for(const z of [-1.5,1.7])box(.3,1.1,.3,edge,x,-.65,z);
   box(13,5,.18,wall,0,2.4,-3.4);box(.16,4.8,4.8,wall,-4.8,2.3,-1.0);box(.16,4.8,4.8,wall,4.8,2.3,-1.0);
   for(let x=-4;x<=4;x+=2){box(.035,4.5,.045,edge,x,2.1,-3.28);for(let y of [.3,3.8])box(.12,.12,.07,steel,x,y,-3.25);}
   box(9,.1,.13,edge,0,3.72,-3.22);box(8.8,.08,.08,brass,0,3.61,-3.16);
   for(const x of [-2.35,2.35]){box(.18,.23,.22,rubber,x,.12,1.2);box(.18,.23,.22,rubber,x,.12,-1.2);}
   for(const x of [-2.53,2.53])for(const z of [-1.22,1.39]){const fastener=cyl(.07,.07,.036,steel,x,1.13,z);box(.095,.018,.018,edge,x,1.156,z);}
   for(let i=0;i<7;i++){box(.12,.055,.27,edge,-2.39+i*.15,1.125,-.86);box(.12,.055,.27,edge,1.46+i*.14,1.125,-.86);}
   for(let i=0;i<5;i++)box(.035,.25,.13,edge,2.738,.68,-.68+i*.22);
   const beaconMat=new T.MeshStandardMaterial({color:0xd9a454,emissive:0xb67f25,emissiveIntensity:.35,roughness:.32});
   cyl(.22,.24,.08,edge,2.0,3.24,-1.05);const beacon=cyl(.14,.19,.24,beaconMat,2,3.4,-1.05);
   for(let i=0;i<3;i++){const a=i*Math.PI*2/3;box(.035,.26,.035,steel,2+Math.cos(a)*.17,3.39,-1.05+Math.sin(a)*.17);}
   const tool=box(.42,.07,.09,steel,-.05,.97,1.75);tool.rotation.y=.35;tool.visible=false;
   const toolGrip=box(.17,.09,.12,red,-.19,.97,1.8);tool.add(toolGrip);toolGrip.position.set(-.17,0,.035);
   // A real rotating needle is in front of the analog meter.
   box(.64,.44,.13,edge,2.02,2.48,-.63);
   box(.56,.35,.025,ivory,2.02,2.48,-.55);
   for(let i=0;i<7;i++){let a=(-.85+i*.28);const mark=box(.018,.055,.02,black,2.02+Math.sin(a)*.23,2.38+Math.cos(a)*.20,-.525);mark.rotation.z=-a;}
   const needle=box(.018,.18,.025,red,2.02,2.46,-.49);const pivot=cyl(.035,.035,.028,brass,2.02,2.42,-.47);pivot.rotation.x=Math.PI/2;
   const fan=mesh(new T.TorusGeometry(.19,.025,8,20),steel,-2.02,2.68,-.61);
   for(let i=0;i<4;i++){const a=i*Math.PI/2;const blade=box(.07,.28,.024,dark,0,0,0);fan.add(blade);blade.position.set(Math.sin(a)*.06,Math.cos(a)*.06,0);blade.rotation.z=a;}
   for(let i=0;i<4;i++){const col=[0x79d5a4,0xe7bd6e,0x72b2ce,0xd76f68][i];const ledmat=new T.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:.45});const o=cyl(.045,.045,.034,ledmat,-2.18+i*.105,1.48,-.60);o.rotation.x=Math.PI/2;}
   // Reset switch remains usable in an outcome; other physical controls stay locked.
   // Reset mounted directly on the right-hand CRT bezel, below the analog meter.
   box(.40,.29,.075,edge,2.06,1.78,-.59,'reset');
   const resetBase=cyl(.125,.145,.07,brass,2.06,1.78,-.535,'reset');resetBase.rotation.x=Math.PI/2;
   const resetButton=cyl(.098,.115,.08,mat(0x507866),2.06,1.78,-.47,'reset');resetButton.rotation.x=Math.PI/2;
   const resetLabelCanvas=document.createElement('canvas');resetLabelCanvas.width=256;resetLabelCanvas.height=64;
   const rp=resetLabelCanvas.getContext('2d');rp.fillStyle='#202e32';rp.fillRect(0,0,256,64);rp.fillStyle='#d5e0c8';rp.textAlign='center';rp.font='bold 42px monospace';rp.fillText('RESET',128,46);
   const resetTexture=new T.CanvasTexture(resetLabelCanvas);
   mesh(new T.PlaneGeometry(.40,.10),new T.MeshBasicMaterial({map:resetTexture}),2.06,1.56,-.55,'reset');

   // Direct manipulation of the frequency receiver and the service documents.
   const frequencyBase=servicePart(box(.86,.07,.53,edge,-1.0,1.16,-.46,'tab-service'));
   const knob=servicePart(cyl(.17,.19,.13,brass,-1.22,1.25,-.46,'dial'),1);const notch=box(.025,.014,.11,edge,0,0,0);knob.add(notch);notch.position.set(0,.071,.04);
   const decKnob=servicePart(cyl(.11,.13,.1,metal,-.78,1.25,-.47,'dial'),-1);
   const coarse=servicePart(cyl(.10,.12,.1,metal,-.96,1.25,-.28,'dial'),100);
   const tune=servicePart(box(.23,.10,.18,mat(0x58836e),-.65,1.24,-.28,'tune'));
   for(const [label,x,z,w,action,value] of [['+1',-1.22,-.72,.29,'dial',1],['-1',-.78,-.72,.25,'dial',-1],['+100',-.96,-.08,.31,'dial',100],['TUNE',-.65,-.08,.29,'tune']]){
    servicePart(textPlane(label,x,z,w,action),value);
   }
   servicePart(box(.82,.045,.49,ivory,.52,1.17,-.38,'note'));
   servicePart(textPlane('SERVICE LOG',.52,-.38,.75,'note'));
   servicePart(box(.47,.04,.2,brass,2.03,1.16,1.37,'credits'));
   servicePart(textPlane('MK-626',2.03,1.37,.42,'credits'));

   // Original note and subtle wear marks make the scene feel like a used workstation.
   function paperNote(lines,x,y,z,w,h,rot,act){
    const c=document.createElement('canvas');c.width=512;c.height=240;const p=c.getContext('2d');
    const map=new T.CanvasTexture(c);const o=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide}),x,y,z,act);o.rotation.z=rot;
    let last='';o.userData.rewrite=next=>{const signature=next.join('|');if(signature===last)return;last=signature;p.fillStyle='#c8c5a1';p.fillRect(0,0,512,240);p.fillStyle='#b8b48e';p.fillRect(0,222,512,18);p.strokeStyle='#9d9b7e';p.strokeRect(8,8,496,224);p.fillStyle='#303d3e';p.textAlign='center';p.font='bold 35px monospace';next.slice(0,4).forEach((v,i)=>p.fillText(String(v),256,65+i*47,476));map.needsUpdate=true;};o.userData.rewrite(lines);return o;
   }
   const memorySigns={
    handover:paperNote(['BACK SOON','LEAVE IT ALONE'],-2.56,2.04,-.48,.83,.52,.09,'tab-memories'),
    station:paperNote(['OHANA','SHIFT 626'],3.0,2.55,-3.18,.9,.56,-.08,'tab-memories'),
    service:paperNote(['MAINTENANCE','REPORT DUE'],-3.3,2.62,-3.18,.95,.59,.12,'tab-memories')
   };
   const rng=random(626);for(let i=0;i<28;i++){const mark=box(.05+rng()*.21,.002,.008,edge,(rng()-.5)*4.7,1.103,(rng()-.5)*2.6);mark.rotation.y=rng()*Math.PI;}
   // Decorative blank covers hide the actual controls until the screwdriver is used.
   const blankCover=box(1.37,.05,.52,metal,-1.48,1.12,1.03,'drawer');
   blankCover.userData.coverUntilOpen=true;
   const coverTag=textPlane('FIELD ACCESS',-1.48,1.03,1.05,'drawer');coverTag.userData.coverUntilOpen=true;
   const monitorFrame=box(4.28,.09,.10,dark,0,1.26,-.62);box(4.28,.09,.10,dark,0,3.06,-.62);

   // Workshop detailing uses deterministic generated textures and original geometry.
   function wearMap(base,light,dark,seed){
    const c=document.createElement('canvas');c.width=256;c.height=256;const p=c.getContext('2d'),rnd=random(seed);
    p.fillStyle=base;p.fillRect(0,0,256,256);
    for(let i=0;i<2400;i++){p.fillStyle=rnd()>.55?light:dark;p.globalAlpha=.035+rnd()*.10;p.fillRect(rnd()*256,rnd()*256,1+rnd()*4,1+rnd()*2);}
    for(let i=0;i<65;i++){p.globalAlpha=.14;p.strokeStyle=dark;const x=rnd()*256,y=rnd()*256;p.beginPath();p.moveTo(x,y);p.lineTo(x+5+rnd()*15,y+rnd()*3);p.stroke();}
    const map=new T.CanvasTexture(c);if(T.SRGBColorSpace)map.colorSpace=T.SRGBColorSpace;return map;
   }
   metal.map=wearMap('#a0acb1','#e2e3d7','#3c535c',662);metal.color.set(0xffffff);metal.needsUpdate=true;
   dark.map=wearMap('#526477','#7d91a1','#1d2b3e',626);dark.color.set(0xffffff);dark.needsUpdate=true;
   const bolts=mat(0xaeb9b8,.65);const conduit=mat(0x34454a,.2);
   for(const x of [-2.27,2.27]){for(const y of [1.34,2.92]){const screwHead=cyl(.042,.045,.025,bolts,x,y,-.72);screwHead.rotation.x=Math.PI/2;box(.06,.01,.012,black,x,y,-.702);}}
   for(let j=0;j<13;j++)box(.20,.035,.035,edge,-2.10+j*.34,3.12,-.89);
   for(let j=0;j<7;j++)box(.18,.03,.025,black,-2.49,1.66+j*.12,-.69);
   for(let j=0;j<6;j++)box(.18,.025,.027,black,2.49,2.02+j*.11,-.7);
   // Cable loops and connectors on the exterior wall.
   for(let i=0;i<3;i++){const curve=new T.CatmullRomCurve3([new T.Vector3(-2.35+i*.13,1.12,-1.36),new T.Vector3(-2.78+i*.12,.85,-1.84),new T.Vector3(-2.95+i*.11,1.42,-2.7),new T.Vector3(-2.85+i*.10,2.62,-3.13)]);mesh(new T.TubeGeometry(curve,16,.024,6,false),conduit,0,0,0);}
   box(.73,.48,.16,edge,-2.83,2.79,-3.15);box(.62,.37,.03,metal,-2.83,2.79,-3.055);for(let i=0;i<3;i++)box(.11,.12,.045,black,-3.02+i*.19,2.78,-3.02);
   // Worn yellow/black hazard strip, engraved serial plate and pen.
   const stripe=document.createElement('canvas');stripe.width=256;stripe.height=32;const sp=stripe.getContext('2d');sp.fillStyle='#bdab62';sp.fillRect(0,0,256,32);sp.fillStyle='#283336';for(let x=-32;x<256;x+=40){sp.beginPath();sp.moveTo(x,0);sp.lineTo(x+18,0);sp.lineTo(x+50,32);sp.lineTo(x+32,32);sp.fill();}
   const stripeTex=new T.CanvasTexture(stripe);mesh(new T.PlaneGeometry(1.08,.135),new T.MeshBasicMaterial({map:stripeTex}),.15,.42,1.696);
   const pen=cyl(.025,.025,.44,mat(0x293c61),-2.05,1.15,.36);pen.rotation.z=Math.PI/2;
   const penTip=cyl(.004,.025,.07,bolts,-1.81,1.15,.36);penTip.rotation.z=-Math.PI/2;
   // Small illuminated backlit status indicators are noninteractive decoration.
   const meters=[];for(let i=0;i<3;i++){const em=new T.MeshStandardMaterial({color:0x68a792,emissive:0x4fae82,emissiveIntensity:.35,roughness:.4});const indicator=box(.075,.11,.035,em,1.78+i*.15,1.37,-.54);meters.push(indicator);}

   // A physical swing-out experiment terminal. Native controls remain available.
   const labGroup=new T.Group();labGroup.position.set(0,2.2,-.25);scene.add(labGroup);labGroup.visible=false;
   const labCanvas=document.createElement('canvas');labCanvas.width=512;labCanvas.height=256;const labCtx=labCanvas.getContext('2d');if(!labCtx)throw Error('Experiment display unavailable');
   const labTexture=new T.CanvasTexture(labCanvas);labTexture.minFilter=T.LinearFilter;labTexture.magFilter=T.LinearFilter;
   function labMesh(g,m,x,y,z,act,value,parent=labGroup){const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);if(act){o.userData.action=act;o.userData.value=value;controls.push(o);}return o;}
   const lb=(w,h,d,m,x,y,z,act,value,parent)=>labMesh(new T.BoxGeometry(w,h,d),m,x,y,z,act,value,parent);
   lb(4.15,2.02,.18,edge,0,0,0);lb(3.98,1.86,.035,metal,0,0,.105);
   labMesh(new T.PlaneGeometry(3.07,1.53),new T.MeshBasicMaterial({map:labTexture}),-.36,.08,.14);
   const labRows=[];
   const buttonLabel=(label,x,y,act,value,parent=labGroup)=>{
    lb(.34,.22,.10,brass,x,y,.18,act,value,parent);
    const c=document.createElement('canvas');c.width=96;c.height=64;const p=c.getContext('2d');p.fillStyle='#303b35';p.fillRect(0,0,96,64);p.fillStyle='#e6e8bd';p.textAlign='center';p.font='bold 32px monospace';p.fillText(label,48,43);
    const tex=new T.CanvasTexture(c);labMesh(new T.PlaneGeometry(.30,.18),new T.MeshBasicMaterial({map:tex}),x,y,.236,act,value,parent);
   };
   for(let i=0;i<5;i++){const row=new T.Group();labGroup.add(row);labRows.push(row);buttonLabel('−',1.37,.39-i*.23,'lab-cycle',i+':-1',row);buttonLabel('+',1.76,.39-i*.23,'lab-cycle',i+':1',row);}
   buttonLabel('◀',-1.63,-.79,'lab-prev');buttonLabel('▶',-1.22,-.79,'lab-next');buttonLabel('GO',.98,-.79,'lab-commit');buttonLabel('×',1.76,.77,'lab-close');

   const resize=()=>{const w=Math.max(1,surface.clientWidth),h=Math.max(1,surface.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w/h<1.25?62:w/h<1.6?53:45;camera.updateProjectionMatrix();};
   const ro=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;ro?.observe(surface);window.addEventListener('resize',resize);
   const ray=new T.Raycaster(),pointer=new T.Vector2();
   const pick=ev=>{if(lightweight)return;const b=renderer.domElement.getBoundingClientRect();if(!b.width||!b.height)return;pointer.set((ev.clientX-b.left)/b.width*2-1,-(ev.clientY-b.top)/b.height*2+1);ray.setFromCamera(pointer,camera);const hits=ray.intersectObjects(scene.children.filter(o=>o.visible),true);const visibleTree=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};const nearest=hits.find(hit=>visibleTree(hit.object));if(!nearest)return;let obj=nearest.object;while(obj&&!obj.userData?.action)obj=obj.parent;return obj&&controls.includes(obj)&&(!info.ending||['reset','monitor-view'].includes(obj.userData.action))?obj.userData:undefined;};
   const hit=ev=>{const a=pick(ev);if(!a)return;
    if(a.action==='tab-labs'&&info.open){labOpen=true;labIndex=0;desired=0;refreshLab();onAction('stage-activity');return;}
    if(a.action==='lab-close'){labOpen=false;refreshLab();onAction('stage-activity');return;}
    if(a.action==='lab-prev'||a.action==='lab-next'){const n=info.labs?.length||1;labIndex=(labIndex+(a.action==='lab-next'?1:-1)+n)%n;refreshLab();onAction('stage-activity');return;}
    if(a.action==='lab-cycle'){const p=currentLab();if(p)onAction('panel-cycle:'+p.id,a.value);return;}
    if(a.action==='lab-commit'){const p=currentLab();if(p)onAction('commit:'+p.id);return;}
    if(a.action==='monitor-view'){desiredZoom=desiredZoom?0:1;root.querySelector('[data-stage="zoom"]').textContent=desiredZoom?'−':'＋';return;}onAction(a.action,a.value);};const hover=ev=>{renderer.domElement.style.cursor=pick(ev)?'pointer':'default';};renderer.domElement.addEventListener('click',hit);renderer.domElement.addEventListener('pointermove',hover);
   const lost=ev=>{ev.preventDefault();setLight(true);help.textContent='Graphics connection interrupted. Use the available Lite controls.';};renderer.domElement.addEventListener('webglcontextlost',lost);
   three={scene,camera,renderer,texture,controls,screw,red:redButton,drawer,drawerHandle,tool,hatch,needle,beacon,fan,light,knob,labGroup,labRows,labCtx,labTexture,memorySigns,meters,dispose(){ro?.disconnect();window.removeEventListener('resize',resize);renderer.domElement.removeEventListener('click',hit);renderer.domElement.removeEventListener('pointermove',hover);renderer.domElement.removeEventListener('webglcontextlost',lost);const mats=new Set(),geos=new Set(),maps=new Set();scene.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material){mats.add(o.material);if(o.material.map)maps.add(o.material.map);}});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());maps.forEach(m=>m.dispose());renderer.dispose();renderer.domElement.remove();}};
   if(destroyed){three.dispose();return;}setLight(false);resize();update(info);
  }catch(err){renderer?.dispose();surface.replaceChildren();three=null;setLight(true);help.textContent='3D unavailable on this device. The animated monitor and all puzzle controls still work.';}
 }
 build();
 return{update,destroy(){if(destroyed)return;destroyed=true;cancelAnimationFrame(raf);observer?.disconnect();root.removeEventListener('click',action);root.removeEventListener('keydown',closeSettings);document.removeEventListener('fullscreenchange',fullChange);if(root.classList.contains('oc-expanded')&&document.fullscreenElement===document.documentElement)document.exitFullscreen?.().catch(()=>{});three?.dispose();}};
}
