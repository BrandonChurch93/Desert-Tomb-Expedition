// Isolated art comparison: replay the recorded desktop inputs without issuing
// fresh key or mouse events. Both sculptures see the same torch at each tick.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {buildEscapeUnit} from '../../../src/world/escape/index';
import {ESCAPE_FALLEN_KING as anchor, ESCAPE_BUDGET as budget} from '../../../src/world/escape/spec';
import {WALKER_EYE_HEIGHT_M} from '../../../src/scene/carriedTorchByPlace';
import {buildTexturedBay} from 'fixture:room';
import config from '../../../config/showcase.json';
import {WalkSimulation} from '../../../src/walk/simulation';
import {liveNumbers} from '../../../src/walk/live-step';
import {buildLayoutColliders,floorHeightAt,areaIdAtPosition,resolveHorizontalCollision} from '../../../src/scenes/colliders';
import {bindDesktopControls} from '../../../src/ui/desktop-controls';
import {Frame,heldInput} from 'fixture:frame';
import {mountedCost} from 'fixture:mounted-cost';
import {verticalFovFromHorizontal} from 'fixture:desktop-fov';
import earlierGlb from '../gallery-belt-status231/fractured-king.glb';
import glb from './fractured-king.glb';
import {cheaperBlock,previousBlock,smallerMountedMaps,lip} from '../gallery-fracture-status227/rough-trial.js';

const check=(v,msg)=>{if(!v)throw Error(msg);}, scene=new T.Scene(),v=(...p)=>new T.Vector3(...p);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
renderer.setPixelRatio(1);renderer.setSize(960,540);document.body.appendChild(renderer.domElement);
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.16;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
renderer.debug.onShaderError=(gl,p,vs,fs)=>{throw Error([gl.getProgramInfoLog(p),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs)].join('\n'));};
scene.background=new T.Color(0x1e1b21);scene.fog=new T.FogExp2(0x31282a,.075);
const camera=new T.PerspectiveCamera(42,16/9,.035,65),down=v(0,-1,0),ray=new T.Raycaster(),centre=v(...anchor.centre);
const lamp=new T.SpotLight(0xffcd91,48,15,1.04,.74,2);lamp.castShadow=true;lamp.shadow.mapSize.set(1024,1024);
lamp.shadow.bias=-.00015;lamp.shadow.normalBias=.002;lamp.shadow.camera.near=.1;
const warm=new T.PointLight(0xffb570,28,12,2),cool=new T.PointLight(0xb7d2ea,7,9,2);
warm.position.copy(centre).add(v(2.4,2.1,1.7));cool.position.copy(centre).add(v(-2.5,2.2,-2.8));
const inspection=[lamp,warm,cool,new T.HemisphereLight(0xffe6ca,0x59607c,.64)];
scene.add(lamp.target,...inspection);
let floors,shown,blocks;
const n=liveNumbers(config),sim=new WalkSimulation(config.seed,n.tickHz),s=sim.state,w=s.walker;
// The old start was outside the actual floor. Only the test spawn moves;
// we do not move, enlarge or invent a paving face, or disable any obstacle.
const start={x:.30,z:-104.10,pitch:-.39};
start.yaw=Math.atan2(start.x-centre.x,start.z-centre.z);
const startY=floorHeightAt(start.x,start.z);
Object.assign(w,start,{y:startY,eyeY:startY+n.eyeHeightM});
s.areaId=areaIdAtPosition(w.x,w.z);check(s.areaId==='7','Seed is outside gallery');
s.mechanisms.scorpionDefeated=true;s.mechanisms.scorpionHitsTaken=s.mechanisms.scorpionHitsRequired;
s.tools.inventory.torch.location='off_hand';s.tools.inventory.torch.lit=true;
const block={colliders:buildLayoutColliders(),toolMeshes:new Map(),torchAsset:{light:null}};
const fallenCollider=block.colliders.find(c=>c.name===anchor.name);
check(fallenCollider?.escapeOnly&&fallenCollider.drawnYaw,'Missing fallen-king layout collider');
fallenCollider.active=true; // Isolate this obstacle without starting the escape countdown.
const spawn=resolveHorizontalCollision(w.x,w.y,w.z,n.bodyWidthM/2,n.eyeHeightM,block.colliders);
check(!spawn.collidedWith.length&&spawn.x===w.x&&spawn.z===w.z,'Starting body intersects a layout collider');
const frame=Object.assign(new Frame(),{scene,walkSim:sim,blockout:block,camera,config,clock:{advance(){}},
  sceneKind:'blockout',mode:'live',sessionRig:null,carriedTorchActive:true,mountedToolsInHands:false,
  handsMotionPhaseS:0,customCamera:null,readingTestCamera:null,activePhase3View:null,performerClip:null,
  desktopEncounter:{stepCreature(){},needsContact(){return false;}},syncBlockoutVisuals(){}});
