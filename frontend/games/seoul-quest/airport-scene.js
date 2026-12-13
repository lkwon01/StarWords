/* Incheon-inspired fictional arrivals hall. All coordinates use the 960 × 620 game plane. */
const AirportScene=(()=>{
 const solids=[{x:92,y:151,w:156,h:37},{x:402,y:136,w:156,h:37},{x:167,y:426,w:156,h:37},{x:766,y:139,w:35,h:45},{x:625,y:450,w:104,h:31},{x:330,y:219,w:104,h:27},{x:650,y:359,w:104,h:27},{x:41,y:218,w:25,h:27},{x:901,y:218,w:25,h:27},{x:803,y:456,w:147,h:55}];
 function box(c,x,y,w,h,color,r=0){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();}
 function poly(c,points,color){c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();}
 function ellipse(c,x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();}
 function text(c,value,x,y,size=14,color='#213b50',align='center',weight=600){c.fillStyle=color;c.font=`${weight} ${size}px "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif`;c.textAlign=align;c.textBaseline='alphabetic';c.fillText(value,x,y);}
 function line(c,x,y,x2,y2,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();}
 function shadow(c,x,y,w,h,alpha=.16){ellipse(c,x,y,w,h,`rgba(25,47,64,${alpha})`);}
 function sign(c,x,y,w,ko,en){c.save();c.shadowColor='#142f4e44';c.shadowBlur=9;c.shadowOffsetY=4;box(c,x-w/2,y,w,43,'#163f6a',3);c.restore();box(c,x-w/2,y,w,3,'#54c6db',1);text(c,ko,x,y+19,15,'#fff', 'center',700);text(c,en,x,y+35,14,'#d5edf6','center',600);}
 function tactile(c,x,y,w,h){box(c,x,y,w,h,'#d3b54d',1);c.fillStyle='#efd777';if(w>h){for(let xx=x+4;xx<x+w-2;xx+=7)box(c,xx,y+3,2,h-6,'#f5df87',1);}else{for(let yy=y+4;yy<y+h-2;yy+=7)box(c,x+3,yy,w-6,2,'#f5df87',1);}}
 function plant(c,x,y,size=1){c.save();c.translate(x,y);c.scale(size,size);shadow(c,4,14,22,7,.12);box(c,-15,0,30,26,'#c3cdd0',5);box(c,-15,1,30,5,'#e8eeee',2);for(let i=0;i<7;i++){const a=i*.88;ellipse(c,Math.cos(a)*12,-10+Math.sin(a)*10,10,18,i%2?'#477b63':'#326852');}c.restore();}
 function bench(c,x,y,w=104){shadow(c,x+w/2,y+24,w*.6,10,.12);for(let i=0;i<3;i++){const xx=x+i*w/3;box(c,xx+2,y,w/3-4,18,'#3e5b71',5);box(c,xx+2,y+12,w/3-4,15,'#8198a7',4);box(c,xx+5,y+14,w/3-10,4,'#acc0ca',2);}line(c,x+5,y+25,x+w-5,y+25,'#aebdc5',3);line(c,x+13,y+25,x+11,y+33,'#697d8b',3);line(c,x+w-13,y+25,x+w-11,y+33,'#697d8b',3);}
 function suitcase(c,x,y,color='#93705f',scale=1){c.save();c.translate(x,y);c.scale(scale,scale);shadow(c,0,10,12,4,.16);line(c,-4,-19,4,-19,'#586d78',2);line(c,-4,-18,-4,-11,'#71838b',2);line(c,4,-18,4,-11,'#71838b',2);box(c,-9,-12,18,25,color,4);for(let i=-5;i<=5;i+=5)line(c,i,-9,i,9,'#ffffff26',1);ellipse(c,-5,14,2,2,'#263c4b');ellipse(c,5,14,2,2,'#263c4b');c.restore();}
 function actor(c,x,y,{coat='#294f75',skin='#ddb18c',hair='#322d2b',walk=0,staff=false,bag=false,map=false,scale=1}={}){
  c.save();c.translate(x,y);c.scale(scale,scale);shadow(c,3,21,15,5,.19);
  const stride=Math.sin(walk)*3;box(c,-8,7,6,17+stride,'#2c3b4a',2);box(c,3,7,6,17-stride,'#334556',2);box(c,-10,22+stride,9,4,'#253240',2);box(c,2,22-stride,10,4,'#253240',2);
  c.fillStyle=coat;c.beginPath();c.moveTo(-10,-12);c.quadraticCurveTo(0,-19,10,-12);c.lineTo(13,8);c.quadraticCurveTo(0,15,-13,8);c.closePath();c.fill();
  box(c,-15,-10,6,22,coat,3);box(c,10,-10,6,22,coat,3);ellipse(c,-12,12,3,4,skin);ellipse(c,13,12,3,4,skin);
  if(staff){poly(c,[[-5,-13],[5,-13],[0,2]],'#eaf4f5');poly(c,[[0,-11],[3,-7],[0,2],[-3,-7]],'#31a4ba');box(c,5,-5,5,3,'#d8ebf0',1);}else if(bag){box(c,-12,-9,7,20,'#bf975b',3);line(c,-5,-12,-6,5,'#d3b883',2);}
  box(c,-3,-21,7,9,skin,2);ellipse(c,0,-29,10,12,skin);ellipse(c,-9,-29,2,3,skin);ellipse(c,9,-29,2,3,skin);
  c.fillStyle=hair;c.beginPath();c.ellipse(0,-33,10.5,8,0,Math.PI,Math.PI*2);c.lineTo(10,-27);c.quadraticCurveTo(4,-37,-9,-29);c.lineTo(-10,-33);c.fill();
  ellipse(c,-3,-29,1,1,'#423b36');ellipse(c,4,-29,1,1,'#423b36');line(c,-2,-23,3,-23,'#a5675c',.8);
  if(map){poly(c,[[4,-4],[22,-9],[25,6],[8,11]],'#e4f0ee');line(c,12,-6,15,8,'#87a9b9');line(c,8,2,23,-2,'#75a6b5');}
  c.restore();
 }
 function backdrop(c){
  c.save();
  const floor=c.createLinearGradient(0,80,900,620);floor.addColorStop(0,'#e0e6e7');floor.addColorStop(.55,'#ced6d9');floor.addColorStop(1,'#aebfc5');box(c,0,0,960,620,floor);
  for(let y=80;y<620;y+=44){for(let x=0;x<960;x+=64){box(c,x+1,y+1,62,42,(x/64+y/44)%3<1?'#ffffff13':'#8299a406');line(c,x,y,x+64,y,'#ffffff55');line(c,x,y,x,y+44,'#94a5ad40');}}
  // Glass facade, steel ribs, and reflections from the terminal roof.
  const glass=c.createLinearGradient(0,0,0,113);glass.addColorStop(0,'#6a91a9');glass.addColorStop(.65,'#c6dce4');glass.addColorStop(1,'#a9c1cd');box(c,0,0,960,107,glass);
  for(let x=16;x<960;x+=78){poly(c,[[x,0],[x+36,0],[x+96,106],[x+63,106]],'#ffffff17');line(c,x,0,x+60,107,'#e3edf0',5);line(c,x,0,x+60,107,'#7292a5',1);}
  for(let x=0;x<960;x+=156){c.strokeStyle='#f2f6f5';c.lineWidth=9;c.beginPath();c.moveTo(x-30,106);c.quadraticCurveTo(x+40,-14,x+165,0);c.stroke();}
  box(c,0,103,960,8,'#9badb7');box(c,0,111,960,2,'#f2f6f5');
  // Arrival doors set into a light wall.
  for(const x of [88,255,570]){box(c,x,59,102,49,'#b7cbd4',3);box(c,x+5,64,44,40,'#49728d88',1);box(c,x+53,64,44,40,'#49728d88',1);line(c,x+51,63,x+51,106,'#e8eff1',2);box(c,x+45,82,4,9,'#ecf3f3',1);box(c,x+55,82,4,9,'#ecf3f3',1);}
  box(c,0,0,960,49,'#12324f');text(c,'ICN',32,31,25,'#f3f9fc','left',800);line(c,91,12,91,37,'#56788f');text(c,'인천국제공항',110,23,17,'#fff','left',700);text(c,'INCHEON INTERNATIONAL AIRPORT',110,39,12,'#b9d5e3','left',600);text(c,'입국장  ·  ARRIVALS',933,29,18,'#f4f7e9','right',600);
  // Soft skylight reflections across the polished stone.
  for(let x=-100;x<960;x+=190)poly(c,[[x,112],[x+45,112],[x+295,620],[x+220,620]],'#f5fcff13');
  tactile(c,78,304,733,13);tactile(c,474,192,12,112);tactile(c,239,317,12,82);tactile(c,779,210,12,94);tactile(c,805,317,12,111);
  // Information display; fictional arrivals, not a live flight feed.
  shadow(c,161,281,99,8,.09);box(c,76,215,194,61,'#1e384e',5);box(c,81,220,184,12,'#275879',2);text(c,'도착 안내  ARRIVALS',92,230,11,'#e5f5fc','left');[['TOKYO','#96dfc4'],['SINGAPORE','#96dfc4'],['LOS ANGELES','#b8d2ed']].forEach(([city,color],i)=>{text(c,city,90,245+i*11,9,'#dce8ef','left',500);text(c,'ARRIVED',252,245+i*11,9,color,'right',600);});
  bench(c,330,219);bench(c,650,359);bench(c,625,450);suitcase(c,744,474,'#547887',.9);suitcase(c,443,246,'#986b51',.8);
  // Cylindrical columns, with light reflecting on their metal surfaces.
  for(const x of [53,913]){shadow(c,x+13,247,25,8,.16);const metal=c.createLinearGradient(x-11,0,x+11,0);metal.addColorStop(0,'#8ba0ac');metal.addColorStop(.45,'#f1f5f4');metal.addColorStop(1,'#9aaeb9');box(c,x-11,145,22,96,metal,7);ellipse(c,x,241,11,4,'#899eaa');ellipse(c,x,146,11,4,'#eaf1f0');}
  plant(c,42,158,.8);plant(c,708,105,.8);plant(c,56,540,1.1);plant(c,702,555,1);
  // A luggage trolley waiting beside the seating area.
  shadow(c,388,555,37,9,.12);line(c,355,510,414,510,'#889eaa',3);line(c,355,510,366,548,'#c1cfd5',3);line(c,414,510,412,548,'#c1cfd5',3);line(c,366,548,412,548,'#8299a5',4);for(let xx=368;xx<410;xx+=8)line(c,xx,516,xx+1,542,'#a8bbc4',1);suitcase(c,380,530,'#746b70',1);suitcase(c,401,532,'#9c7f5f',.8);ellipse(c,369,553,4,4,'#4c6474');ellipse(c,410,553,4,4,'#4c6474');
  // Glass exit vestibule and the curbside bus lane.
  box(c,789,393,171,227,'#a5b2b9');box(c,802,393,158,227,'#70818c');line(c,822,410,822,610,'#e4e4c5',3);for(let y=412;y<620;y+=48)box(c,935,y,4,25,'#d9dedf',1);
  for(const y of [394,511]){box(c,767,y,21,105,'#b1d2d86b',2);line(c,769,y,769,y+105,'#f6fcfc',3);line(c,786,y,786,y+105,'#5c859a',2);}
  line(c,767,394,789,394,'#eaf4f6',4);line(c,767,616,789,616,'#eaf4f6',4);box(c,753,444,42,5,'#6e8f9e',1);box(c,753,502,42,5,'#6e8f9e',1);text(c,'버스  BUS',859,427,18,'#f4f5f2');text(c,'CURBSIDE',860,602,11,'#d8e4e9');
  c.restore();
 }
 function counter(c,x,y,kind){
  const info=kind===1,width=info?170:160;shadow(c,x+5,y+35,width*.59,13,.16);
  actor(c,x+(kind===0?-16:0),y-9,{staff:true,coat:kind===3?'#3c5970':'#244d76',hair:kind===0?'#302824':'#2b2928'});
  const front=c.createLinearGradient(0,y,0,y+38);front.addColorStop(0,'#edf1f0');front.addColorStop(1,'#b2c0c8');
  box(c,x-width/2,y+3,width,33,front,info?16:5);box(c,x-width/2,y-10,width,22,'#f4f5ef',info?14:5);box(c,x-width/2+4,y+5,width-8,4,'#ffffff',2);box(c,x-width/2+9,y+29,width-18,3,'#6cb4c4',1);line(c,x-width/2+18,y+13,x+width/2-18,y+13,'#a6b7bf',1);
  // Monitor, brochures and ticket machine.
  box(c,x+27,y-25,28,20,'#243d4e',3);box(c,x+30,y-22,22,14,'#6fbdca',1);line(c,x+40,y-5,x+40,y,'#697f8c',3);box(c,x-56,y-7,24,7,'#8aa6b1',1);for(let i=0;i<3;i++)box(c,x-55+i*7,y-10-i*2,6,7,['#c5ae7c','#74a5b4','#b1ccca'][i],1);
  if(info){ellipse(c,x,y+22,11,10,'#1b6185');text(c,'i',x,y+28,19,'#fff','center',800);}
  if(kind===3){box(c,x+61,y-10,14,11,'#456579',2);text(c,'TICKET',x,y+25,10,'#32627a');}
  const labels=kind===0?['환영합니다','WELCOME DESK']:info?['종합 안내','INFORMATION']:['버스 매표소','BUS TICKETS'];sign(c,x,y-100,width+6,labels[0],labels[1]);
 }
 function station(c,w,index,time,completed,near){const x=w[5],y=w[6];c.save();
  if(near){ellipse(c,x,y+29,76,29,'#66d4e62a');c.strokeStyle='#72e4f0';c.lineWidth=2;c.beginPath();c.ellipse(x,y+29,76,29,0,0,Math.PI*2);c.stroke();}
  if([0,1,3].includes(index))counter(c,x,y,index);
  else if(index===2){shadow(c,x,y+32,41,9,.12);box(c,x-4,y-41,8,68,'#7d929e',2);box(c,x-19,y+22,38,8,'#879ba5',3);sign(c,x,y-78,146,'대중교통 안내','BUS INFORMATION');actor(c,x-39,y+5,{coat:'#596f87',bag:true});actor(c,x+39,y+8,{coat:'#3e7d91',hair:'#4a3428'});suitcase(c,x+62,y+24,'#b38b5a',.75);}
  else {actor(c,x,y,{coat:'#73856c',hair:'#3c3029',map:true,bag:true});suitcase(c,x-30,y+14,'#976e5c',1);box(c,x-85,y+41,170,26,'#193e57e8',8);text(c,'Helpful traveler',x,y+59,14,'#f3f7f9');}
  // Game gem marker floats above the real-world station.
  const gy=(index===4?y-70:y+67)+Math.sin(time/450+index)*3;
  if(completed){ellipse(c,x,gy,15,15,'#287b68');text(c,'✓',x,gy+6,20,'#fff');}
  else {c.shadowColor='#57d7ff';c.shadowBlur=16;poly(c,[[x-13,gy-5],[x-7,gy-12],[x+7,gy-12],[x+13,gy-5],[x,gy+13]],'#9de9ff');c.shadowBlur=0;poly(c,[[x-13,gy-5],[x,gy-7],[x,gy+13]],'#359cc7');poly(c,[[x,gy-7],[x+13,gy-5],[x,gy+13]],'#5cc8e8');poly(c,[[x-7,gy-12],[x+7,gy-12],[x,gy-7]],'#e6fbff');}
  c.restore();
 }
 function gate(c,g,ready){c.save();const x=g.x,y=g.y;shadow(c,x+9,y+36,80,15,.24);box(c,x-72,y-23,144,64,'#dce5e8',9);box(c,x-72,y-20,144,13,'#244c70',5);box(c,x-72,y+12,144,16,'#315b7e',1);box(c,x-63,y-7,84,19,'#42677d',3);for(let xx=x-60;xx<x+20;xx+=21)line(c,xx,y-6,xx,y+10,'#a0bfcd',2);box(c,x+28,y-9,28,40,'#244456',3);line(c,x+42,y-8,x+42,y+28,'#a7c0cb',1);box(c,x-61,y+29,110,3,'#a1b4bf',1);ellipse(c,x-40,y+38,12,12,'#253642');ellipse(c,x-40,y+38,6,6,'#9fb0b9');ellipse(c,x+44,y+38,12,12,'#253642');ellipse(c,x+44,y+38,6,6,'#9fb0b9');text(c,'SNU',x-16,y-10,12,'#f2f5eb');box(c,x-64,y+42,128,22,ready?'#26675c':'#203e54',5);text(c,ready?'LEVEL 2 READY':'COLLECT 5 GEMS',x,y+57,14,'#f1f5ed');c.restore();}
 function passers(c,time){const people=[{start:30,speed:.018,y:302,coat:'#a28673',bag:true},{start:460,speed:-.012,y:338,coat:'#6a7781',bag:true},{start:710,speed:.014,y:273,coat:'#516f83'}];people.forEach((p,i)=>{const x=((p.start+time*p.speed)%900+900)%900+25;actor(c,x,p.y,{coat:p.coat,skin:i===1?'#b5896a':'#dfb896',hair:i===1?'#272626':'#45382e',walk:time/150+i,bag:p.bag,scale:.79});if(p.bag)suitcase(c,x-23,p.y+16,i===0?'#8d6e5a':'#647f8b',.68);});}
 function canWalk(x,y){if(y<116)return false;const r=10;return !solids.some(b=>x+r>b.x&&x-r<b.x+b.w&&y+r>b.y&&y-r<b.y+b.h);}
 return {backdrop,station,gate,actor,passers,canWalk};
})();
