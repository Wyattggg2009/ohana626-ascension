// Hand-built, lightweight vector sets for the 30 physical experiment rooms.
// No external resources, emoji fonts, or remotely loaded artwork.
const rect=(x,y,w,h,f,s='#26302c',r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${s}" stroke-width="1.5"/>`;
const ellipse=(x,y,rx,ry,f,s='#26302c')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" stroke="${s}" stroke-width="1.5"/>`;
const circle=(x,y,r,f,s)=>ellipse(x,y,r,r,f,s);
const path=(d,f='none',s='#b4b9a0',w=2)=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const line=(x,y,x2,y2,s='#a6a995',w=2)=>path(`M${x} ${y}L${x2} ${y2}`,'none',s,w);
const dots=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const metal='#778477',dark='#26372f',light='#c5c3a0',gold='#d4a85c',blue='#75d4dc';
const bench=(x=42,y=120,w=236)=>rect(x,y,w,12,metal)+rect(x+8,y+12,8,36,dark)+rect(x+w-16,y+12,8,36,dark);
const box=(x,y,w,h)=>rect(x,y,w,h,'#aa8050','#573d29',2)+path(`M${x} ${y+9}h${w}M${x+w/2} ${y}v${h}`,'none','#e1bf80',1);
const screen=(x,y,w,h)=>rect(x,y,w,h,'#444e49',light,4)+rect(x+5,y+5,w-10,h-10,'#102e2c','#647b70',2)+path(`M${x+9} ${y+h/2}l8 -5 7 8 10 -12 8 9`,'none',blue,1.5);
const stars=()=>dots(25,i=>circle(13+(i*73)%293,8+(i*37)%100,i%5===0?1.6:.7,'#e8e4c8','none'));
const tree=(x,y,h,c='#385a45')=>rect(x-3,y-h/3,6,h/3,'#766044','none')+path(`M${x} ${y-h}l-${h*.33} ${h*.55}h${h*.22}l-${h*.22} ${h*.2}h${h*.66}l-${h*.22} -${h*.2}h${h*.22}Z`,c,'#24392c',1);
const arch=(x,y,w,h,c=metal)=>path(`M${x} ${y+h}V${y+w/2}a${w/2} ${w/2} 0 0 1 ${w} 0V${y+h}Z`,c,light,2);
const gear=(x,y,r)=>circle(x,y,r,metal,light)+circle(x,y,r*.62,dark,light)+circle(x,y,r*.18,gold,'none')+dots(8,i=>{let a=i*Math.PI/4;return line(x+Math.cos(a)*r*.8,y+Math.sin(a)*r*.8,x+Math.cos(a)*r*1.15,y+Math.sin(a)*r*1.15,light,4)});
const plant=(x,y)=>rect(x-8,y,16,13,'#a56f4d')+path(`M${x} ${y}q-14 -18 -16 -22q14 -2 16 12q5 -23 15 -24q6 15 -15 28`,'#72a86b','#426e4a',1);
const tube=(x,y,w,h,f)=>rect(x,y,w,h,'#24443f','#8ba99e',8)+rect(x+5,y+8,w-10,h-16,f,'#9abbb0',6)+rect(x-3,y,w+6,8,metal)+rect(x-3,y+h-8,w+6,8,metal);
const ring=(x,y,r,c)=>circle(x,y,r,'#1d3335',c)+circle(x,y,r-7,'#294e4d',c)+dots(8,i=>{let a=i*Math.PI/4;return circle(x+Math.cos(a)*r,y+Math.sin(a)*r,2.5,c,'none')});
const rocket=(x,y)=>path(`M${x} ${y}q-19 20 -17 62l-15 14 19 -3 13 10 13 -10 19 3 -15 -14q2 -42 -17 -62Z`,'#bec9c1','#536a68',2)+circle(x,y+33,9,'#3e889b',light)+path(`M${x-7} ${y+78}l7 16 7 -16`,'#e0a85c','#f1d39a',1);
const wave=(y,c)=>path(`M0 ${y}q20 -8 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0`,'none',c,2);
const rooms={
 fossil:['#554b3c','#857451','Excavation bench',()=>bench()+rect(77,59,166,61,'#a58b62','#594630',4)+path('M95 95q20 -23 37 -13l21 14 17 -24 20 9 20 -19 15 16 -13 23 -30 2 -20 8 -25 -6 -26 5Z','#d7c59b','#65513b',2)+dots(7,i=>line(104+i*19,87,110+i*19,102,'#806b4a'))+screen(12,49,54,43)],
 forge:['#50342d','#925035','Blacksmith workshop',()=>rect(14,22,80,97,'#3d2b27','#95705b')+arch(27,36,54,70,'#652e21')+path('M32 101q-5 -22 14 -40l5 17 12 -32 8 55Z','#e8a553','#efcf76')+bench(107,122,180)+path('M120 86h151l-24 21h-55v14h26v11h-65v-11h20v-14h-28Z','#929690','#d1c8b3',2)+path('M226 34l20 13 -9 13 -20 -13Z','#bfc2b3',dark)+line(224,53,193,96,'#956941',7)],
 delivery:['#554c3c','#7b7657','Parcel dispatch dock',()=>bench()+rect(24,20,95,100,dark,metal)+dots(3,i=>rect(31,28+i*30,81,5,metal)+box(42+i*4,32+i*30,37,23))+box(145,74,75,46)+box(222,89,43,31)+screen(229,28,64,44)],
 fabricator:['#2e4c49','#58827c','Precision fabrication bay',()=>bench()+rect(76,22,168,100,metal,light,6)+rect(91,34,138,75,'#1c3c3b','#83c8be',3)+line(105,48,215,48,light,4)+rect(150,42,19,23,metal)+path('M159 65v17','none',blue,2)+path('M134 99l25 -17 27 17 -27 12Z','#5db2ad','#b9e1cf')+screen(252,63,47,39)],
 anomaly:['#39314c','#756095','Temporal anomaly chamber',()=>bench()+ring(160,75,58,'#bda0f4')+path('M160 29q-44 20 -13 40t-8 34q46 -6 44 -38t-23 -36Z','#9a79cc','#e1caff',2)+screen(19,77,51,37)+screen(250,77,51,37)],
 solar:['#573b28','#b67836','Solar furnace',()=>bench()+ring(160,73,53,'#f5c770')+circle(160,73,34,'#efb64f','#ffdf91')+dots(12,i=>{let a=i*Math.PI/6;return line(160+Math.cos(a)*39,73+Math.sin(a)*39,160+Math.cos(a)*49,73+Math.sin(a)*49,'#f6c86c',3)})+screen(20,80,54,40)],
 lunar:['#283644','#526878','Lunar observatory',()=>rect(31,11,258,99,'#111e32','#8196a6',8)+stars()+circle(231,56,32,'#cbd1ca','#edf0d9')+circle(241,48,9,'#a9b3b2','none')+circle(222,67,5,'#a9b3b2','none')+bench()+path('M99 102l78 -64 18 23 -78 64Z',metal,light,2)+line(137,90,125,150,metal,6)+line(137,90,163,150,metal,6)],
 telescope:['#253747','#586a82','Star chart telescope',()=>rect(20,14,280,105,'#142137','#91a3b1',8)+stars()+path('M54 70l54 -23 32 19 60 -41 45 36','none','#8bbbd7',1)+dots(5,i=>circle([54,108,140,200,245][i],[70,47,66,25,61][i],3,'#f2dd9a','none'))+path('M97 104l99 -39 12 28 -102 31Z',metal,light,2)+line(151,107,126,157,light,5)+line(151,107,180,157,light,5)],
 heart:['#4d3440','#8d5868','Heart resonance chamber',()=>bench()+ring(160,73,53,'#eda4b9')+path('M160 104C146 91 119 72 125 53Q136 36 160 54Q183 36 195 53C201 72 174 91 160 104Z','#d87995','#f6c4ce',2)+screen(18,78,54,38)+path('M24 96h9l5 -11 6 18 6 -7h15','none','#f4a2be',2)],
 habitat:['#36513d','#6e9367','Bunny habitat',()=>rect(23,21,274,111,'#355e4b','#91ae85',5)+dots(5,i=>tree(45+i*56,124,61+(i%2)*14,'#527e55'))+ellipse(160,126,75,13,'#7d9c61')+ellipse(163,102,30,22,'#d9cbb2')+ellipse(142,81,19,17,'#d9cbb2')+ellipse(133,57,6,20,'#d9cbb2')+ellipse(147,55,6,21,'#d9cbb2')+circle(136,79,2,dark,'none')+circle(190,101,8,'#eee1ce')+plant(266,115)],
 summoner:['#3c3955','#79749c','Matter summoning lab',()=>bench()+ellipse(160,116,65,14,metal,light)+ellipse(160,111,49,9,'#59678a','#b6c8ed')+path('M119 111L144 37h32l25 74Z','#6f87b255','#9ab6ff',1)+path('M160 45l24 15v27l-24 15 -24 -15V60Z','#8393c1','#d2ddff',2)+screen(23,82,58,39)],
 miniature:['#3d5544','#788d60','Miniaturization laboratory',()=>bench()+arch(92,25,136,94,metal)+rect(104,43,112,74,'#233e31','#add2a5')+box(126,77,49,37)+box(192,103,13,11)+path('M177 85h20l-8 -8m8 8 -8 8','none','#d6e5aa',2)+screen(244,55,54,43)],
 clone:['#344655','#687c8a','Replication laboratory',()=>bench()+tube(73,25,70,98,'#56818b')+tube(177,25,70,98,'#56818b')+dots(2,i=>circle(108+i*104,60,12,light)+path(`M${108+i*104} 72v29m-15 -15h30`,'none',light,7))+line(143,45,177,45,blue,3)],
 freeze:['#2c4c59','#78a1af','Cryogenic storage',()=>bench()+rect(79,16,162,111,metal,light,7)+rect(94,30,132,83,'#b1dbe0','#e1f7f7',5)+dots(6,i=>{let a=i*Math.PI/3;return line(160,70,160+Math.cos(a)*30,70+Math.sin(a)*30,'#f2ffff',4)})+rect(231,57,8,35,gold)+screen(251,81,45,32)],
 translate:['#324d48','#6e8d7c','Universal translation station',()=>bench()+screen(56,25,208,92)+dots(4,i=>rect(76,43+i*13,65+i*9,3,'#82d6bb','none'))+dots(3,i=>rect(166,50+i*16,64,3,'#e5c88a','none'))+rect(120,124,80,12,metal)+dots(10,i=>rect(125+i*7,127,5,5,dark,'none'))],
 crown:['#574133','#a7824e','Royal coronation hall',()=>path('M0 18h72v103H0M248 18h72v103h-72','#75434b','#9a695d')+arch(92,12,136,114,'#8f7451')+rect(121,96,78,27,'#734d45',gold)+rect(113,123,94,17,'#a48151',gold)+path('M123 87l-6 -38 22 16 21 -30 21 30 22 -16 -6 38Z','#e0b64e','#f9e1a2',2)+dots(3,i=>circle(139+i*21,76,4,'#b7505d',gold))],
 teleport:['#254d53','#679397','Teleportation chamber',()=>ring(160,72,58,blue)+ring(160,72,44,'#c4f9ef')+path('M160 32l-18 39 18 -5 -7 44 30 -53 -20 8Z','#91e5dd','#e4fff2')+ellipse(160,129,86,17,metal,light)+ellipse(160,124,60,9,'#479a99',blue)+screen(13,90,53,35)],
 animate:['#4c493a','#837d58','Animation workshop',()=>bench()+rect(56,17,208,99,'#665340','#c5a97f')+line(160,19,160,37,light)+circle(160,48,12,'#d2b78c')+path('M160 61v30m-28 -20 28 8 28 -8m-28 20 -18 23m18 -23 18 23','none','#d2b78c',9)+gear(74,97,15)+gear(245,92,20)],
 mirror:['#394b52','#798c97','Reversal mirror chamber',()=>bench()+arch(100,12,120,108,'#a5b1b0')+arch(110,23,100,87,'#365b69')+path('M123 86l63 -58m-45 70 58 -53','none','#b6d8d7',4)+path('M47 69h36l-10 -10m10 10 -10 10M273 69h-36l10 -10m-10 10 10 10','none',blue,3)],
 confetti:['#513b52','#986d8d','Celebration cannon room',()=>bench()+ellipse(143,126,49,10,metal)+circle(137,108,20,metal,light)+path('M126 101l67 -60 24 26 -67 56Z','#a85e88','#e7aec4',2)+ellipse(205,54,16,18,'#252d35','#e7aec4')+dots(22,i=>rect(35+(i*47)%250,12+(i*31)%83,3,8,['#f5bd67','#e794bd','#8bd2c2'][i%3],'none'))],
 moon:['#30404c','#607783','Moon-base airlock',()=>rect(5,8,310,128,'#283948',metal)+ring(160,75,63,'#b1c9c9')+circle(160,75,48,'#172733','#96b6bc')+stars()+path('M110 107q35 -29 100 0Z','#9a9b91','#c0c3b7')+gear(160,75,18)+screen(18,70,57,39)+rect(254,39,16,76,metal)],
 ocean:['#1c454e','#3c7884','Ocean station diving bell',()=>rect(5,8,310,125,'#143b51','#719aa1')+wave(42,'#377d95')+wave(74,'#448da0')+wave(105,'#326f85')+arch(103,23,114,103,'#ae9566')+circle(160,66,33,'#306778','#d3be86')+dots(7,i=>circle(160+Math.cos(i*Math.PI*2/7)*38,66+Math.sin(i*Math.PI*2/7)*38,3,gold,'none'))+path('M149 66l-13 -8v16l13 -8q16 -11 29 0 -13 11 -29 0Z','#80c3c2','#b7e2d6')+bench(75,129,170)],
 castle:['#4d514e','#818376','Castle drawbridge',()=>rect(40,39,240,99,'#848477','#bcb5a2')+dots(8,i=>rect(40+i*31,23,20,22,'#9a9888','#c2bca9'))+dots(5,i=>line(42,49+i*17,278,49+i*17,'#545951',1))+arch(110,48,100,90,'#31352e')+path('M117 138h86l44 35H73Z','#876844','#c1a079',2)+dots(5,i=>line(88+i*29,170,122+i*18,139,'#5a4632'))+line(110,80,73,170,gold,2)+line(210,80,247,170,gold,2)],
 forest:['#263e32','#63845c','Forest gateway',()=>dots(8,i=>tree(18+i*40,140,85+(i*19)%50,['#365744','#4b7150','#66865c'][i%3]))+path('M135 125h50l48 55H87Z','#8c8261','#aa9c73')+arch(114,41,92,91,'#745b3f')+arch(127,53,66,79,'#233e2a')+plant(66,140)+plant(255,140)],
 arcade:['#35344d','#74628e','Arcade cabinet',()=>rect(99,14,122,146,'#6f4f91','#bd9ad0',5)+rect(108,21,104,18,'#232642','#d6add5')+dots(7,i=>rect(117+i*13,27,8,6,['#eac471','#a6dce0'][i%2],'none'))+screen(112,47,96,60)+rect(105,111,110,18,'#b8a0b8')+line(128,120,128,108,dark,4)+circle(128,107,6,'#e2859c')+circle(183,119,6,'#edb75b')+circle(198,119,6,blue)+rect(117,137,86,20,'#38344b')],
 library:['#4c3e32','#806849','Hidden library',()=>dots(2,i=>rect(18+i*174,12,110,127,'#624830','#ad8e60')+dots(4,j=>rect(22+i*174,38+j*29,102,4,'#c0a077')+dots(7,k=>rect(24+i*174+k*14,19+j*29,10,18,['#986c55','#6a8573','#b0a26b'][k%3],'#443b2b'))))+arch(131,19,58,122,'#342b24')+rect(140,63,40,75,'#785a3d',gold)+circle(172,101,3,gold)],
 kitchen:['#53534a','#968e72','Kitchen service lift',()=>rect(10,18,300,115,'#b4aa91','#66675d')+dots(7,i=>line(10,22+i*16,310,22+i*16,'#888476',1))+dots(10,i=>line(10+i*30,18,10+i*30,133,'#888476',1))+rect(104,28,112,104,metal,light)+rect(115,42,90,76,'#383f3c',light)+bench()+ellipse(160,115,38,8,'#b9c0b3')+path('M130 110q0 -25 30 -25t30 25Z','#c8c9b4','#727d71')+circle(160,84,4,gold)],
 spaceport:['#2e4055','#6e829b','Spaceport shuttle bay',()=>rect(8,12,304,113,'#1b2940','#778b9c',8)+stars()+circle(259,51,31,'#9b8199','#c8a9b9')+rocket(160,21)+ellipse(160,132,73,10,metal,light)+screen(15,88,62,38)],
 garden:['#3b5544','#8ca47a','Greenhouse garden',()=>arch(18,7,284,142,'#4a7463')+arch(29,18,262,130,'#739c89')+dots(5,i=>line(60+i*50,29,60+i*50,145,'#c2cdb1',2))+line(30,83,290,83,'#c2cdb1',2)+bench(23,115,274)+dots(7,i=>plant(43+i*38,101))],
 vault:['#3e443c','#7c8270','Memory vault',()=>rect(13,13,294,130,metal,light,5)+ring(160,77,62,'#c7b88a')+circle(160,77,46,'#626d60','#9eaa91')+gear(160,77,24)+dots(4,i=>rect(83,31+i*26,12,14,'#a6aa94'))+dots(4,i=>rect(225,31+i*26,12,14,'#a6aa94'))+screen(14,85,52,39)]
};
// Foreground fixtures are individually drawn to deepen the scene without heavy textures.
const fixtures={
 fossil:()=>rect(13,121,30,14,'#795e42')+line(15,122,40,122,'#c5ad84',3)+rect(273,101,22,20,'#897657')+dots(4,i=>line(277,106+i*4,290,106+i*4,'#bca47b',1)),
 forge:()=>dots(5,i=>path('M'+(41+i*9)+' 74l'+(i%2?4:-4)+' -12','none','#f9c681',1))+rect(263,117,39,12,'#5b4a39')+dots(3,i=>line(268+i*10,116,274+i*10,104,'#b1a99a',3)),
 delivery:()=>rect(20,139,76,12,'#756044')+dots(7,i=>line(24+i*10,139,24+i*10,151,'#b89b66',2)),
 fabricator:()=>dots(7,i=>rect(99+i*18,27,7,3,'#9ed8c6','none'))+line(76,109,30,132,'#a1a9a0',3),
 anomaly:()=>dots(9,i=>circle(76+(i*23)%168,25+(i*17)%85,1.2,'#c4a7f8','none')),
 solar:()=>dots(8,i=>line(95+i*18,125,95+i*18,132,'#e5a64d',2))+path('M23 12h54v8H23Z','#ad7043',gold),
 lunar:()=>rect(18,115,62,20,'#455363',light)+dots(6,i=>circle(23+i*9,122,2,'#9dd7bc','none')),
 telescope:()=>rect(240,125,50,20,'#4d626c')+dots(5,i=>line(245+i*9,128,245+i*9,140,'#a8bcc1',2)),
 heart:()=>dots(5,i=>circle(237+i*11,112,3,'#d79aaa','none'))+line(222,121,299,121,'#9e657d',2),
 habitat:()=>dots(9,i=>ellipse(50+(i*29)%225,132+(i%3)*5,4,2,'#a6a575','none'))+rect(22,130,30,9,'#856943'),
 summoner:()=>dots(9,i=>circle(119+(i*13)%84,39+(i*17)%58,1.2,'#afdbff','none'))+line(103,130,218,130,'#91bad8',2),
 miniature:()=>rect(19,120,48,14,'#606d5c')+dots(5,i=>rect(23+i*8,124,5,5,'#b1bf8b','none')),
 clone:()=>line(73,128,73,144,blue,2)+line(247,128,247,144,blue,2)+dots(4,i=>circle(106+i*35,139,3,'#9fcbcc','none')),
 freeze:()=>dots(10,i=>path('M'+(101+i*13)+' '+(34+(i%3)*22)+'l4 7m-7 -3h10','none','#e0f6f4',1)),
 translate:()=>rect(17,119,50,22,'#4a6259')+dots(8,i=>rect(21+i*5,124,3,11,'#acbfa1','none')),
 crown:()=>path('M138 141h44l24 39h-92Z','#7e464e','#b89767',2)+line(160,143,160,179,'#bd8865',1),
 teleport:()=>dots(8,i=>circle(104+(i*19)%110,28+(i*31)%88,1.8,'#c0fff0','none'))+line(81,148,239,148,'#86c8c5',2),
 animate:()=>rect(23,130,72,12,'#775f43')+dots(4,i=>line(29+i*15,131,37+i*15,121,'#ad9977',3)),
 mirror:()=>path('M110 130h100l25 27H85Z','#60767c','#a4b4b5',1)+line(159,132,159,155,'#b2cecb',2),
 confetti:()=>dots(15,i=>circle(25+(i*37)%270,142+(i*13)%29,2,['#dfbe82','#de9abb','#7faeb0'][i%3],'none')),
 moon:()=>dots(6,i=>circle(22+i*13,19,3,'#91c2c5','none'))+rect(104,143,112,8,'#777f76',light),
 ocean:()=>dots(12,i=>circle(24+(i*43)%270,23+(i*19)%100,1+(i%3),'none','#7dbac6'))+line(103,132,217,132,'#d3be86',2),
 castle:()=>dots(5,i=>line(77+i*40,151,90+i*35,174,'#c6aa77',1))+rect(25,118,30,25,'#62655a',light),
 forest:()=>dots(12,i=>ellipse(12+(i*37)%290,139+(i*7)%27,6,2,'#72855d','none')),
 arcade:()=>dots(6,i=>rect(101+i*19,17,8,3,'#e0b8e5','none'))+rect(223,128,33,16,'#6b657d',light),
 library:()=>box(12,139,45,21)+rect(263,137,28,18,'#7f5e44',light)+line(264,141,290,141,'#e0bd89',2),
 kitchen:()=>dots(4,i=>ellipse(30+i*13,126,6,3,'#d0c5aa'))+rect(252,116,48,20,'#737f78',light),
 spaceport:()=>dots(9,i=>rect(72+i*19,144,10,3,'#e5b36a','none'))+path('M120 153h80l15 15H105Z','#546878','#90a4a7',1),
 garden:()=>dots(6,i=>ellipse(22+i*55,142,10,3,'#809b76','none'))+rect(251,136,35,14,'#778a71',light),
 vault:()=>dots(5,i=>circle(22+i*14,21,2,'#a7c792','none'))+path('M104 142h112l15 12H89Z','#777e6b','#b1ab8d',1)
};
export function roomArt(skin, immersive=false){
 const room=Object.hasOwn(rooms,skin)?rooms[skin]:null; if(!room)return '';
 const [wall,accent,,draw]=room;
 const id='shade-'+skin+(immersive?'-scene':'-door');
 const defs='<defs><linearGradient id="'+id+'-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+accent+'"/><stop offset=".4" stop-color="'+wall+'"/><stop offset="1" stop-color="#18251e"/></linearGradient><radialGradient id="'+id+'-light"><stop offset="0" stop-color="#f6e9c8" stop-opacity=".18"/><stop offset="1" stop-color="#07100c" stop-opacity=".18"/></radialGradient></defs>';
 const trim=dots(8,i=>circle(13+(i%4)*98,12+Math.floor(i/4)*120,1.4,'#b5b6a1','#4b5347'))+dots(15,i=>line(11+(i*67)%298,15+(i*43)%110,14+(i*67)%298,15+(i*43)%110,'#b0b0a033',.7));
 return '<svg class="er-built-art" viewBox="0 0 320 180" '+(immersive?'preserveAspectRatio="xMidYMid slice" ':'')+'aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">'+defs+rect(0,0,320,180,'url(#'+id+'-wall)','none')+rect(7,7,306,128,wall,accent,3)+trim+path('M0 137h320v43H0Z','#252e2b','none')+dots(7,i=>line(160+(i-3)*23,137,160+(i-3)*62,180,'#435047',1))+line(0,151,320,151,'#546056',1)+line(0,169,320,169,'#435047',1)+draw()+(fixtures[skin]?.()||'')+rect(0,0,320,180,'url(#'+id+'-light)','none')+rect(2,2,316,176,'none',accent,2)+'</svg>';
}
export function roomTitle(skin){return rooms[skin]?.[2]||''}

const localArt={
 keypad:()=>rect(99,21,122,138,'#526878','#95b2b9',6)+rect(111,30,98,27,'#143e48','#64ced7',3)+dots(12,i=>rect(112+(i%3)*32,67+Math.floor(i/3)*21,26,16,'#879995','#c2d0c0',2)),
 dial:()=>rect(65,38,190,108,'#3d5360','#9aadb2',5)+screen(78,48,164,41)+gear(160,114,22)+dots(5,i=>circle(86+i*12,120,3,blue,'none')),
 wire:()=>rect(54,29,212,125,'#293b47','#8da5a8',4)+dots(4,i=>{const x=88+i*48,col=['#d8a74f','#78bde5','#92c28a','#d99ab9'][i];return circle(x,48,9,metal,light)+path('M'+x+' 57v50q0 18 13 18','none',col,9)+circle(x+13,126,8,dark,light)}),
 note:()=>rect(85,15,150,146,'#b59e73','#e5caa0',3)+dots(9,i=>line(99,43+i*11,218-(i%3)*12,43+i*11,'#78674c',2))+rect(130,20,60,12,'#6d766c',light,2),
 credits:()=>rect(64,42,192,96,'#74684d','#d7bd82',5)+dots(4,i=>circle(76+(i%2)*168,54+Math.floor(i/2)*72,4,'#d0ba87'))+circle(160,85,23,'#a38c52',gold)+path('M160 65l6 13 15 2-11 11 3 15-13-7-13 7 3-15-11-11 15-2Z','#e6c47a','#665631',1)+line(107,117,213,117,'#d4bd89',2),
 cup:()=>ellipse(160,146,74,13,'#465b60')+ellipse(218,91,27,28,'#b3b8a0',light)+ellipse(218,91,15,17,'#273c47')+path('M107 47h93l-10 84q-37 17-73 0Z','#d3c8ab','#f2ddad',2)+ellipse(153,48,47,12,'#5b4936',light)+path('M144 35q-10 -15 4 -25m17 25q10 -15-4 -25','none','#bccfd0',2),
 'relay-unit':()=>rect(46,29,228,122,'#415561','#96b5b3',5)+dots(4,i=>rect(57+i*52,43,43,83,'#1c3037','#648f9a',3)+circle(78+i*52,57,6,i===0?'#8dffb0':'#6d7771',light)+rect(68+i*52,76,22,38,'#7b937f',light,2))+line(60,137,260,137,blue,2),
 dossier:()=>rect(74,42,178,112,'#886a40','#c9a76c',5)+rect(81,34,156,109,'#b49c6f','#d1bd86',3)+rect(94,26,151,105,'#d7c7a2','#a79a77',2)+rect(106,41,78,14,'#7d8e89')+dots(5,i=>line(107,67+i*9,228-(i%2)*19,67+i*9,'#8a7f66',2))+rect(191,40,38,22,'#9b7867'),
 switchboard:()=>rect(37,20,246,137,'#455563','#8aa1ac',5)+screen(51,30,218,49)+dots(8,i=>rect(55+i*27,88,21,39,'#20333c','#738d95',2)+line(65+i*27,99,70+i*27,111,'#c0b69a',5)+circle(65+i*27,119,3,i%2?blue:gold,'none'))+dots(7,i=>circle(66+i*30,140,4,'#8ed8d2','none'))
};
export function hardwareArt(id){
 const draw=Object.hasOwn(localArt,id)?localArt[id]:localArt.switchboard;
 return '<svg class="er-built-art" viewBox="0 0 320 180" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">'+rect(0,0,320,180,'#142c39','none')+rect(8,8,304,164,'#203743','#506e7c',4)+draw()+rect(2,2,316,176,'none','#426b7d',2)+'</svg>';
}