const torch=frame.ensureCarriedTorchLight(),held=new Set(),events=[];let dx=0,dy=0;
torch.visible=false;
bindDesktopControls(renderer.domElement,window,held,{dismissNote(){},use(){events.push({type:'use',tick:s.tick});},
  drop(){events.push({type:'drop',tick:s.tick});},look(x,y){dx-=x*.0025;dy-=y*.0025;events.push({type:'drag',tick:s.tick,x,y});}});
for(const type of ['keydown','keyup'])window.addEventListener(type,e=>events.push({type,tick:s.tick,key:e.code,trusted:e.isTrusted}));
window.walkEvents=()=>events;
const cast=(x,z)=>{ray.set(v(x,2,z),down);const hit=ray.intersectObjects(floors,false)[0];
  check(hit&&hit.object.name==='arch_floor'&&Number.isInteger(hit.faceIndex)&&Number.isInteger(hit.instanceId),'Missing rendered paving');
  return hit;};
function contacts(mesh,name,first,count,indexed=false){
  mesh.updateWorldMatrix(true,false);const g=mesh.geometry,points=new Map(),faces=new Set(),instances=new Set();
  const bounds=new T.Box3();let min=Infinity,below=0;
  for(let i=first;i<first+count;i++){
    const vi=indexed&&g.index?g.index.getX(i):i;
    const p=v().fromBufferAttribute(g.attributes.position,vi).applyMatrix4(mesh.matrixWorld),k=p.toArray().map(x=>x.toFixed(7)).join(',');
    if(points.has(k))continue;const hit=cast(p.x,p.z),gap=p.y-hit.point.y;
    check(Number.isFinite(gap),'Nonfinite clearance');min=Math.min(min,gap);if(gap<-.00001)below++;
    points.set(k,{p,gap,floorY:hit.point.y,face:hit.faceIndex,instance:hit.instanceId});bounds.expandByPoint(p);faces.add(hit.faceIndex);instances.add(hit.instanceId);
  }
  const near=Array.from(points.values()).filter(o=>o.gap<.001&&o.gap>=-.001);
  let span=0;for(const a of near)for(const b of near)span=Math.max(span,Math.hypot(a.p.x-b.p.x,a.p.z-b.p.z));
  return {name,uniquePositions:points.size,minGapM:min,verticesBelow10um:below,contactsWithin1mm:near.length,supportSpanM:span,
    min:bounds.min.toArray(),max:bounds.max.toArray(),faces:[...faces],floorInstances:[...instances],
    witness:near.map(({p,gap,floorY,face,instance})=>({world:p.toArray(),gap,floorY,face,instance}))};
}
window.ready=(async()=>{
  floors=await buildTexturedBay(scene,renderer);scene.updateMatrixWorld(true);
  check(floors.length===1&&floors[0].isInstancedMesh&&floors[0].count===1,'Expected a single placed paving instance');
  const [pl,previous,gltf]=await Promise.all([fetch('/assets/gallery/architecture/placement.json').then(r=>r.json()),
    new GLTFLoader().parseAsync(earlierGlb.buffer,''),new GLTFLoader().parseAsync(glb.buffer,'')]);
  const unit=buildEscapeUnit({tier:'rough',initialProgress:.35,initialActive:true}),loaded=await unit.escapeReady;
  check(loaded.length===7,'Incomplete rough escape load');unit.group.updateMatrixWorld(true);
  const laid=unit.group.getObjectByName(anchor.id),tipping=unit.fallingKingMesh,hollow=unit.group.getObjectByName('escape_fallen_king_hollow');
  check(laid?.isMesh&&laid.visible&&laid.userData.heroAsset==='toppling_column'&&hollow&&!hollow.visible,'Not the installed fallen column');
  check(laid.position.distanceTo(centre)<1e-5&&Math.abs(T.MathUtils.radToDeg(laid.rotation.y)-anchor.turnYDeg)<.00001,'Layout mismatch');
  const fixed=[tipping.geometry.uuid,tipping.material.uuid,tipping.matrixWorld.toArray()];
  const candidate=gltf.scene.getObjectByProperty('isMesh',true),former=previous.scene.getObjectByProperty('isMesh',true),info=gltf.parser.json.meshes[0].extras;
  check(candidate&&!candidate.geometry.index&&info.parts.reduce((n,p)=>n+p.count,0)===candidate.geometry.attributes.position.count,'Invalid trial ranges');
  const before=mountedCost(unit.group),oldContacts=contacts(laid,'Installed column',0,laid.geometry.index?.count??laid.geometry.attributes.position.count,true);
  laid.geometry=former.geometry;laid.material=former.material;const earlier=mountedCost(unit.group),old=laid.clone(false);
  laid.geometry=candidate.geometry;laid.material=candidate.material;
  const statueOnly=mountedCost(unit.group),parts=info.parts.map(p=>contacts(laid,p.name,p.first,p.count));
  check(parts.length===6&&parts.every(p=>Math.abs(p.minGapM)<.00001&&p.verticesBelow10um===0&&p.contactsWithin1mm>0),'A reloaded piece misses the paving');
  const blockAsset=loaded.find(a=>a.spec.id==='falling_blocks'),stone=blockAsset.geometry;
  const blockTargets=['escape_falling_ceiling_chunks','escape_falling_rubble_blocks'].map(n=>unit.group.getObjectByName(n));
  check(blockTargets.every((o,i)=>o.isInstancedMesh&&o.count===[12,24][i]&&o.geometry===stone&&o.material===blockAsset.material),'Missing mounted rubble');
  const matrices=blockTargets.map(o=>new Float32Array(o.instanceMatrix.array));
  const [unprotected,simplified]=await Promise.all([previousBlock(stone),cheaperBlock(stone)]);for(const target of blockTargets)target.geometry=simplified.geometry;
  const geometryOnly=mountedCost(unit.group),maps=await smallerMountedMaps(loaded);
  // Both trials use exactly the same protected, reduced stone and textures.
  laid.geometry=former.geometry;laid.material=former.material;
  for(const target of blockTargets)target.geometry=simplified.geometry;
  const previousFull=mountedCost(unit.group);
  laid.geometry=candidate.geometry;laid.material=candidate.material;
  for(const target of blockTargets)target.geometry=simplified.geometry;
  const after=mountedCost(unit.group);
  check(blockTargets.every((o,i)=>matrices[i].every((v,k)=>v===o.instanceMatrix.array[k])),'Instance poses changed');
  const hiddenParts=[];hollow.traverse(o=>{if(o.isMesh)hiddenParts.push(o.name);});
  check(JSON.stringify(fixed)===JSON.stringify([tipping.geometry.uuid,tipping.material.uuid,tipping.matrixWorld.toArray()])&&!hollow.visible,'A control changed');
  const newer=laid.clone(false);shown=[old,newer];
  for(let i=0;i<2;i++){const m=shown[i];m.matrix.copy(laid.matrixWorld);m.matrix.decompose(m.position,m.quaternion,m.scale);
    m.castShadow=m.receiveShadow=true;m.visible=i===0;scene.add(m);}
  // An isolated specimen of the mounted rubble, not another placed object in the game.
  blocks=[stone,unprotected.geometry,simplified.geometry].map(g=>new T.Mesh(g,blockAsset.material));
  const floorY=cast(centre.x,centre.z).point.y;
  for(const m of blocks){m.position.set(centre.x,floorY-stone.boundingBox.min.y,centre.z);m.rotation.y=.62;
    m.castShadow=m.receiveShadow=true;m.visible=false;scene.add(m);}
  const env=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer);
  scene.environment=pm.fromScene(env,.04).texture;scene.environmentIntensity=.37;env.dispose();pm.dispose();
  scene.updateMatrixWorld(true);
  return {progress:.35,eyeHeightM:WALKER_EYE_HEIGHT_M,layout:{centre:anchor.centre,yaw:anchor.turnYDeg,designSize:anchor.size},
    placement:pl.placements.filter(p=>p.part==='floor'||p.id==='Plinth, left 8'||p.id==='Plinth, right 8'),
    mountedIds:loaded.map(a=>a.spec.id),floorTriangles:floors[0].geometry.index.count/3,budget,before,earlierStatueOnly:earlier,statueOnly,geometryOnly,previousFull,after,
    info,oldContacts,parts,hiddenParts,maps,block:simplified.record,previousBlock:unprotected.record,unchangedInstanceTransforms:true,unchangedTippingGeometryAndPose:true,
    walkSeed:{seed:config.seed,start:{...start,eyeY:w.eyeY},area:s.areaId,torch:'seeded, lit, off hand; engine camera-relative light, no hand prop',
      tickHz:n.tickHz,walkMps:n.walkSpeedMps,colliders:block.colliders.length,spawnContacts:spawn.collidedWith,fallenCollider:fallenCollider.id,scorpion:'seeded defeated'},
    scope:'One gallery bay and a static fallen sculpture. Escape progress fixed at .35 for accounting. Full rough group counted without culling, RGBA8 base levels only. No camp, pickup, escape timer, wall fire, hands, other kings, moving debris or headset.'};
})();
function view(t,detail){
  const u=t*t*(3-2*t);
  const eye=detail?[-.50,-1.78]:[-.61-1.34*u,-3.04+1.02*u],ground=cast(centre.x+eye[0],centre.z+eye[1]).point.y;
  camera.position.set(centre.x+eye[0],ground+WALKER_EYE_HEIGHT_M,centre.z+eye[1]);
  const aim=centre.clone().add(detail?v(.06,-.18,.02):v(-.08-.12*u,-.10,.01));camera.lookAt(aim);
  camera.fov=detail?44:49+3*u;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  lamp.position.copy(centre).add(v(-1.35+.66*u,2.15+.12*u,-2.15-.13*u));lamp.target.position.copy(centre);
  return {eye:camera.position.toArray(),height:camera.position.y-ground,aim:aim.toArray(),fov:camera.fov,lamp:lamp.position.toArray()};
}
function draw(id,isRubble=false){shown.forEach((m,i)=>m.visible=!isRubble&&i===id);blocks.forEach((m,i)=>m.visible=isRubble&&i===id);renderer.render(scene,camera);}
const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d',{alpha:false,willReadFrequently:true});
function changedPixels(width,height,left,right){
  const a=ctx.getImageData(left*width,0,width,height).data,b=ctx.getImageData(right*width,0,width,height).data;
  let changed=0;for(let i=0;i<a.length;i+=4)if(Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>4)changed++;
  return changed;
}
window.still=mode=>{
  check(['wide','detail','rubble'].includes(mode),'Unknown still');const rubble=mode==='rubble',detail=mode==='detail';
  const ctrl=view(.52,detail||rubble);
  if(detail||rubble){
    // Centre the inspection on the exposed upper waist, close to the gap. Only this
    // inspection lens changes: the replay uses the recorded desktop projection.
    const aim=rubble?blocks[0].localToWorld(v(...lip)):shown[0].localToWorld(v(.025,-.065,.025));
    camera.lookAt(aim);camera.fov=rubble?23:20;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    ctrl.aim=aim.toArray();ctrl.fov=camera.fov;
  }
  const width=rubble?640:960,height=rubble?360:540,count=rubble?3:2;renderer.setSize(width,height,false);
  sheet.width=count*width;sheet.height=height;const states=[];
  for(let i=0;i<count;i++){draw(i,rubble);ctx.drawImage(renderer.domElement,i*width,0);
    states.push({matrix:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray(),
      lights:inspection.map(l=>[l.visible,l.intensity,...l.position.toArray()]),environment:scene.environmentIntensity});}
  return {data:sheet.toDataURL('image/jpeg',.97),controls:ctrl,states,
    changed:states.slice(1).map((_,i)=>changedPixels(width,height,i,i+1))};};
