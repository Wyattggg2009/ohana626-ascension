// Five side routes. Never create additional IDs, change the final gate or replace a saved story.
export const transmissions = {
  glass: ['The emergency snack','Break the little window and ring the brass bell.',
    'Bunny, the emergency delivery has arrived. I asked for one packet of Funyuns. The entire skyline now smells of onion. Wyatt says he ordered the small one.'],
  violet: ['The invisible planet','Follow the ultraviolet ink from the tape to the moon.',
    'There was a whole planet in the margin of your drawing, Bunny. I only found it when I turned the lights off. Wyatt has already put a little house on it.'],
  song: ['The answering piano','Play the punched melody on the keys beneath the lock.',
    'I disconnected that piano yesterday. So why is it playing the other half of your tune? Oh. Wyatt has the other keyboard. Carry on, you two.'],
  map: ['A window for two','Match the pattern on the back of the ticket to the window grid.',
    'That little heart is visible all the way from the station. Two people in separate windows, taking turns with the light switch. I think I shall leave the curtains open.'],
  line: ['The last call before sunrise','Turn the ticket’s pulses into a telephone extension.',
    'Bunny, your long distance call has been connected. The machine has run out of wire, so the last little stretch is made of moonlight. You can stay on as long as you like.']
};
export function sideRoutes(registry,save){
  const pool=registry.filter(e=>!e.personal&&!e.signal&&['code','dial','sequence'].includes(e.condition.type));
  // Use an invariant ordering. Reopening an old recording must never consume another record.
  const routes={};
  for(const [key,[title,hint,text]] of Object.entries(transmissions)){
    const entry=pool.pop();
    if(!entry)break;
    const stamp='radio-'+key;
    const apply=()=>Object.assign(entry,{title,hint,text,signal:key,legacyCategory:'Night radio'});
    if(save.value.history[stamp]===entry.number&&Object.hasOwn(save.value.found,entry.id))apply();
    routes[key]={entry,stamp,apply};
  }
  return routes;
}
export function drawRadio(ctx,w,h,key,t){
  ctx.save();
  ctx.scale(w/200,h/112);
  const rect=(x,y,a,b,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.floor(x),Math.floor(y),a,b)};
  const circle=(x,y,r,c)=>{for(let i=-r;i<=r;i++){const d=Math.round(Math.sqrt(r*r-i*i));rect(x-d,y+i,d*2+1,1,c)}};
  const ink='#11152a', light='#fff2c9', blue='#7fdbed', pink='#ff889f', yellow='#ffd16b';
  const rise=Math.min(1,t/3), beat=Math.sin(t*3);
  const text=(s,x,y,c=light)=>{ctx.fillStyle=c;ctx.font='bold 7px "Liberation Mono",monospace';ctx.fillText(s,x,y)};
  const line=(a,b,x,y,c)=>{const n=Math.max(1,Math.abs(x-a),Math.abs(y-b));for(let i=0;i<=n;i++)rect(a+(x-a)*i/n,b+(y-b)*i/n,1,1,c)};
  const gradient=ctx.createLinearGradient(0,0,0,112);
  gradient.addColorStop(0,ink);gradient.addColorStop(1,({map:'#982e5e',line:'#f09880',song:'#38619e',glass:'#008e85',violet:'#773db0'})[key]);
  rect(0,0,200,112,gradient);
  for(let i=0;i<60;i++)rect(i*41%200,i*i%80,1,1,Math.cos(i+t*2)>0?light:'#797ca9');
  if(key!=='violet')circle(151,34-12*rise,12,light);
  for(let i=0;i<21;i++){
    const y=79+i*i%14;
    rect(i*10,y,10,36,'#141e39');
    for(let j=1;j<5;j++)rect(i*10+2,y+j*5,4,2,(i+j)%3? '#405674':yellow);
  }
  if(key==='glass'){
    const y=86*rise-25;
    for(let i=0;i<45;i++){
      const yy=(t*(17+i%6*5)+i*41)%136-15, x=(i*57+6*Math.sin(t+i))%200;
      circle(x,yy,4,yellow);circle(x,yy,2,ink);
    }
    rect(66,y-23,68,46,'#07656e');rect(65,y-21,70,4,blue);rect(65,y+18,70,4,blue);
    circle(100,y,16,yellow);circle(100,y,10,'#1d3d53');text('O N I O N',81,y+2);text('S',119,y+2);
  }else if(key==='violet'){
    const y=107-64*rise;
    circle(95,y,32,'#9275ef');circle(89,y-4,26,'#baa3ff');
    for(let i=0;i<155;i++){
      const a=i/24,x=95+59*Math.cos(a),dy=11*Math.sin(a);
      if(dy<0&&Math.abs(x-95)<29)continue;
      rect(x,y+dy-(x-95)*.27,2,2,blue);
    }
    if(t>2){rect(88,y-40,14,10,light);for(let j=0;j<9;j++)rect(95-j,y-49+j,2*j+1,1,pink);rect(93,y-36,4,6,ink)}
    circle(95+58*Math.cos(t),y+14*Math.sin(t)-15*Math.cos(t),4,yellow);
  }else if(key==='song'){
    for(let i=0;i<16;i++){
      const active=i===(Math.floor(t*3)%8)+(t>2?8:0);
      rect(12+i*11,72+(active?3:0),10,32,active?pink:light);
      if(![2,6].includes(i%7))rect(19+i*11,72,6,18,ink);
      const y=70-((t*25+i*13)%70);
      if(i%2===0){circle(i*11+16,y,3,blue);rect(i*11+18,y-9,2,9,blue);rect(i*11+19,y-9,4,2,blue)}
    }
    for(let j=0;j<5;j++)rect(0,28+j*6,200,1,'#ddefff55');
  }else if(key==='map'){
    const heart=['0110110','1111111','1111111','0111110','0011100','0001000'];
    rect(49,12,102,100,'#222840');rect(44,10,112,5,ink);
    heart.forEach((row,i)=>[...row].forEach((v,j)=>rect(55+j*13,20+i*14,10,11,(+v&&t>(i*7+j)*.092)?(beat>.55?light:pink):'#374766')));
  }else{
    for(const x of [12,157]){
      rect(x,25,31,87,ink);rect(x-2,23,35,4,blue);
      rect(x+5,32,21,26,yellow);rect(x+14,32,2,26,ink);rect(x+5,44,21,2,ink);
      for(let i=0;i<4;i++)rect(x+6,66+i*10,18,5,'#36436b');
    }
    for(let i=0;i<114*rise;i++)line(i+43,42,i+43,42+Math.sin(i*.28-t*4)*Math.cos(i*.12+t)*11,blue);
    if(t>3)text('LINE OPEN',81,68);
  }
  for(let i=0;i<112;i+=2)rect(0,i,200,.45,'#11182740');
  ctx.restore();
}
