// Original, vector-only scenic sets. The private archive still supplies the
// memory title; no names, dates, letters, photos, or answers live here.
const palettes = {
  amber: ['#1e191c','#603f37','#e6b96d','#fbdf9f','#92514b'],
  moss: ['#101f22','#38544b','#a8ce88','#e6e9b4','#648a70'],
  ocean: ['#0a1e30','#294e68','#8bdae1','#d5eef1','#3f82a2'],
  plum: ['#20192d','#4a3c64','#d5afd9','#ffe5dd','#9972a0'],
  paper: ['#242019','#665a42','#e7cf93','#f8e7bb','#9c774e'],
  mint: ['#11242a','#2d6060','#a6dfc8','#e5f6d9','#5e9d88'],
  rose: ['#2a1929','#654554','#eca8bc','#ffddd5','#a56588'],
  blue: ['#101c34','#344b76','#b0c8f6','#e0e7fc','#6e81ba'],
};

// Layout, grade, centerpiece, and two small set pieces. Every chamber has
// its own composition or object combination, not a reskinned text plaque.
const sets = {
  fossil:      ['shelves','paper','imprint','brush','planet'],
  forge:       ['arch','amber','stamp','ticket','spark'],
  delivery:    ['shelves','moss','basket','envelope','route'],
  fabricator:  ['studio','mint','planet','brush','note'],
  anomaly:     ['portal','plum','clock','phone','spark'],
  solar:       ['portal','amber','sun','swatch','planet'],
  lunar:       ['porthole','blue','moon','phone','chair'],
  telescope:   ['observatory','blue','stars','planet','note'],
  heart:       ['signal','rose','pulse','chair','note'],
  habitat:     ['garden','moss','bunny','basket','sprig'],
  summoner:    ['studio','rose','basket','note','bunny'],
  miniature:   ['shelves','mint','planet','swatch','brush'],
  clone:       ['signal','plum','chairs','chair','spark'],
  freeze:      ['porthole','ocean','clock','spark','note'],
  translate:   ['signal','moss','speech','phone','stamp'],
  crown:       ['arch','rose','crown','bunny','ticket'],
  teleport:    ['portal','mint','envelope','route','stars'],
  animate:     ['studio','amber','bunny','brush','note'],
  mirror:      ['portal','plum','speech','stamp','spark'],
  confetti:    ['arch','amber','ticket','basket','stars'],
  moon:        ['porthole','blue','planet','chair','stars'],
  ocean:       ['porthole','ocean','envelope','route','phone'],
  castle:      ['arch','paper','chairs','lantern','note'],
  forest:      ['garden','moss','lantern','chair','sprig'],
  arcade:      ['signal','plum','stamp','speech','ticket'],
  library:     ['shelves','paper','note','lantern','envelope'],
  kitchen:     ['arch','amber','teacup','basket','ticket'],
  spaceport:   ['observatory','mint','route','planet','ticket'],
  garden:      ['garden','rose','sprig','bunny','basket'],
  vault:       ['shelves','moss','envelope','basket','planet'],
  switchboard: ['signal','mint','switches','pulse','swatch'],
};

