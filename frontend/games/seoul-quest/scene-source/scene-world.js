import * as THREE from 'three';

// All architecture is original procedural scenery, inspired by a modern Korean airport.
export function createQuestWorld({ scene, stage = 0, stations = [], gate }) {
  const group = new THREE.Group();
  group.name = stage === 0 ? 'Incheon inspired arrivals hall' : 'Seoul campus neighborhood';
  scene.add(group);
  const geometries = new Set(), materials = new Set(), textures = new Set();
  const geo = g => (geometries.add(g), g);
  const mat = (color, opts = {}) => { const m = new THREE.MeshStandardMaterial({color, roughness:.72,...opts}); materials.add(m); return m; };
  const boxGeo = geo(new THREE.BoxGeometry(1,1,1));
  const cylinderGeo = geo(new THREE.CylinderGeometry(1,1,1,12));
  const ballGeo = geo(new THREE.SphereGeometry(1,12,8));
  const palette = {white:mat('#f6f5e9'), blue:mat('#244963'), navy:mat('#152c47'), cyan:mat('#47bbc5'), metal:mat('#9daeb8',{metalness:.55,roughness:.3}), dark:mat('#25323d'), wood:mat('#bb9168'), green:mat('#4e8260'), skin:mat('#eac0a0'), hair:mat('#312c31'), orange:mat('#ee9650'), pants:mat('#415265'), shoes:mat('#26303b')};
  function mesh(parent,g,m,x,y,z,sx=1,sy=1,sz=1) {const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
  const box=(p,m,x,y,z,w,h,d)=>mesh(p,boxGeo,m,x,y,z,w,h,d);
  const cyl=(p,m,x,y,z,r,h)=>mesh(p,cylinderGeo,m,x,y,z,r,h,r);
  const ball=(p,m,x,y,z,r)=>mesh(p,ballGeo,m,x,y,z,r,r,r);
  const map=(x,y)=>new THREE.Vector3((x-480)/20,0,(y-310)/20);
  function label(parent,text,sub,x,y,z,width=5.5) {
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=sub?192:128;
    const c=canvas.getContext('2d');c.fillStyle='#16344bef';c.beginPath();c.roundRect(8,8,752,canvas.height-16,22);c.fill();
    c.strokeStyle='#9edfe1';c.lineWidth=3;c.stroke();c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffffff';c.font='600 43px sans-serif';c.fillText(text,384,sub?66:64,710);
    if(sub){c.fillStyle='#a7e2e4';c.font='29px sans-serif';c.fillText(sub,384,132,710);}
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;textures.add(texture);
    const material=new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:false});materials.add(material);
    const sprite=new THREE.Sprite(material);sprite.position.set(x,y,z);sprite.scale.set(width,width*canvas.height/768,1);sprite.renderOrder=20;parent.add(sprite);return sprite;
  }
  function person(parent,x,z,{coat=palette.blue,backpack=false,scale=1}={}) {
    const p=new THREE.Group();p.position.set(x,0,z);p.scale.setScalar(scale);parent.add(p);
    box(p,coat,0,1.25,0,.66,.9,.4);ball(p,palette.skin,0,2.04,0,.29);ball(p,palette.hair,0,2.19,-.035,.285);box(p,palette.skin,0,2.02,.235,.37,.24,.12);
    const legs=[],arms=[];for(const side of [-1,1]){const l=new THREE.Group();l.position.set(side*.18,.84,0);p.add(l);box(l,palette.pants,0,-.35,0,.25,.7,.28);box(l,palette.shoes,0,-.7,.08,.28,.17,.44);legs.push(l);const a=new THREE.Group();a.position.set(side*.45,1.62,0);p.add(a);box(a,coat,0,-.32,0,.22,.68,.25);ball(a,palette.skin,0,-.68,0,.12);arms.push(a);}
    if(backpack){box(p,palette.navy,0,1.28,-.32,.56,.65,.25);box(p,palette.cyan,0,1.2,-.48,.4,.29,.1);}
    p.userData.limbs={legs,arms};return p;
  }
  function plant(parent,x,z,scale=1){cyl(parent,palette.white,x,.35*scale,z,.42*scale,.7*scale);for(let i=0;i<5;i++){const a=i*2.4;const leaf=ball(parent,palette.green,x+Math.cos(a)*.28*scale,1*scale+i*.12*scale,z+Math.sin(a)*.28*scale,.4*scale);leaf.scale.y*=1.5;}}
  function bench(parent,x,z,w=5.2){box(parent,palette.blue,x,.72,z,w,.19,.85);box(parent,palette.blue,x,1.2,z-.38,w,.8,.15);for(const s of [-1,1])box(parent,palette.metal,x+s*(w/2-.35),.34,z,.13,.68,.72);}
  function counter(parent,x,z,w=7.8){box(parent,palette.blue,x,.64,z,w,1.28,1.85);box(parent,palette.white,x,1.37,z,w+.14,.18,1.98);box(parent,palette.cyan,x,.95,z+.94,w-.6,.12,.025);box(parent,palette.dark,x+.9,1.66,z-.2,.83,.5,.12);box(parent,palette.metal,x+.9,1.45,z-.2,.12,.2,.3);}
  const floorMat=mat(stage===0?'#dce4e5':'#ced6bc',{roughness:stage===0?.25:.85,metalness:stage===0?.1:0});
  box(group,floorMat,0,-.18,0,48,.35,31);
  if(stage===0){
    const glass=mat('#a9dce7',{transparent:true,opacity:.22,roughness:.15,metalness:.2,depthWrite:false});
    for(let x=-23;x<24;x+=4){box(group,palette.white,x,4.2,-14.8,.22,8.4,.3);box(group,glass,x+1.95,3.7,-14.78,3.7,7.1,.12);box(group,palette.metal,x+1.95,7.3,-14.7,4,.16,.2);}
    box(group,palette.white,0,8.2,-13,48,.35,4);
    for(let x=-23;x<=23;x+=7.7){const rib=box(group,palette.metal,x,7.4,-2,.12,.22,24);rib.rotation.z=.025;}
    for(let x=-24;x<=24;x+=3)box(group,palette.white,x,.012,0,.025,.02,31);
    for(let z=-15;z<=15;z+=3)box(group,palette.white,0,.012,z,48,.02,.025);
    const tactile=mat('#e4bc57');box(group,tactile,-1,.035,2.6,35,.035,.32);box(group,tactile,13.6,.035,6,.32,.035,7);
    for(const [x,y] of [[53,231],[913,231]]){const v=map(x,y);cyl(group,palette.white,v.x,3.6,v.z,.58,7.2);cyl(group,palette.metal,v.x,.2,v.z,.68,.4);}
    for(const [x,y,w] of [[677,465,5.2],[382,232,5.2],[702,372,5.2]]){const v=map(x,y);bench(group,v.x,v.z,w);}
    for(const [x,z] of [[-21,-11],[21,-11],[-22,10],[10,-12]])plant(group,x,z,1.25);
    label(group,'ARRIVALS · 도착','Welcome to Korea',0,6.2,-13,9);
    // Curbside shelter and an unmistakably three-dimensional airport coach.
    box(group,mat('#687f86'),19.5,.01,9.6,9,.08,11);box(group,palette.white,14.7,3.8,5.1,.13,7.6,3.1);box(group,glass,14.7,2.7,12.3,.1,5.4,5.5);
    const bus=new THREE.Group();bus.position.set(18.75,0,8.5);bus.userData.gate=true;group.add(bus);
    box(bus,palette.blue,0,1.6,0,7.2,2.4,2.6);box(bus,palette.white,0,2.96,0,7,.35,2.55);box(bus,palette.cyan,0,.87,1.32,6.8,.26,.03);
    for(let x=-2.7;x<2.5;x+=1.13){box(bus,glass,x,2.22,1.325,.93,.93,.045);box(bus,glass,x,2.22,-1.325,.93,.93,.045);}
    box(bus,palette.dark,3.61,2.12,0,.035,1.15,2.2);box(bus,palette.dark,2.67,1.37,1.34,.7,2.1,.05);
    for(const x of [-2.2,2.2])for(const z of [-1.36,1.36]){const wheel=cyl(bus,palette.dark,x,.61,z,.57,.22);wheel.rotation.x=Math.PI/2;const hub=cyl(bus,palette.metal,x,.61,z+(z>0?.13:-.13),.27,.04);hub.rotation.x=Math.PI/2;}
    label(bus,'SNU BUS · 서울대','Collect all 5 gems to board',0,4.4,0,6.5);bus.name='SNU bus';var gateGroup=bus;
  } else {
    const path=mat('#d9c9a8');box(group,path,0,.025,2,44,.06,5);box(group,path,1,.03,0,5,.06,28);
    for(let x=-21;x<=21;x+=7)plant(group,x,-12,1.4);
    for(const [x,z] of [[-20,11],[11,11],[-7,-12]])plant(group,x,z,1.5);
    const hotel=new THREE.Group();hotel.position.copy(map(850,460));hotel.userData.gate=true;group.add(hotel);box(hotel,palette.white,0,3.5,-1,7,7,5);box(hotel,palette.blue,0,7.2,-1,7.5,.5,5.5);box(hotel,palette.dark,0,1.5,1.53,1.8,3,.05);
    for(const x of [-2.3,2.3])for(const y of [2,4.4,6])box(hotel,palette.cyan,x,y,1.53,1.25,1,.06);
    label(hotel,'STAR HOTEL · 호텔','Collect all 5 gems',0,8.4,0,6);var gateGroup=hotel;
  }
  const gemMeshes=[],pickables=[],gemBase=[];
  const gemGeo=geo(new THREE.OctahedronGeometry(.42));const gemMat=mat('#55e8e7',{emissive:'#167d91',emissiveIntensity:.55,metalness:.3,roughness:.22});
  const fallback=[[170,160],[480,145],[785,165],[245,435],[575,440]];
  const names=stage===0?['Welcome desk','Information center','Transport sign','Ticket counter','Helpful traveler']:['Street kitchen','Convenience store','Night market','Dinner table','Friendly neighbor'];
  const korean=stage===0?['환영합니다','안내 센터','버스 타는 곳','매표소','친절한 여행자']:['길거리 음식','편의점','시장','식사','이웃'];
  for(let i=0;i<5;i++){
    const entry=stations[i];const pos=map(Number(entry?.[5]??fallback[i][0]),Number(entry?.[6]??fallback[i][1]));
    const station=new THREE.Group();station.position.copy(pos);station.userData.stationIndex=i;station.name=names[i];group.add(station);pickables.push(station);
    if(stage===0){
      if([0,1,3].includes(i)){counter(station,0,.48);person(station,0,-1,{coat:palette.navy});}
      else if(i===2){box(station,palette.metal,0,1.4,-.1,.13,2.8,.13);box(station,palette.blue,0,2.7,-.1,2.1,1.3,.24);label(station,'BUS →','버스',0,2.7,.08,2.5);person(station,-1.4,.8);}
      else {person(station,0,0,{coat:palette.green});box(station,palette.orange,.75,.46,.15,.5,.85,.35);cyl(station,palette.dark,.75,.05,.15,.1,.16);}
    }else{
      if(i<3){const color=[mat('#cd7352'),palette.cyan,mat('#a56a97')][i];box(station,palette.white,0,1.3,-1,6,2.6,3);box(station,color,0,2.9,0,6.5,.35,3.7);counter(station,0,.7,5.6);person(station,0,-.7,{coat:color});for(let k=0;k<4;k++)ball(station,i===0?palette.orange:palette.green,-1.8+k*1.1,1.7,1,.21);}
      else if(i===3){box(station,palette.wood,0,1,0,4,.2,2);for(const x of [-1.4,1.4])box(station,palette.wood,x,.5,0,.14,1,.14);person(station,-2.2,0,{coat:palette.orange});bench(station,0,1.8,4);}
      else {person(station,0,0,{coat:palette.green});plant(station,1.5,0,.8);}
    }
    label(station,names[i],korean[i],0,4.75,0,5.9);
    const gem=mesh(station,gemGeo,gemMat,0,3.5,.6);gemMeshes.push(gem);gemBase.push(3.5);
  }
  pickables.push(gateGroup);
  const player=person(group,0,8,{coat:palette.orange,backpack:true});player.name='Player';
  let previous=null,targetAngle=0;
  function update(t,position,moving,gemSet){
    if(position){const next=map(position.x,position.y);if(previous&&moving){const dx=next.x-previous.x,dz=next.z-previous.z;if(dx*dx+dz*dz>.00001)targetAngle=Math.atan2(dx,dz);}player.position.copy(next);previous=next.clone();}
    let delta=targetAngle-player.rotation.y;delta=Math.atan2(Math.sin(delta),Math.cos(delta));player.rotation.y+=delta*.22;
    const stride=moving?Math.sin(t*11)*.55:0;const {legs,arms}=player.userData.limbs;legs[0].rotation.x=stride;legs[1].rotation.x=-stride;arms[0].rotation.x=-stride*.8;arms[1].rotation.x=stride*.8;player.position.y=moving?Math.abs(Math.sin(t*11))*.055:0;
    gemMeshes.forEach((gem,i)=>{gem.visible=!(gemSet?.has?.(i)||Array.isArray(gemSet)&&gemSet.includes(i));gem.rotation.y=t*.95+i;gem.rotation.z=Math.sin(t*.9+i)*.12;gem.position.y=gemBase[i]+Math.sin(t*2+i)*.13;});
  }
  function dispose(){scene.remove(group);geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());}
  return {group,player,gemMeshes,pickables,update,dispose};
}
