// Original vector sets, actors and choreography. No puzzle solutions or private gift content.
// All story-specific parameters are taken from an already authorized ending record.
const TAU=Math.PI*2;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
const mix=(a,b,t)=>a+(b-a)*t;
const colors={gold:'#f2ca78',blue:'#80bde7',green:'#87d69a',pink:'#e9a2c8'};
const palette=['#e9b97b','#b3dcbd','#a2bedf','#e3a5bf','#e6d4a1'];
export function storyDirection(ending={}){
 const c=ending.originalCondition||ending.condition||{},v=Array.isArray(c.value)?c.value.map(String):[],text=String(ending.title||'').toLowerCase();
 if(ending.final)return {kind:'final',set:'night',actors:['heart'],beats:['arrival','union','reveal']};
 if(ending.personal&&ending.visual)return {kind:'memory',set:'night',actors:[String(ending.visual)],beats:['arrival','memory','hold']};
 switch(c.panel){
 case 'chronology':return {kind:'time',set:v[0],actors:[v[1]],action:v[2],beats:['arrival','experiment','consequence']};
 case 'command':return {kind:'command',set:'laboratory',actors:[v[1]],action:v[0],beats:['command','execution','consequence']};
 case 'portal':return {kind:'portal',set:v[0],actors:[],action:v[1],beats:['gate','event','aftermath']};
 case 'constellation':return {kind:'stars',set:'night',actors:v,beats:['assemble','connect','constellation']};
 case 'switchbank':return {kind:'switches',set:'laboratory',actors:v,beats:['startup','cascade','consequence']};
 }
 const patterns=[
 [/snow|christmas|winter/,'snow','snowman'],[/bunny|carrot/,'garden','bunny'],[/tea|lunch|sandwich|snack|biscuit|cheese|pie|potato/,'kitchen','teacup'],
 [/moon|galactic|universe|planet|infinite|solar/,'spaceport','moon'],[/ocean|sea|underwater|fish/,'ocean','fish'],
 [/garden|spring|flower|frog/,'garden','flower'],[/crown|jewel|treasure/,'castle','crown'],
 [/narrator|agent|technician|cloning/,'laboratory','robot'],[/time|countdown|calendar|minute|yesterday|tuesday/,'clockwork','clock'],
 [/piano|disco|dance|radio|channel|frequency/,'arcade','radio'],[/heart|valentine|love/,'night','heart'],
 [/rain|storm|aurora|sky|sunset|sunrise/,'night','cloud'],[/binary|pixel|mirror|reverse|security|triangle/,'laboratory','crystal'],
 [/confetti|promotion|jackpot|lucky|festival|parade/,'arcade','cake']
 ];
 const m=patterns.find(([re])=>re.test(text));
 return {kind:c.type==='sequence'?'matrix':c.type==='dial'?'radio':'incident',set:m?.[1]||'laboratory',actors:[m?.[2]||'robot'],action:text,contacts:v,beats:['signal','event','aftermath']};
}
function stage(ctx){
 const R=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
 const D=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,Math.max(.1,r),0,TAU);ctx.fill()};
 const L=(x,y,X,Y,c,w=1)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke()};
 const O=(x,y,r,c,w=1)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.arc(x,y,Math.max(.1,r),0,TAU);ctx.stroke()};
 const P=(points,c)=>{ctx.fillStyle=c;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill()};
 const T=(v,x,y,size=8,c='#eef2cf')=>{ctx.fillStyle=c;ctx.font='bold '+size+'px monospace';ctx.fillText(String(v),x,y,Math.max(1,314-x))};
 const S=(x,y,r,c)=>{const p=[];for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,k=i%2?.42:1;p.push([x+Math.cos(a)*r*k,y+Math.sin(a)*r*k])}P(p,c)};
 const H=(x,y,k,c)=>{ctx.save();ctx.translate(x,y);ctx.scale(k,k);ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(0,11);ctx.bezierCurveTo(-26,-4,-13,-25,0,-12);ctx.bezierCurveTo(13,-25,26,-4,0,11);ctx.fill();ctx.restore()};
 return {R,D,L,O,P,T,S,H};
}
function drawSet(ctx,g,set,t,n){
 const {R,D,L,O,P,T,S}=g,k=String(set||'').toLowerCase();
 let grad=ctx.createLinearGradient(0,0,0,180);grad.addColorStop(0,'#101d31');grad.addColorStop(1,'#48645c');ctx.fillStyle=grad;ctx.fillRect(0,0,320,180);
 const starfield=()=>{for(let i=0;i<44;i++){const x=(i*73+n*11)%320,y=18+(i*37+n)%111;D(x,y,i%9===0?1.4:.65,'#bdcfba')}};
 const ground=(c='#283d37')=>R(0,135,320,45,c);
 if(/moon|space|night|outside time|memory vault/.test(k)){
  starfield();D(252,39,25,'#dfd9ac');D(261,30,21,'#22364b');P([[0,140],[54,100],[109,136],[171,111],[224,137],[278,103],[320,135],[320,180],[0,180]],'#233c41');
  if(/moon|space/.test(k)){ground('#555d62');for(let i=0;i<6;i++){O(i*67,145+i%2*13,12,'#869197',2)}R(35,98,48,35,'#99b4b3');P([[30,98],[59,76],[88,98]],'#607b83');R(53,113,13,20,'#1d3f4b');}
  if(/memory/.test(k)){for(let i=0;i<4;i++){R(20+i*75,55,65,78,'#9b8d6a');R(25+i*75,60,55,68,'#233d43');S(52+i*75,91,9,'#edc68b')}}
 }else if(/ocean/.test(k)){
  R(0,0,320,180,'#13384b');for(let i=0;i<6;i++){ctx.beginPath();for(let x=0;x<=320;x+=4){const y=28+i*25+Math.sin(x/25+t+i)*6;x?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.strokeStyle=['#448a9a','#28677f','#2b5569'][i%3];ctx.lineWidth=5;ctx.stroke()}
  for(let i=0;i<10;i++)O((i*43+t*6)%320,140-(i*21+t*8)%120,2+i%3,'#a9d5d8');ground('#2c514d');
 }else if(/forest|garden|dinosaur/.test(k)){
  D(260,40,24,'#e5ce8c');ground('#384d36');
  for(let i=0;i<10;i++){const x=i*37,y=62+(i*19)%36;R(x-3,y,8,77,'#514c38');P([[x-27,y+14],[x,y-38],[x+28,y+14]],i%2?'#527b50':'#355e4a')}
  if(/dinosaur/.test(k)){P([[20,142],[36,119],[57,121],[70,106],[89,106],[90,113],[73,121],[72,135],[61,138],[59,148],[52,148],[51,138],[34,137]],'#b3c489');}
  if(/garden/.test(k))for(let i=0;i<13;i++){const x=i*26,y=142+(i*13)%13;L(x,y,x,y-17,'#8cac7b',2);D(x,y-19,5,palette[i%5])}
 }else if(/castle|medieval/.test(k)){
  ground();for(let i=0;i<5;i++){const x=20+i*64,y=i%2?52:72;R(x,y,45,70,'#8d8c83');for(let j=0;j<3;j++)R(x+j*16,y-11,12,13,'#b7b0a0');R(x+18,y+20,9,21,'#323c3a');}R(118,96,84,40,'#a8a08c');P([[145,136],[145,114],[160,100],[175,114],[175,136]],'#24392f');
 }else if(/library/.test(k)){
  R(0,0,320,180,'#3f3028');for(let i=0;i<3;i++){R(8,25+i*43,304,40,'#241f1b');for(let j=0;j<24;j++)R(12+j*12,30+i*43,8+j%3,28-j%4*3,palette[(j+i)%5]);R(5,64+i*43,310,5,'#866a46')}ground('#55442f');
 }else if(/kitchen/.test(k)){
  R(0,0,320,180,'#66817d');for(let x=0;x<320;x+=24)for(let y=12;y<128;y+=24){R(x,y,23,23,(x/24+y/24)%2?'#a4b8aa':'#c1cbb2')}R(0,121,320,10,'#ded4ac');R(0,131,320,49,'#56473a');for(let i=0;i<4;i++){R(i*80+5,138,69,40,'#836a4f');R(i*80+32,145,14,3,'#c3b28d')}
 }else if(/arcade/.test(k)){
  R(0,0,320,180,'#251b38');for(let i=0;i<5;i++){const x=5+i*64;R(x,36,56,100,'#15252d');R(x+6,44,44,43,palette[i]);R(x+9,48,38,35,'#173449');for(let j=0;j<3;j++)D(x+18+j*10,97,3,palette[j]);R(x+8,107,40,12,'#536e7d')}ground('#33304b');
 }else if(/snow/.test(k)){
  ground('#c6d4d5');P([[0,137],[72,68],[123,126],[191,48],[255,133],[320,72],[320,180],[0,180]],'#9fbac3');for(let i=0;i<30;i++)D((i*79+t*9)%320,16+(i*37+t*15)%140,1.4,'#f6f3df');
 }else if(/clock/.test(k)){
  for(let i=0;i<4;i++){const x=40+i*80;O(x,87,32,'#9fbd9f',3);for(let j=0;j<12;j++){let a=j*TAU/12;L(x+Math.cos(a)*25,87+Math.sin(a)*25,x+Math.cos(a)*30,87+Math.sin(a)*30,'#eee3b9',2)}L(x,87,x+Math.sin(t+i)*22,87-Math.cos(t+i)*22,'#e4bf77',2)}ground();
 }else if(/present|future/.test(k)){
  ground('#283a3e');for(let i=0;i<14;i++){let y=52+(i*47)%77;R(i*24,y,22,137-y,'#27424c');for(let j=y+6;j<132;j+=9)R(i*24+5,j,4,4,i%2?'#78bac6':'#d4b775')}if(/future/.test(k))for(let i=0;i<3;i++)R((t*20+i*120)%350-20,40+i*21,34,4,'#add9c8');
 }else{
  R(0,0,320,180,'#253d40');for(let i=0;i<4;i++){const x=8+i*80;R(x,26,70,95,'#14252b');R(x+5,32,60,55,'#304a49');for(let j=0;j<5;j++)R(x+10,37+j*9,18+(j*7+i*3)%32,3,'#81b7a3');for(let j=0;j<3;j++)D(x+14+j*20,105,3,palette[(i+j)%5])}ground('#45594d');
 }
}
function actor(ctx,g,name,x,y,k,t,phase=0){
 const {R,D,L,O,P,T,S,H}=g,key=String(name||'').toLowerCase(),cream='#e7dac0',ink='#293b3b',gold='#eac175',pink='#e6a7bd';
 ctx.save();ctx.translate(x,y);ctx.scale(k,k);
 if(/duck/.test(key)){D(-6,4,15,gold);D(8,-10,10,'#f8d77f');P([[16,-12],[27,-8],[16,-4]],'#da8952');D(11,-13,2,ink);O(-7,3,7,'#bf965b',2)}
 else if(/bunny|rabbit|blue/.test(key)){for(const a of [-1,1]){ctx.save();ctx.translate(a*9,-16);ctx.rotate(a*.13);R(-5,-17,10,28,cream);R(-2,-14,4,19,pink);ctx.restore()}D(0,6,16,cream);D(-6,1,2,ink);D(6,1,2,ink);H(0,8,.22,pink)}
 else if(/robot|narrator/.test(key)){R(-17,-20,34,30,'#9aaca6');R(-12,-15,24,18,ink);D(-6,-7,2,'#aee0ae');D(6,-7,2,'#aee0ae');R(-10,12,20,15,'#779187');L(-17,14,-26,21+Math.sin(t*3)*6,'#9aaca6',4);L(17,14,26,21-Math.sin(t*3)*6,'#9aaca6',4);L(0,-20,0,-28,cream,2);D(0,-29,3,gold)}
 else if(/teacup|tea|cup/.test(key)){R(-18,-8,32,22,cream);O(15,1,8,cream,4);R(-19,-10,34,4,'#967353');for(let i=0;i<3;i++)L(-9+i*9,-14,-11+i*9+Math.sin(t+i)*4,-25,'#c3ddd0',2)}
 else if(/potato|biscuit/.test(key)){D(0,0,16,'#bf9867');for(let i=0;i<5;i++)D(-9+(i*7)%18,-8+(i*11)%16,2,'#80603e');D(-5,-3,2,ink);D(5,-3,2,ink);L(-4,7,4,7,ink)}
 else if(/cake/.test(key)){R(-21,-3,42,22,'#c88d83');R(-23,-8,46,7,cream);for(let i=-12;i<=12;i+=12){R(i,-18,3,10,'#a2c6b3');D(i+1,-21,3,gold)}}
 else if(/crown/.test(key)){P([[-23,13],[-23,-15],[-10,-4],[0,-19],[10,-4],[23,-15],[23,13]],gold);R(-22,9,44,6,'#cba05c');D(0,4,4,pink)}
 else if(/moon/.test(key)){D(0,0,22,'#d9dfc5');D(8,-7,20,'#33465b');D(-9,7,4,'#adbaaa')}
 else if(/sun/.test(key)){for(let i=0;i<12;i++){let a=i*TAU/12+t*.1;L(Math.cos(a)*16,Math.sin(a)*16,Math.cos(a)*25,Math.sin(a)*25,gold,3)}D(0,0,15,gold)}
 else if(/star/.test(key))S(0,0,24,gold);
 else if(/heart/.test(key))H(0,0,1.4,pink);
 else if(/letter|envelope/.test(key)){R(-23,-15,46,29,cream);L(-23,-15,0,3,'#9b8668',2);L(23,-15,0,3,'#9b8668',2);H(0,4,.38,pink)}
 else if(/clock|date/.test(key)){D(0,0,21,cream);O(0,0,20,'#849b8f',3);for(let i=0;i<12;i++){const a=i*TAU/12;L(Math.cos(a)*16,Math.sin(a)*16,Math.cos(a)*19,Math.sin(a)*19,ink)}L(0,0,Math.sin(t)*14,-Math.cos(t)*14,ink,2);L(0,0,8,3,ink,2)}
 else if(/cloud/.test(key)){D(-14,2,12,cream);D(0,-6,16,'#dbe8da');D(15,3,12,cream)}
 else if(/carrot/.test(key)){P([[-9,-9],[9,-9],[0,23]],'#e4a464');for(let i=-1;i<=1;i++)L(0,-10,i*9,-25,'#87b681',4)}
 else if(/fish/.test(key)){D(-4,0,15,'#89c4d3');P([[7,0],[23,-13],[23,13]],gold);D(-10,-4,2,ink)}
 else if(/flower/.test(key)){L(0,5,0,26,'#83b883',3);for(let i=0;i<6;i++){const a=i*TAU/6;D(Math.cos(a)*12,Math.sin(a)*12-4,7,pink)}D(0,-4,7,gold)}
 else if(/snowman/.test(key)){D(0,9,19,cream);D(0,-14,13,'#eef1e5');D(-5,-17,2,ink);D(5,-17,2,ink);P([[0,-14],[14,-10],[0,-9]],'#e3a16a');R(-12,-4,24,4,pink)}
 else if(/radio/.test(key)){R(-25,-13,50,28,'#99aca0');R(-21,-9,23,15,'#28413d');O(16,1,9,ink,3);L(7,-13,20,-30,cream,2)}
 else if(/crystal/.test(key)){P([[0,-28],[18,-7],[12,18],[0,25],[-17,-4]],'#89c8cf');P([[0,-28],[0,25],[-17,-4]],'#d4eddb')}
 else {R(-18,-16,36,32,'#a4b6a5');R(-13,-11,26,22,'#2d4548');S(0,0,9,gold)}
 ctx.restore();
}
const confetti=(g,t,n)=>{for(let i=0;i<26;i++){let x=(i*67+n*11+t*(i%3+1)*8)%320,y=16+(i*39+t*(18+i%7))%128;g.R(x,y,2+i%3,3,palette[i%5])}};
function gate(g,x,y,t,c='#b6ddc9'){for(let i=0;i<4;i++)g.O(x,y,17+i*9+Math.sin(t*2+i)*2,c,1+i%2)}
// Three-act timelines are continuous, with a held final frame for low-power and reduced-motion devices.
export function drawDirectedScene(ctx,w,h,ending,number,t=0){
 const d=storyDirection(ending),g=stage(ctx),n=number||ending.number||1;
 const {R,D,L,O,P,T,S,H}=g;
 const q=clamp(t/7),entrance=smooth(q*4),effect=smooth((q-.25)*3.5),settle=smooth((q-.7)*3.3);
 // Unique camera blocking per record, with subtle deterministic depth/parallax.
 const cameraX=((n-1)%25-12)*.26*(1-settle*.35),cameraY=(Math.floor((n-1)/25)-12)*.18;
 const zoom=1.06+((n*17)%11)*.005;
 ctx.save();ctx.scale(w/320,h/180);
 if(d.kind==='final'){
  drawSet(ctx,g,'night',t,n);
  for(let i=0;i<4;i++){ctx.beginPath();for(let x=0;x<=320;x+=4){let y=35+i*14+Math.sin(x/37+t*.45+i)*10;x?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.strokeStyle=['#7dc7ac','#aa9ace','#c8ac77','#78b2bb'][i];ctx.lineWidth=3;ctx.stroke()}
  const gap=mix(95,21,entrance);for(const a of [-1,1]){const x=160+a*gap;D(x,115,18,a<0?'#9d7750':'#d0ae7b');D(x+a*-9,98,15,a<0?'#875f3e':'#d9b77d');D(x+a*-9,98,10,'#d8b67a');D(x-a*4,95,2,'#47392d');L(x+a*12,119,x+a*26,108,'#b28b60',3)}
  H(160,70,1.2+Math.sin(t)*.07,'#eeb1c1');for(let i=0;i<12;i++)S((i*31+9)%320,30+(i*23)%60,2.5,'#e9d1a2');
 }else{
  ctx.save();ctx.translate(160+cameraX,80+cameraY);ctx.scale(zoom,zoom);ctx.translate(-160,-80);
  drawSet(ctx,g,d.set,t,n);
  if(d.kind==='stars'){
   const a=d.actors,pts=[[65,84],[160,58],[255,94]];for(let i=0;i<a.length;i++){const [x,y]=pts[i];if(i&&effect>i*.18)L(pts[i-1][0],pts[i-1][1],x,y,'#e7d6a3',2);actor(ctx,g,a[i],x,mix(-30,y,entrance),.83,t);O(x,y,26+Math.sin(t+i)*2,'#b1c6d0')}
   if(q>.55)for(let i=0;i<10;i++)S(23+i*29,26+(i*31)%100,1.5+settle*1.8,palette[i%5]);
  }else if(d.kind==='time'||d.kind==='command'){
   const a=String(d.action||'').toLowerCase(),name=d.actors[0];let x=mix(34,160,entrance),y=97,k=1.35;
   if(/shrink|tiny/.test(a))k=mix(1.5,.42,effect);
   if(/teleport|send it home/.test(a))x=mix(160,284,effect);
   if(/freeze/.test(a)&&effect>.1){R(120,52,80,77,'#86c5db65');O(160,90,40,'#9bdbe1',2)}
   if(/glow/.test(a)){for(let i=0;i<4;i++)O(x,y,26+i*7+Math.sin(t)*3,'#e8cc79',1.5)}
   if(/animate|celebrate/.test(a))y-=Math.abs(Math.sin(t*3))*15*effect;
   if(/reverse/.test(a))k=-k;
   if(d.kind==='time')gate(g,38,92,t,'#a3cbc2');
   if(/duplicate/.test(a)){for(let i=0;i<3;i++)actor(ctx,g,name,x+(i-1)*66*effect,y,k*.85,t+i)}else{ctx.save();if(k<0){ctx.translate(x,0);ctx.scale(-1,1);ctx.translate(-x,0)}actor(ctx,g,name,x,y,Math.abs(k),/freeze/.test(a)?0:t);ctx.restore()}
   if(/summon|teleport|send it home/.test(a))gate(g,x,y,t);
   if(/crown/.test(a))actor(ctx,g,'crown',x,y-45,.8,t);
   if(/sing|talk|translate/.test(a)){for(let i=0;i<5;i++){const yy=62-((t*15+i*11)%35);T(/sing/.test(a)?'♪':/translate/.test(a)?['A','Ω','?','!','Z'][i]:'...',x+28+i*9,yy,11,palette[i])}}
   if(/celebrate/.test(a))confetti(g,t,n);
  }else if(d.kind==='portal'){
   const event=String(d.action||'').toLowerCase();gate(g,39,91,t);
   const xs=[90,160,230];for(let i=0;i<3;i++){const x=mix(39,xs[i],entrance),y=110-(event.includes('dance')?Math.abs(Math.sin(t*3+i))*19:0);actor(ctx,g,['robot','bunny','duck'][i],x,y,.78,t+i)}
   if(/birthday/.test(event)){actor(ctx,g,'cake',160,68,1.1,t);confetti(g,t,n)}
   else if(/tea|picnic/.test(event)){R(99,115,122,8,'#bca077');actor(ctx,g,'teacup',158,98,.78,t);actor(ctx,g,'biscuit',192,101,.55,t)}
   else if(/talent|dance|parade/.test(event)){for(let i=0;i<4;i++)T('♪',80+i*47,42+Math.sin(t+i)*9,16,palette[i]);confetti(g,t,n)}
   else if(/award/.test(event)){actor(ctx,g,'crown',160,57,1.2,t);confetti(g,t,n)}
   else if(/meeting/.test(event)){R(90,55,140,34,'#dad5b0');T('EMERGENCY MEETING',98,73,9,'#50483a')}
   else if(/museum/.test(event)){for(let i=0;i<3;i++){R(90+i*65,62,29,39,'#b7ad8f');S(104+i*65,80,9,'#e7c77e')}}
   else if(/movie/.test(event)){R(97,37,125,54,'#0e1c24');R(102,42,115,44,'#a4c2ba');actor(ctx,g,'star',159,64,.67,t)}
  }else if(d.kind==='switches'){
   const v=d.actors,enabled=i=>String(v[i]).toLowerCase()==='on';
   if(enabled(3))for(let i=0;i<28;i++){let x=(i*59+t*22)%320,y=(i*31+t*55)%135;L(x,y,x-4,y+9,'#9dc9cf')}
   actor(ctx,g,enabled(4)?'bunny':'robot',160,enabled(0)?76+Math.sin(t)*22:108,1.3,enabled(2)?0:t);
   if(enabled(1))actor(ctx,g,'narrator',240,102,.82,t);
   if(enabled(2))actor(ctx,g,'clock',73,92,.9,0);
   for(let i=0;i<5;i++){R(25+i*59,132,46,8,'#172b27');R(27+i*59,134,42,4,enabled(i)?'#a6df94':'#667068')}
  }else if(d.kind==='memory'){
   const visual=String(d.actors[0]||'').toLowerCase();
   if(visual==='store'){R(41,67,190,64,'#ada38c');R(36,61,200,11,'#dabb63');T('GENERAL STORE',91,86,11,'#2e3834');for(let i=0;i<3;i++)R(57+i*55,94,43,31,'#45625e');R(244,115,42,19,'#507253');R(240,110,49,7,'#87a178');for(let i=0;i<2;i++){D(208+i*12,121,4,'#d8ba90');R(204+i*12,125,8,13,i?'#d3a5b7':'#8ba9a3')}H(213,110,.45,'#e9a4b8')}
   else if(visual==='lions'){for(let i=0;i<2;i++){const x=140+i*42;D(x,115,16,i?'#c8ad79':'#a17c50');D(x+(i?-8:8),99,13,i?'#d8b87e':'#85603c');D(x+(i?-8:8),99,9,'#d9b57a');D(x+(i?-12:12),96,2,'#393528')}H(160,69,.75,'#e9a4b8')}
   else if(visual==='chat'){const lines=Array.isArray(ending.visualLines)?ending.visualLines:[];for(let i=0;i<Math.min(4,lines.length);i++){const x=i%2?163:36,y=29+i*26;R(x,y,121,21,i%2?'#4e7a69':'#5c7189');T(String(lines[i]).slice(0,24),x+5,y+13,9,'#e1e5d6')}}
   else if(visual==='date'){actor(ctx,g,'heart',160,88,1.7,t);T('MEMORY RESTORED',111,124,9)}
   else if(visual==='credits'){for(let i=0;i<4;i++)R(87,43+i*19,146,3,'#bdc6a2');H(160,126,.7,'#e9a4b8')}
   else {actor(ctx,g,visual,160,94,1.65,t);H(120,56,.55,'#efb6c3');H(200,52,.55,'#efb6c3')}
  }else{
   const a=String(d.action||'');
   if(d.kind==='matrix'){
    for(let j=0;j<3;j++){let c=colors[d.contacts[j]]||palette[j];ctx.beginPath();for(let x=0;x<=320;x+=4){const y=55+j*28+Math.sin(x/22+t+j)*11;x?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.strokeStyle=c;ctx.lineWidth=5;ctx.stroke()}
   }
   if(d.kind==='radio'){for(let i=0;i<23;i++){const h=8+Math.abs(Math.sin(t*2+i*.57+n))*35;R(16+i*13,137-h,7,h,palette[i%5])}}
   if(/clone|three|two|duplicate/.test(a)){for(let i=0;i<3;i++)actor(ctx,g,d.actors[0],94+i*66,92,1.05,t+i)}else actor(ctx,g,d.actors[0],mix(60,160,entrance),/upside|reverse/.test(a)?78:92,1.5,t);
   if(/confetti|festival|parade|jackpot|promotion/.test(a))confetti(g,t,n);
   if(/countdown|minute|clock/.test(a))T(String(Math.max(0,7-Math.floor(t))).padStart(2,'0'),249,58,23,'#f1d28b');
  }
  ctx.restore();
 }
 // Letterboxed CRT film frame; text and record data remain available elsewhere in the accessible interface.
 R(0,0,320,16,'#0b161e');R(0,143,320,37,'#0b161e');
 T(d.kind==='final'?'OHANA / EVERLASTING':'OHANA / '+String(d.kind).toUpperCase(),7,11,8);
 T('REC '+String(n).padStart(3,'0'),267,11,8,'#e7cc94');
 T(d.kind==='final'?'FINAL TRANSMISSION':String(ending.title||'Incident record').slice(0,52),7,155,9);
 T(String(d.kind==='final'?'SIGNAL RESTORED':(d.action||d.set||'')).toUpperCase().slice(0,56),7,169,8,'#c8d3b6');
 for(let i=18;i<143;i+=4)R(0,i,320,1,'#07110e20');
 ctx.restore();return d;
}