export const archiveSetIds = Object.freeze(Object.keys(sets));
const path = d => '<path d="'+d+'"/>';
const circle = (x,y,r) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
const rect = (x,y,w,h,r=0) => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'"/>';
const repeats = (count, make) => Array.from({length:count}, (_,i)=>make(i)).join('');
// These are objects in the scene, not instructions or game controls.
const props = {
  chair: path('M-18-36h32l8 42h-40zM-20 6h44l7 12h-54zM-15 19l-7 25M23 19l7 25M-31-14h9m41 0h9'),
  chairs: path('M-45-19h20l6 27h-28zM-49 8h31v9h-31zm4 10-3 15m25-15 3 15M25-27h20l4 35H19zM18 8h31v9H18zm4 10-4 15m27-15 3 15'),
  phone: path('M-32 0c-9-15 7-35 30-38 24-4 38 5 39 17l-3 11-20-1-3-11c-12-1-22 4-29 12l4 10-17 10zM-18 17q12 23 36 13')+rect(-26,10,52,34,7),
  planet: circle(0,-1,33)+path('M-25-18q20 14 48 4m-55 13q27-12 62 3m-54 12q28 10 45 3M-53 19q13 13 53-4t51-31'),
  moon: path('M11-37A38 38 0 1 0 29 28 35 35 0 0 1 11-37Z')+path('M28-22v18m-8-9h16m9 23v10m-5-5h10'),
  sun: circle(0,0,25)+repeats(12,i=>'<g transform="rotate('+i*30+')">'+path('M0-33v-10')+'</g>'),
  stars: path('M-42 21-20-18 11 2 36-26 49 16')+[[ -42,21],[-20,-18],[11,2],[36,-26],[49,16]].map(([x,y])=>circle(x,y,4)).join(''),
  spark: path('M0-36 6-8 38 0 6 7 0 37-7 7-38 0-7-8Z M29-35v13m-7-6h14m-65 42v12m-6-6h12'),
  bunny: path('M-20-12c-17-9-22-35-13-37 10-3 18 22 19 29h18c2-13 10-31 18-28 8 2 5 25-5 38 20 17 16 41-12 43-34 4-48-27-25-45ZM-13 7h2m23 0h2m-15 9 5 4 5-4M-28 13l-11 3m69-3 11 3'),
  basket: path('M-37-8h74l-10 39h-54zM-24-8C-28-53 29-54 24-8M-32 3h64m-60 11h56m-40-20 4 34m20-34-4 34'),
  note: path('M-30-38h44l16 18v58h-60zM14-38v18h16M-17-6h34m-34 12h34m-34 12h20'),
  envelope: path('M-42-21h84v53h-84zM-42-21 0 9 42-21M-42 32l26-26m58 26L16 6')+circle(0,9,8),
  ticket: path('M-44-23h88v13a10 10 0 0 0 0 20v13h-88V10a10 10 0 0 0 0-20zM18-20v7m0 9v8m0 9v7M-28-7H4m-32 13h22'),
  stamp: rect(-37,-27,74,54,4)+rect(-29,-19,58,38,1)+path('M-19-5H18m-37 11H8m24-20 12-12m-80 48-10 8'),
  route: path('M-47 18q26-28 47 0t47-16M36 4l11-2-1 12')+circle(-47,18,5)+circle(4,23,5)+circle(25,12,4),
  clock: circle(0,0,36)+path('M0-26V0l17 10M-26 0h6m46 0h-6M0 20v6'),
  pulse: path('M-49 3h25l8-14L-5 18 8-25l10 27h31')+rect(-50,-34,100,68,8),
  speech: path('M-45-28h62V3H-6l-21 17V3h-18zm30 43H8l21 14V15h14v-28H24M-31-17H5m-36 10h28'),
  crown: path('M-39 24l-5-44 23 18L0-29 20-2l24-18-6 44zM-35 13h70')+circle(0,5,5),
  sprig: path('M-7 38q21-42 9-75M7 4q35-27 37-6Q36 21 7 4ZM2 13q-33-34-38-17Q-43 10 2 13ZM8-11q24-28 32-17Q38-13 8-11Z'),
  teacup: path('M-39-14h64V5q0 27-31 27t-31-27zm64 4h13a12 12 0 0 1 0 24H23M-48 36h89M-20-26q12-7 0-15m21 14q12-7 0-14'),
  lantern: path('M-23-25h46l5 48h-56zM-16-25q0-27 32-27v27M-24 24h48')+path('M0 12Q-11 4 0-13q11 17 0 25Z'),
  swatch: path('M-37-7l52-34 18 26-50 37zM-29 8l54-26 13 30-56 24zM-34 23l55-13 9 29-59 12z')+circle(-25,21,4),
  brush: path('M-39 38q22-13 31-29L27-42l11 9L1 18q-20 23-40 20ZM-10 15l10 8'),
  imprint: circle(0,0,39)+path('M-26 14Q-38-2-19-19T16-21Q38-9 21 11 9 31-9 17-23 3-4-7 12-14 16 0'),
  switches: rect(-48,-27,96,54,6)+repeats(5,i=>'<g transform="translate('+(-32+i*16)+' 0)">'+path('M0 17v-34')+circle(0,i%2?8:-8,4)+'</g>'),
};
const skyline = {
  arch: path('M78 274V139Q78 41 188 24H452Q562 41 562 139V274M118 262V143Q118 80 199 65h242q81 15 81 78v119'),
  porthole: '<ellipse cx="320" cy="145" rx="220" ry="112"/><ellipse cx="320" cy="145" rx="188" ry="94"/>'+path('M66 149h71m369 0h68M111 201l45-17m324 0 49 17'),
  observatory: path('M61 253Q84 41 320 27 556 41 579 253M142 252Q158 83 320 64 483 83 498 252M320 29v47M126 102l25 35m363-35-25 35'),
  shelves: path('M42 64h556M42 132h119m317 0h120M42 205h143m270 0h143M74 58v206M566 58v206M191 54v187m258-187v187'),
  studio: path('M42 42h556v201H42zM42 42l124 62m432-62-124 62M166 104h308v104H166zM42 243l124-35m432 35-124-35'),
  signal: path('M56 101l62-67h404l62 67v127l-49 31H105L56 228ZM102 113l42-42h352l42 42v101l-33 18H135l-33-18z'),
  portal: '<ellipse cx="320" cy="143" rx="177" ry="123"/><ellipse cx="320" cy="143" rx="143" ry="100"/>'+path('M57 250l95-73m431 73-95-73M94 252h452'),
  garden: path('M51 258V134Q143 27 320 24q177 3 269 110v124M156 245V97m328 0v148M320 26v42M60 186h97m323 0h100')+
    repeats(10,i=>'<g transform="translate('+((i<5?66:490)+(i%5)*19)+' 238) scale(.52)">'+props.sprig+'</g>'),
};
// Quiet architectural silhouettes keep the instrument legible without making
// the scenes feel like the same backdrop with a new badge.
const scenery = {
  fossil:'M18 142 71 98l43 44 32-27 43 63H18Z M617 169l-51-82-41 39-30-23-49 72h171Z',
  forge:'M37 185V95q36-61 78 0v90zM525 186V91q42-63 78 0v95z',
  delivery:'M23 169h48v-32h44v43h29v43H23zm501 5h33v-32h55v81h-88z',
  fabricator:'M55 88 108 57l53 31v88l-53 34-53-34zm425 0 54-31 53 31v88l-53 34-54-34z',
  anomaly:'M5 190 98 66l10 64 28-21-56 119zM635 190 542 66l-10 64-28-21 56 119z',
  solar:'M20 175 84 74l42 64 31-19 31 55H20Zm431 0 35-65 32 19 41-55 63 101Z',
  lunar:'M98 194 165 147l54 33 56-56 74 62 62-51 139 73Z',
  telescope:'M38 210 96 71l43 49-18 90Zm450 0 20-110 43-37 51 147Z',
  heart:'M104 76c37-39 80 2 68 34l-63 67-59-65c-17-33 22-73 54-36zM536 76c37-39 80 2 68 34l-63 67-59-65c-17-33 22-73 54-36z',
  habitat:'M0 216 42 95l23 62 39-76 50 135zm487 0 27-89 26 31 51-79 49 137z',
  summoner:'M24 192V61h38v131zm49 0V97h25v95zm458 0V91h32v101zm45 0V61h38v131z',
  miniature:'M42 144h89v-28h74v28h-60v39H42zm394 0h70v-31h56v34h36v36H436z',
  clone:'M63 57h67v147H63Zm54 18h67v129h-67Zm340 0h67v129h-67Zm52-18h67v147h-67Z',
  freeze:'M91 39 112 165l-37-12-9 57-29-112 27 9zm461 0-21 126 37-12 9 57 29-112-27 9Z',
  translate:'M42 94h165v19H63v35H42zm388 0h168v53h-21v-34H430Z',
  crown:'M53 42h102l14 133-65 28-64-27zm432 0h102l14 134-65 27-64-28Z',
  teleport:'M19 188l133-100 20 27L54 214Zm567 26L468 115l20-27 133 100Z',
  animate:'M29 184 58 84l55 22-16 97Zm498-78 55-22 29 100-68 19Z',
  mirror:'M28 165 108 51l49 44-62 119Zm580 0L528 51l-49 44 62 119Z',
  confetti:'M34 78l31-17 11 22-30 18zm69 14 26 20-8 11-28-16zm419-22 28 17-11 23-22-14zm55 56 22-20 13 19-20 17z',
  moon:'M91 205 150 153l54 27 45-17 80 36 71-44 49 40 50-12 50 30Z',
  ocean:'M90 154q34-36 72 0t72 0 72 0 72 0 72 0 72 0l29 62H90Z',
  castle:'M27 190V78h23v20h27V78h23v112zm514 0V78h24v20h25V78h22v112Z',
  forest:'M16 213 69 58l49 128 37-65 35 92zm421 0 45-91 37 56 46-120 58 155Z',
  arcade:'M23 78h117v67H23zm46 75h101v42H69zm449-75h98v75h-98zm-38 82h96v42h-96z',
  library:'M49 74h23v81H49zm30 0h20v81H79zm23 7 18-5 22 79h-23zm392 4 21-7 22 77h-21zm48-13h19v82h-19zm25 2h21v80h-21z',
  kitchen:'M43 56h36v96H43zm44-16h40v112H87zm433 16h35v96h-35zm43 21h36v75h-36z',
  spaceport:'M47 212 92 107l39 29-37 76zm453 0 21-79 50-33 20 112Z',
  garden:'M70 214 59 81l29 52 27-81 28 82 19-43-12 123zm408 0-12-123 20 43 28-82 27 81 29-52-11 133Z',
  vault:'M57 63h90v47H57zm0 62h90v49H57zm435-62h90v47h-90zm0 62h90v49h-90z',
  switchboard:'M38 119h66v-34h66v13h-53v34H38zm429-34h70v34h64v13h-77V98h-57z',
};
const furniture = {
  arch: [183,163,462,163,320,132,'M121 186h118l13 55H103zM403 186h118l18 55H385z'],
  porthole: [143,181,498,181,320,125,'M76 201h143l15 52H66zM421 201h143l10 52H406z'],
  observatory: [144,157,483,182,309,124,'M100 182h97v67h-97zM432 203h104l17 38H416z'],
  shelves: [144,153,500,142,320,137,'M80 176h139v58H80zM432 168h143v66H432z'],
  studio: [197,167,454,154,316,136,'M111 185h143l21 52H94zM395 175h131l20 62H376z'],
  signal: [162,179,481,165,320,124,'M79 197h151l23 48H63zM406 190h135l20 55H390z'],
  portal: [151,186,491,186,320,122,'M114 209h88l17 42H97zM446 209h88l17 42H429z'],
  garden: [191,174,445,186,324,127,'M135 197h109l-10 49h-86zM391 207h109l-9 39h-89z'],
};
const archPoint=(x,y,s,art)=>'<g transform="translate('+x+' '+y+') scale('+s+')">'+art+'</g>';