let walking=false;
window.beginWalk=()=>{
  check(!walking,'One approach per simulation');
  const radius=n.bodyWidthM/2, samples=[];
  // Four corners enclosing the circular footprint plus its centre. Each ray
  // must hit a real triangle of the placed floor, not the analytic walk plane.
  for(const [ox,oz] of [[0,0],[-radius,-radius],[-radius,radius],[radius,-radius],[radius,radius]]){
    const h=cast(start.x+ox,start.z+oz);
    check(Math.abs(h.point.y-startY)<1e-5,'Paving and walk floor disagree');
    samples.push({point:h.point.toArray(),face:h.faceIndex,instance:h.instanceId,mesh:h.object.name});
  }
  const preflight=[];for(let i=0;i<=30;i++){
    const d=i*.05,x=start.x-Math.sin(start.yaw)*d,z=start.z-Math.cos(start.yaw)*d,hit=cast(x,z);
    const body=resolveHorizontalCollision(x,startY,z,radius,n.eyeHeightM,block.colliders);
    check(!body.collidedWith.length&&body.x===x&&body.z===z,'Obstructed approach at '+d+' m');
    preflight.push({distance:d,point:hit.point.toArray(),face:hit.faceIndex,instance:hit.instanceId});
  }
  walking=true;inspection.forEach(l=>l.visible=false);scene.environment=null;scene.environmentIntensity=0;
  camera.fov=verticalFovFromHorizontal(config.formats.captureFovDegrees,camera.aspect);camera.updateProjectionMatrix();renderer.setSize(640,360,false);
  sheet.width=1280;sheet.height=360;
  return {footprint:samples,route:preflight,bodyRadiusM:radius,spawnContacts:spawn.collidedWith};
};
frame.drawBlockoutFrame=()=>{
  frame.placeBlockoutCamera();const h=cast(w.x,w.z),height=camera.position.y-h.point.y;
  const body=resolveHorizontalCollision(w.x,w.y,w.z,n.bodyWidthM/2,n.eyeHeightM,block.colliders);
  check(!body.collidedWith.length&&body.x===w.x&&body.z===w.z,'Player inside obstacle during approach');
  check(walking&&frame.ordinaryDesktop()&&Math.abs(height-n.eyeHeightM)<1e-5,'Wrong desktop eye');
  check(torch.visible&&torch.intensity>0&&inspection.every(l=>!l.visible)&&!scene.environment,'Not torch only');
  const a=camera.matrixWorld.toArray(),p=camera.projectionMatrix.toArray(),t=torch.position.toArray(),intensity=torch.intensity;
  const lights=[];scene.traverseVisible(o=>{if(o.isLight&&o.intensity>0)lights.push(o.name);});
  check(lights.length===1&&lights[0]===torch.name,'Unexpected light in walk');
  for(let i=0;i<2;i++){draw(i);ctx.drawImage(renderer.domElement,i*640,0);
    check(camera.matrixWorld.toArray().every((x,k)=>x===a[k])&&camera.projectionMatrix.toArray().every((x,k)=>x===p[k])&&torch.position.toArray().every((x,k)=>x===t[k])&&torch.intensity===intensity,'Unmatched halves');}
  return {eye:camera.position.toArray(),height,face:h.faceIndex,instance:h.instanceId,yaw:w.yaw,pitch:w.pitch,
    torch:t,candela:intensity,lights,fov:camera.fov,matchedPose:true,fallenColliderActive:fallenCollider.active,
    changed:changedPixels(640,360,0,1),area:s.areaId,setbacks:s.danger.setBackCount,tick:s.tick,targetNdc:centre.clone().project(camera).toArray()};
};
window.replayFrame=({ticks,input})=>{
  check(events.length===0&&Number.isInteger(ticks)&&ticks>=0,'Unexpected live input or invalid replay tick');
  frame.stepBlockoutLive(input,ticks);
  const state=frame.drawDesktopLive(false);return {data:sheet.toDataURL('image/jpeg',.95),input,...state};
};
window.walkStill=()=>{check(walking,'Not a held walk pose');renderer.setSize(960,540,false);
  sheet.width=1920;sheet.height=540;
  const state=()=>[...camera.matrixWorld.elements,...camera.projectionMatrix.elements,...torch.position.toArray(),torch.intensity,s.tick];
  const states=[];for(let i=0;i<2;i++){draw(i);ctx.drawImage(renderer.domElement,960*i,0);states.push(state());}
  check(states[0].every((v,k)=>v===states[1][k]),'Held pose changed between pictures');
  const changed=changedPixels(960,540,0,1);check(changed>0,'Identical held poses');
  return {data:sheet.toDataURL('image/jpeg',.97),eye:camera.position.toArray(),tick:s.tick,states,changed};};
