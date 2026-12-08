import { drawDirectedScene } from './directed-scenes.js?v=cinema-1';
// Deterministic lightweight art for the 625 optional records and the authorized final record.
const worlds=['City','Ocean','Observatory','Forest','Desert','Laboratory','Clockwork','Cavern','Snowfield','Volcano','Railway','Castle','Garden','Satellite','Arcade','Library','Storm','Factory','Mirror room','Mountain','Deep space','Lighthouse','Dreamscape','Signal tower','Impossible corridor'];
const events=['Eclipse','Comet','Portal','Robot','Bunny','Tea','Heart','Lightning','Hourglass','UFO','Balloon','Crown','Flower','Satellite dish','Crystal','Eye','Key','Rocket','Dice','Fish','Butterfly','Gear','Envelope','Constellation','Anomaly'];
export function monitorRecipe(ending, number) {
  const final=ending?.final===true;
  if(final)return {number:626,world:'Final transmission',event:'Everlasting',signature:'final-626',final:true};
  const n=Number(number ?? ending?.number);
  if(!Number.isInteger(n)||n<1||n>625)throw Error('Invalid optional record number');
  const i=n-1, world=Math.floor(i/25), event=i%25;
  return {number:n,world:worlds[world],event:events[event],worldIndex:world,eventIndex:event,signature:world+'-'+event,final:false};
}
const TAU=Math.PI*2;
export function paintEndingMonitor(ctx,w,h,ending,number,t=0) {
  const recipe=monitorRecipe(ending,number);
  drawDirectedScene(ctx,w,h,ending,recipe.number,t);
  return recipe;
}
// Retained as a reference/fallback renderer for the original abstract monitor art.
export function paintAbstractMonitor(ctx,w,h,ending,number,t=0) {
  const p=monitorRecipe(ending,number);
  const n=p.number, wi=p.worldIndex??0, ei=p.eventIndex??0;
  const hue=(wi*47+ei*13+17)%360;
  const color=(offset=0,l=65,s=60)=>'hsl('+((hue+offset+360)%360)+' '+s+'% '+l+'%)';
  const ink=color(35,84,45), dark=color(-22,13,35), accent=color(150,72,68);
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
  const dot=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,Math.max(.1,r),0,TAU);ctx.fill()};
  const line=(x,y,X,Y,c,k=1)=>{ctx.strokeStyle=c;ctx.lineWidth=k;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke()};
  const ring=(x,y,r,c,k=1)=>{ctx.strokeStyle=c;ctx.lineWidth=k;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.stroke()};
  const poly=(pts,c)=>{ctx.fillStyle=c;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill()};
  const label=(v,x,y,size=8,c=ink)=>{ctx.fillStyle=c;ctx.font='bold '+size+'px monospace';ctx.fillText(String(v),x,y,Math.max(1,314-x))};
  const wave=(x,y,a,b,c,k=1)=>{ctx.strokeStyle=c;ctx.lineWidth=k;ctx.beginPath();for(let i=0;i<=a;i+=3){const Y=y+Math.sin(i/16+t*.8)*b;i?ctx.lineTo(x+i,Y):ctx.moveTo(x+i,Y)}ctx.stroke()};
  const heart=(x,y,s,c)=>{ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(0,19);ctx.bezierCurveTo(-47,-9,-20,-36,0,-15);ctx.bezierCurveTo(20,-36,47,-9,0,19);ctx.fill();ctx.restore()};
  const star=(x,y,r,c)=>{const pts=[];for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,R=i%2?r*.42:r;pts.push([x+Math.cos(a)*R,y+Math.sin(a)*R])}poly(pts,c)};
  const seed=(n*2654435761)>>>0;let state=seed;const rnd=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
  ctx.save();ctx.scale(w/320,h/180);
  const bg=ctx.createLinearGradient(0,0,0,180);bg.addColorStop(0,dark);bg.addColorStop(1,color(30,30,40));ctx.fillStyle=bg;ctx.fillRect(0,0,320,180);
  for(let i=0;i<34;i++)dot(rnd()*320,20+rnd()*126,i%7===0?1.5:.65,color(i*7,64,42));
  if(p.final){
    for(let i=0;i<5;i++)wave(0,32+i*14,320,8+i*2,color(i*44,65,50),4);
    dot(244,48,23,'#f8dc9e');dot(252,42,20,'#443b60');
    poly([[0,135],[64,105],[113,136],[178,101],[250,133],[320,108],[320,180],[0,180]],'#202f28');
    heart(160,91,1.65,'#ef9fb4');heart(160,91,1.25,'#ffd4bd');
    for(let i=0;i<12;i++)star(30+i*24,45+(i*27)%94,2.5+Math.sin(t+i),'#f8dca5');
    rect(0,0,320,16,'#111923');rect(0,161,320,19,'#111923');
    label('OHANA / FINAL TRANSMISSION',7,11);label('RECORD 626  •  EVERLASTING',7,173,9,'#f7d9a5');ctx.restore();return p;
  }
  // Twenty-five materially different backgrounds, with twenty-five moving foreground subjects.
  switch(wi){
    case 0: for(let i=0;i<18;i++){const y=70+rnd()*66;rect(i*19,y,16,156-y,dark);for(let j=y+7;j<150;j+=10)rect(i*19+4,j,3,4,ink)}break;
    case 1: for(let i=0;i<7;i++)wave(0,55+i*15,320,7,color(i*11,47+i*4,60),5);break;
    case 2: for(let i=0;i<3;i++){ring(160,87,30+i*24,color(30,51),2);line(160,87,160+Math.cos(t*.2+i)*73,87+Math.sin(t*.2+i)*73,ink)}break;
    case 3: for(let i=0;i<11;i++){const x=i*32,y=65+rnd()*20;rect(x,y,6,91,dark);poly([[x-22,y+20],[x+3,y-34],[x+27,y+20]],color(50,28+i%3*6,45))}break;
    case 4: for(let i=0;i<5;i++)poly([[0,126+i*7],[55,92+i*8],[145,137+i*5],[231,97+i*9],[320,125+i*7],[320,180],[0,180]],color(i*8,30+i*6,50));break;
    case 5: for(let i=0;i<6;i++){rect(i*53+8,33,42,100,dark);rect(i*53+12,39,34,60,color(i*37,36));for(let j=0;j<3;j++)dot(i*53+17+j*10,114,3,ink)}break;
    case 6: for(let i=0;i<7;i++){const x=i*53,y=50+(i%2)*75,r=22;ring(x,y,r,ink,5);for(let j=0;j<8;j++){const a=j*TAU/8+t*.2;line(x+Math.cos(a)*r,y+Math.sin(a)*r,x+Math.cos(a)*(r+7),y+Math.sin(a)*(r+7),accent,5)}}break;
    case 7: for(let i=0;i<12;i++){let x=i*30;poly([[x-12,16],[x+16,16],[x+1,43+rnd()*70]],dark);poly([[x-10,160],[x+17,160],[x+2,111+rnd()*33]],color(30,21))}break;
    case 8: poly([[0,139],[62,72],[111,126],[192,40],[255,123],[320,65],[320,180],[0,180]],'#b5cdd0');for(let i=0;i<28;i++)dot((i*59+t*7)%320,20+(i*31+t*12)%137,1.4,'#f3f6dd');break;
    case 9: poly([[0,150],[90,120],[134,47],[180,45],[227,129],[320,148],[320,180],[0,180]],dark);poly([[144,49],[173,49],[162,81],[184,110],[157,149],[132,139],[151,103]],'#ef8c58');break;
    case 10: for(let i=0;i<9;i++){const y=79+i*i;line(160-(i*18),y,160+i*18,y,ink,2)}line(155,77,22,170,accent,4);line(165,77,298,170,accent,4);break;
    case 11: for(let i=0;i<5;i++){const x=23+i*66,y=i%2?42:65;rect(x,y,36,95,dark);for(let j=0;j<3;j++)rect(x+j*13,y-9,9,12,dark);rect(x+14,y+23,9,19,ink)}break;
    case 12: for(let i=0;i<14;i++){const x=i*25,y=120+rnd()*26;line(x,y,x,y-28,ink,2);for(let j=0;j<5;j++)dot(x+Math.cos(j*TAU/5)*7,y-28+Math.sin(j*TAU/5)*7,4,color(i*23,73));}break;
    case 13: for(let i=0;i<6;i++){const x=32+i*53;rect(x-17,48,34,69,dark);for(let j=0;j<5;j++)line(x-14,52+j*13,x+14,52+j*13,ink);line(x,40,x,125,accent,2)}break;
    case 14: for(let i=0;i<5;i++){const x=8+i*64;rect(x,40,54,106,dark);rect(x+5,49,44,48,color(i*46,47));rect(x+8,104,38,6,ink);dot(x+27,125,6,accent)}break;
    case 15: for(let i=0;i<3;i++){rect(0,47+i*39,320,4,ink);for(let j=0;j<25;j++)rect(j*13,20+i*39,8+rnd()*4,18+rnd()*8,color(j*17,37+j%4*7))}break;
    case 16: for(let i=0;i<6;i++)dot(i*67,36+i%2*12,29,color(0,25));for(let i=0;i<35;i++){let x=(i*67+t*35)%320,y=28+(i*43+t*90)%125;line(x,y,x-5,y+12,ink)}break;
    case 17: for(let i=0;i<5;i++){const x=i*67;rect(x,46,29,103,dark);line(x+14,46,x+14,30,ink,4);rect(x+5,92,20,13,accent)}break;
    case 18: for(let i=0;i<7;i++) {const x=i*49;poly([[x,25],[x+40,41],[x+40,147],[x,160]],color(i*27,37));line(x+6,46,x+34,107,ink,2)}break;
    case 19: for(let i=0;i<5;i++)poly([[i*73-70,150],[i*73,31+i%3*17],[i*73+83,150]],color(i*13,27+i*4));break;
    case 20: for(let i=0;i<5;i++){const x=24+i*68,y=46+i%2*54;dot(x,y,12+i%3*6,color(i*51,62));ring(x,y,20+i%3*6,ink)}break;
    case 21: rect(0,142,320,38,dark);poly([[45,145],[54,48],[78,48],[88,145]],ink);rect(50,42,32,13,accent);poly([[79,42],[319,24+Math.sin(t)*14],[319,64+Math.sin(t)*14],[79,55]],color(40,45));break;
    case 22: for(let i=0;i<8;i++){const x=i*47;dot(x,116+i%2*13,32,color(i*28,55));dot(x,118+i%2*13,17,color(i*28,35));}break;
    case 23: for(let i=0;i<4;i++){const x=40+i*80;poly([[x-22,156],[x,29+i%2*25],[x+22,156]],dark);for(let j=0;j<4;j++)line(x-j*5,65+j*22,x+j*5,65+j*22,ink,2);ring(x,34+i%2*25,8+Math.sin(t+i)*3,accent)}break;
    case 24: for(let i=0;i<7;i++){const a=i*15;ctx.strokeStyle=color(i*20,48);ctx.lineWidth=3;ctx.strokeRect(a,18+a*.67,320-a*2,144-a*1.33)}break;
  }
  const x=160+Math.sin(t*.85+n)*12,y=88+Math.sin(t*1.5+ei)*5;
  // Foreground is an independent animated silhouette, not just a color swap or record label.
  ctx.save();ctx.translate(x,y);
  switch(ei){
    case 0: dot(0,0,31,accent);dot(9,-7,29,dark);ring(0,0,34,ink,2);break;
    case 1: for(let i=0;i<8;i++)line(-i*9,-i*3,10-i*9,5-i*3,color(i*9,70),5);dot(10,5,14,ink);break;
    case 2: for(let i=0;i<5;i++){ctx.save();ctx.rotate(t*.3+i*.2);ctx.scale(1,.6);ring(0,0,14+i*8,color(i*35,74),3);ctx.restore()}break;
    case 3: rect(-26,-24,52,49,ink);rect(-20,-18,40,32,dark);dot(-10,-5,5,accent);dot(10,-5,5,accent);line(-13,8,13,8,ink,3);line(0,-24,0,-37,ink,3);dot(0,-38,4,accent);break;
    case 4: for(const a of [-1,1]){ctx.save();ctx.translate(a*12,-26);ctx.rotate(a*.18);rect(-6,-19,12,38,ink);rect(-2,-15,4,24,accent);ctx.restore()}dot(0,5,24,ink);dot(-8,0,3,dark);dot(8,0,3,dark);heart(0,9,.27,accent);break;
    case 5: rect(-26,-7,47,30,ink);ring(27,6,12,ink,5);rect(-29,-11,53,5,accent);for(let i=0;i<3;i++)line(-12+i*12,-17,-16+i*12+Math.sin(t+i)*8,-35,ink,2);break;
    case 6: heart(0,0,1.4,accent);heart(0,0,.65,ink);break;
    case 7: poly([[-6,-39],[26,-39],[7,-7],[24,-7],[-21,39],[-6,4],[-25,4]],ink);break;
    case 8: rect(-24,-32,48,5,ink);rect(-24,27,48,5,ink);poly([[-18,-26],[18,-26],[3,0],[18,26],[-18,26],[-3,0]],accent);dot(0,18,6,ink);break;
    case 9: dot(0,-8,20,ink);poly([[-44,1],[-18,-12],[18,-12],[44,1],[19,14],[-19,14]],accent);for(let i=-24;i<=24;i+=12)dot(i,3,3,ink);break;
    case 10: dot(0,-16,23,accent);poly([[-6,6],[6,6],[0,13]],ink);wave(0,12,12,4,ink,2);line(12,12,0,36,ink);break;
    case 11: poly([[-30,17],[-30,-20],[-12,-3],[0,-26],[12,-3],[30,-20],[30,17]],ink);rect(-30,19,60,6,accent);dot(0,5,5,accent);break;
    case 12: line(0,5,0,34,ink,4);for(let i=0;i<7;i++){const a=i*TAU/7+t*.15;dot(Math.cos(a)*17,Math.sin(a)*17-8,10,accent)}dot(0,-8,10,ink);break;
    case 13: ctx.save();ctx.rotate(-.5+Math.sin(t)*.12);poly([[-31,-23],[31,-23],[16,8],[0,13],[-16,8]],ink);line(0,10,0,31,accent,5);line(-20,31,20,31,accent,5);ctx.restore();break;
    case 14: poly([[0,-40],[22,-10],[15,24],[0,38],[-18,22],[-23,-10]],accent);poly([[0,-40],[0,38],[-23,-10]],ink);line(0,-40,15,24,dark,2);break;
    case 15: poly([[-42,0],[-22,-16],[0,-23],[22,-16],[42,0],[22,16],[0,23],[-22,16]],ink);dot(0,0,15,accent);dot(Math.sin(t)*6,0,7,dark);break;
    case 16: ring(-15,-10,15,ink,8);rect(-2,-14,44,8,ink);rect(24,-7,8,15,accent);rect(34,-7,8,10,accent);break;
    case 17: poly([[0,-41],[14,-17],[14,20],[-14,20],[-14,-17]],ink);dot(0,-8,7,dark);poly([[-14,10],[-28,27],[-14,27]],accent);poly([[14,10],[28,27],[14,27]],accent);poly([[-8,23],[0,41+Math.sin(t*10)*5],[8,23]],accent);break;
    case 18: ctx.rotate(t*.2);rect(-26,-26,52,52,ink);for(let i=0;i<5;i++)dot(i===4?0:i%2?13:-13,i===4?0:i<2?-13:13,4,dark);break;
    case 19: dot(-7,0,23,accent);poly([[10,0],[36,-21],[36,21]],ink);dot(-16,-4,4,dark);break;
    case 20: for(const a of [-1,1]){ctx.save();ctx.scale(a,1);poly([[0,0],[12,-31],[35,-20],[30,7],[20,20],[0,0]],accent);dot(18,-11,6,ink);ctx.restore()}line(0,-12,0,24,ink,4);break;
    case 21: ctx.rotate(t*.4);for(let i=0;i<12;i++){ctx.save();ctx.rotate(i*TAU/12);rect(-5,-37,10,14,ink);ctx.restore()}ring(0,0,24,ink,12);dot(0,0,9,accent);break;
    case 22: rect(-34,-21,68,42,ink);line(-34,-21,0,4,dark,2);line(34,-21,0,4,dark,2);heart(0,4,.35,accent);break;
    case 23: {let pts=[[-31,17],[-22,-18],[0,-5],[20,-28],[33,13]];for(let i=1;i<pts.length;i++)line(...pts[i-1],...pts[i],accent,2);pts.forEach(([X,Y])=>star(X,Y,6,ink));break}
    case 24: for(let i=0;i<8;i++){const a=i*TAU/8+t*.6;poly([[0,0],[Math.cos(a)*37,Math.sin(a)*37],[Math.cos(a+.3)*15,Math.sin(a+.3)*15]],i%2?accent:ink)}dot(0,0,8,dark);break;
  }
  ctx.restore();
  // The title is unlocked data only; no secret answers or finale payload in public art.
  rect(0,0,320,16,'#0c161df0');rect(0,143,320,37,'#0c161df0');
  label('OHANA / '+p.world.toUpperCase(),7,11);label('REC '+String(n).padStart(3,'0'),267,11,8,accent);
  label(String(ending?.title||'Incident record').slice(0,52),7,155,9,ink);
  label(p.event.toUpperCase()+' / '+p.world.toUpperCase(),7,169,8,accent);
  for(let i=18;i<143;i+=3)rect(0,i,320,1,'#07110e22');
  ctx.restore();return p;
}