export function archiveSet(skin, compact=false) {
  if (!Object.hasOwn(sets, skin)) return '';
  const [layout,look,hero,first,second]=sets[skin];
  const [dark,wall,ink,light,tint]=palettes[look];
  const n=archiveSetIds.indexOf(skin), id='roomset-'+skin+(compact?'-door':'-inside');
  const motif=props[hero], left=props[first], right=props[second];
  const [leftX,leftY,rightX,rightY,heroX,heroY,plinths]=furniture[layout];
  const inside=compact?{walls:'',floor:'',ceiling:''}:buildInterior(layout,n,id,palettes[look]);
  const stars=repeats(25,i=>'<circle cx="'+(42+(i*83+n*17)%557)+'" cy="'+(23+(i*47)%184)+'" r="'+(i%7===0?2:1)+'"/>');
  return '<svg class="er-built-art er-archive-set" data-archive-set="'+skin+'" aria-hidden="true" focusable="false" viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice">' +
    '<defs><radialGradient id="'+id+'-sky" cx="50%" cy="38%" r="75%"><stop stop-color="'+wall+'"/><stop offset="1" stop-color="'+dark+'"/></radialGradient><linearGradient id="'+id+'-plinth" x2="0" y2="1"><stop stop-color="'+wall+'"/><stop offset="1" stop-color="'+dark+'"/></linearGradient></defs>'+
    '<rect width="640" height="360" fill="url(#'+id+'-sky)"/><g fill="'+light+'" opacity=".48">'+stars+'</g>'+
    '<g class="er-depth-far" fill="'+tint+'" opacity=".3">'+path(scenery[skin])+'</g>'+
    inside.walls+
    '<g class="er-depth-mid" fill="none" stroke="'+ink+'" stroke-width="2" opacity=".56">'+skyline[layout]+'</g>'+
    '<g fill="'+tint+'" opacity=".18">'+path('M320 127 78 278H562Z')+path('M320 127 153 278H487Z')+'</g>'+
    '<path d="M0 284 255 230h130l255 54v76H0Z" fill="'+dark+'" opacity=".83"/><g fill="none" stroke="'+tint+'" opacity=".6">'+
    repeats(9,i=>path('M'+(92+i*57)+' 360 '+(261+i*15)+' 234'))+path('M20 304h600M0 332h640')+'</g>'+
    inside.floor+inside.ceiling+
    '<g fill="url(#'+id+'-plinth)" stroke="'+ink+'" stroke-width="1.5">'+
    path(plinths)+
    '<ellipse cx="320" cy="226" rx="93" ry="19"/><ellipse cx="320" cy="216" rx="82" ry="14"/></g>'+
    '<g class="er-depth-near" fill="'+(compact?'none':wall)+'" stroke="'+light+'" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">'+
    archPoint(leftX,leftY,.71,left)+archPoint(rightX,rightY,.71,right)+'</g>'+
    '<g fill="none" stroke="'+ink+'" opacity=".65" transform="translate('+heroX+' '+heroY+')"><ellipse rx="82" ry="72"/><ellipse rx="69" ry="62" stroke-dasharray="2 7"/></g>'+
    '<g class="er-depth-hero" fill="'+(compact?'none':wall)+'" stroke="'+light+'" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">'+archPoint(heroX,heroY,1.38,motif)+'</g>'+
    '<g fill="'+ink+'">'+repeats(6,i=>'<rect x="'+(296+i*9)+'" y="244" width="4" height="3" rx="1"/>')+'</g>'+
    '<path d="M7 20V7h17m592 0h17v13M7 340v13h17m592 0h17v-13" fill="none" stroke="'+ink+'" stroke-width="2" opacity=".78"/>'+
    '</svg>';
}

