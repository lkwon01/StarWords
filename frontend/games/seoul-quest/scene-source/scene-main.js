import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createQuestWorld} from './scene-world.js';
import {findPath} from './scene-navigation.js';
const bridge=window.SeoulQuestBridge,container=document.querySelector('.world');
const mapHelp=()=>{document.getElementById('movementHelp').innerHTML='Click the floor to walk · WASD / arrow keys also work<br>On mobile: hold direction buttons<br>Walk up to characters to talk automatically';};
// Keep click-to-walk available on the map when WebGL is unavailable, too.
document.getElementById('game').addEventListener('click',event=>{
 if(window.quest3DActive||bridge.snapshot().modal)return;
 const rect=event.currentTarget.getBoundingClientRect(),state=bridge.snapshot();
 let target={x:(event.clientX-rect.left)/rect.width*960,y:(event.clientY-rect.top)/rect.height*620},action=null;
 const station=state.stations.findIndex(w=>Math.hypot(w[5]-target.x,w[6]-target.y)<55);
 if(station>=0){const w=state.stations[station];target={x:w[5],y:w[6]+70};action=station;}
 else if(Math.hypot(state.gate.x-target.x,state.gate.y-target.y)<65){target={x:state.gate.x-95,y:state.gate.y};action='gate';}
 bridge.setPath(findPath(state.player,target,bridge.canWalk),action);
});
let renderer,controls,world,frame,resize;
try {
 renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor('#c3d9e3');renderer.domElement.className='quest-webgl';renderer.domElement.tabIndex=0;renderer.domElement.setAttribute('aria-label','3D airport. Tap to walk; drag to rotate; pinch or scroll to zoom.');
 const scene=new THREE.Scene();scene.fog=new THREE.Fog('#c3d9e3',44,85);
 const camera=new THREE.PerspectiveCamera(48,1,.1,150);scene.add(new THREE.HemisphereLight('#e5f6ff','#aeb69e',2.6));const sun=new THREE.DirectionalLight('#fff2dc',3);sun.position.set(-12,25,10);scene.add(sun);
 controls=new OrbitControls(camera,renderer.domElement);controls.enablePan=false;controls.enableDamping=true;controls.minDistance=12;controls.maxDistance=42;controls.minPolarAngle=.3;controls.maxPolarAngle=1.25;controls.target.set(-19,0,0);camera.position.set(-19,19,20);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(48,31),new THREE.MeshBasicMaterial({visible:false}));ground.rotation.x=-Math.PI/2;scene.add(ground);
 const marker=new THREE.Mesh(new THREE.RingGeometry(.36,.48,32),new THREE.MeshBasicMaterial({color:'#f6bf48',side:THREE.DoubleSide}));marker.rotation.x=-Math.PI/2;marker.position.y=.06;scene.add(marker);
 container.append(renderer.domElement);container.classList.add('is-3d');window.quest3DActive=true;
 const toolbar=document.createElement('div');toolbar.className='camera-controls';toolbar.innerHTML='<button aria-label="Rotate camera left">↶</button><button aria-label="Rotate camera right">↷</button><button aria-label="Reset camera">⌂</button>';container.append(toolbar);
 const orbit=angle=>{const offset=camera.position.clone().sub(controls.target).applyAxisAngle(new THREE.Vector3(0,1,0),angle);camera.position.copy(controls.target).add(offset);controls.update()};toolbar.children[0].onclick=()=>orbit(.45);toolbar.children[1].onclick=()=>orbit(-.45);toolbar.children[2].onclick=()=>{camera.position.copy(controls.target).add(new THREE.Vector3(0,19,20));controls.update()};
 const map=document.createElement('canvas');map.className='quest-map';map.width=288;map.height=188;map.setAttribute('aria-label','Mini map: gold is you; cyan marks conversation stations');container.append(map);const mc=map.getContext('2d');
 const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();let down=null,pointers=new Set(),dragged=false,currentStage=-1,lastPlayer=null,wasConversation=false;
 renderer.domElement.addEventListener('pointerdown',e=>{pointers.add(e.pointerId);if(pointers.size>1)dragged=true;else{down={x:e.clientX,y:e.clientY};dragged=false}});
 renderer.domElement.addEventListener('pointermove',e=>{if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>7)dragged=true});
 renderer.domElement.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);down=null;dragged=true});
 renderer.domElement.addEventListener('pointerup',e=>{pointers.delete(e.pointerId);if(!down||dragged||bridge.snapshot().modal){down=null;return}down=null;const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);const hits=ray.intersectObjects(world.pickables,true);let tagged=null;if(hits.length){tagged=hits[0].object;while(tagged&&tagged.userData.stationIndex===undefined&&!tagged.userData.gate)tagged=tagged.parent;}
 const state=bridge.snapshot();let target,action=null;if(tagged){if(tagged.userData.gate){target={x:state.gate.x-95,y:state.gate.y};action='gate'}else{action=tagged.userData.stationIndex;const w=state.stations[action];target={x:w[5],y:w[6]+70};}}else{const floor=ray.intersectObject(ground)[0];if(!floor)return;target={x:floor.point.x*20+480,y:floor.point.z*20+310};}
 bridge.setPath(findPath(state.player,target,bridge.canWalk),action);
 });
 resize=()=>{const w=container.clientWidth,h=container.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false)};window.addEventListener('resize',resize);resize();
 const fallback=()=>{cancelAnimationFrame(frame);window.quest3DActive=false;mapHelp();container.classList.remove('is-3d');renderer.domElement.remove();toolbar.remove();map.remove();controls.dispose();window.removeEventListener('resize',resize);world?.dispose();renderer.dispose();};renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()},{once:true});
 function render(time){try{const state=bridge.snapshot();if(state.stage!==currentStage){world?.dispose();world=createQuestWorld({scene,stage:state.stage,stations:state.stations,gate:state.gate});currentStage=state.stage;lastPlayer=null;}const pos=new THREE.Vector3((state.player.x-480)/20,0,(state.player.y-310)/20);const follow=pos.clone();if(state.conversationFocus!==null&&state.conversationFocus!==undefined){const w=state.stations[state.conversationFocus];follow.set((w[5]-480)/20,0,(w[6]-310)/20+1.8);}else{follow.x=Math.max(-8,Math.min(8,follow.x));follow.z=Math.max(-3,Math.min(3,follow.z));}if(lastPlayer){const delta=follow.clone().sub(lastPlayer);controls.target.add(delta);camera.position.add(delta)}else{const delta=follow.clone().sub(controls.target);controls.target.add(delta);camera.position.add(delta)}lastPlayer=follow;const inConversation=state.conversationFocus!==null&&state.conversationFocus!==undefined;if(inConversation!==wasConversation){camera.position.copy(controls.target).add(inConversation?new THREE.Vector3(0,8,11):new THREE.Vector3(0,19,20));wasConversation=inConversation;resize();}controls.enabled=!state.modal;controls.update();bridge.setHeading(controls.getAzimuthalAngle());world.update(time/1000,state.player,state.moving,new Set(state.gems));marker.visible=!!state.target;if(state.target)marker.position.set((state.target.x-480)/20,.06,(state.target.y-310)/20);mc.clearRect(0,0,288,188);mc.strokeStyle='#729ba7';mc.strokeRect(10,20,268,158);state.stations.forEach((w,i)=>{mc.fillStyle=state.gems.includes(i)?'#9adeae':'#57d9e2';mc.beginPath();mc.arc(w[5]*.28+10,w[6]*.25+20,6,0,Math.PI*2);mc.fill();mc.fillStyle='#fff';mc.font='12px system-ui';mc.fillText(String(i+1),w[5]*.28+18,w[6]*.25+24)});mc.fillStyle='#f4bc55';mc.beginPath();mc.arc(state.player.x*.28+10,state.player.y*.25+20,6,0,Math.PI*2);mc.fill();mc.fillStyle='#eee';mc.font='13px system-ui';mc.fillText(state.stage?'CAMPUS':'INCHEON · 3D',14,15);renderer.render(scene,camera);frame=requestAnimationFrame(render)}catch(error){console.error('3D scene fallback',error);fallback();}}
 frame=requestAnimationFrame(render);
} catch(error) {console.warn('3D unavailable; using the airport map.',error);window.quest3DActive=false;mapHelp();renderer?.dispose();renderer?.domElement.remove();container.classList.remove('is-3d');}