export function targets(skin){
  const [x,y,u,v,h,k]=furniture[sets[skin]?.[0] || 'signal'];
  return [[x,y],[u,v],[320,268],[h,k]];
}

// The lift gets the small line drawing. Only the occupied room builds its walls and furniture.
function buildInterior(layout,n,id,[dark,wall,ink,light,tint]){
  const mirror=part=>part+'<g transform="translate(640 0) scale(-1 1)">'+part+'</g>';
  const fill=(color,art,opacity=1)=>'<g fill="'+color+'" opacity="'+opacity+'">'+art+'</g>';
  const wire=(color,width,art)=>'<g stroke="'+color+'" fill="none" stroke-width="'+width+'">'+art+'</g>';
  const paint=name=>'url(#'+id+'-'+name+')';
  const shade=(name,a,b,x=0,y=1)=>'<linearGradient id="'+id+'-'+name+'" x2="'+x+'" y2="'+y+'"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>';
  const defs='<defs>'+shade('side',dark,wall,1,0)+shade('glaze',tint,dark)+shade('ray',ink+'66',ink+'00')+
    '<radialGradient id="'+id+'-lamp"><stop stop-color="'+light+'" stop-opacity=".74"/><stop offset="1" stop-color="'+ink+'" stop-opacity="0"/></radialGradient></defs>';
  const walls=fill(dark,path('M0 0H640L540 51H100Z'))+
    mirror(fill(paint('side'),path('M0 0 101 50V231L0 294Z'))+
      fill(dark,path('M0 238 101 201V237L0 295Z'))+
      wire(tint,2,path('M0 270 100 220V49L0 0M22 12V259M67 35V236'))+
      fill(ink,path('M12 259 87 224V228L12 264Z'),.55));
  let dressing='';
  switch(layout){
    case 'shelves':
      // A collection of labelled cases, parcels, drawers or books.
      dressing=fill(dark,rect(20,47,156,175,3))+
        repeats(3,row=>'<g transform="translate(25 '+(95+row*55)+')">'+
          fill(paint('glaze'),rect(-4,1,154,9))+
          repeats(8,j=>{
            const h=15+(j*19+row*17+n*31)%27;
            return fill([tint,ink,wall,'#b27655','#4d8c8c'][(j*3+row+n)%5],rect(j*18,-h,15,h,1),.78)+
              fill(light,rect(j*18+1,-h+6,13,3),.6);
          })+'</g>');
      break;
    case 'garden':
      dressing=wire(tint,5,path('M12 229V60L170 4M69 39V200M137 15V196M0 93H186'))+
        repeats(12,i=>'<g transform="translate('+(12+i*13)+' '+(174+i%3*12)+') rotate('+(-29+i*8%62)+') scale('+(1+(n+i)%4*.45)+')">'+
          fill(['#23554c','#478573','#275946',tint][i%4],path('M0 0Q-19-44 0-57Q17-36 0 0Z'))+wire(ink,1,path('M0 0V-39'))+'</g>')+
        fill(paint('glaze'),path('M9 168H146L125 231H26Z'))+fill(tint,rect(6,162,143,10));
      break;
    case 'arch':
      dressing=fill(paint('side'),rect(31,20,47,221))+
        repeats(7,i=>fill(dark,rect(31,37+i*29,47,3)))+
        fill(tint,rect(22,26,66,11,2)+rect(21,226,71,19,2))+
        fill('#2e1921',path('M90 24h71v77l-35 24-36-24Z'))+
        wire(ink,2,path('M96 26v73l30 18 29-18V26M126 57l12 18-12 18-12-18Z'))+
        fill(paint('lamp'),circle(57,121,46))+fill(light,rect(52,106,9,32,2));
      break;
    case 'observatory':case 'porthole':
      dressing=fill(paint('glaze'),rect(21,39,58,193,16))+
        wire(dark,8,path('M49 43V207Q49 222 70 222H96'))+
        repeats(8,j=>fill(j<2+n%6?ink:dark,rect(37,65+j*14,24,7,2)))+
        repeats(7,j=>'<g transform="rotate('+(-68+j*20)+' 320 143)">'+fill(tint,circle(124,143,5))+fill(light,circle(123,142,2))+'</g>');
      break;
    case 'portal':
      dressing=wire(dark,16,path('M58 20V86L100 127V221M93 9V73L131 110'))+
        wire(ink,2,path('M58 20V86L100 127V221M93 9V73L131 110'))+
        fill(tint,rect(35,39,82,27,5))+
        repeats(5,i=>fill(i%2?dark:light,rect(44+i*14,44,7,14,1)))+
        fill(paint('lamp'),circle(135,154,70));
      break;
    case 'signal':case 'studio':
      dressing=wire(dark,5,path('M28 0Q44 157 139 45M63 0Q89 138 173 41M115 0Q108 102 189 33'))+
        fill(paint('glaze'),rect(26,75,104,79,6))+fill('#071820',rect(33,81,90,58,4))+
        repeats(12,i=>{
           const h=9+(i*i*11+n*17)%35;
           return fill(i%3?ink:light,rect(40+i*6.5,132-h,4,h),.84);
        })+fill(ink,circle(41,146,2)+circle(52,146,2));
      break;
  }
  const ceiling=mirror(fill(tint,path('M108 14h84l17 12h-79Z'))+fill(light,path('M119 17h69l8 5h-68Z'))+
    fill(paint('ray'),path('M128 23h70l55 215H14Z'))+fill(paint('lamp'),'<ellipse cx="158" cy="20" rx="75" ry="22"/>'));
  const floor=mirror(fill(paint('glaze'),path('M0 277 107 232h81L78 360H0Z'),.8)+
    wire(tint,2,path('M0 323 159 233M0 356 182 233'))+
    repeats(6,i=>fill(ink,path('M'+(8+i*21)+' '+(330-i*14)+'l12-8h9l-11 8Z'),.54)))+
    fill('#000','<ellipse cx="320" cy="273" rx="131" ry="19"/>',.36)+
    fill(paint('glaze'),path('M227 225H413V254C410 282 230 282 227 254Z'))+
    wire(tint,3,path('M230 250C240 274 400 274 410 250'))+
    fill(paint('ray'),path('M250 114h140l-16 112H264Z'),.5);
  return {walls:defs+walls+mirror(dressing),ceiling,floor};
}
