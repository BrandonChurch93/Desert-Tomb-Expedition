import * as T from 'three';
import config from '../../../config/showcase.json';
import {ESCAPE_HERO_SPECS,loadEscapeHeroAsset,applyEscapeHeroAsset} from '../../../src/world/escape/heroLoader';
import {ESCAPE_SAND_CONES} from '../../../src/world/escape/spec';
import {setEscapeSandGrowth} from '../../../src/world/escape/sandGrowth';
import {WalkSimulation} from '../../../src/walk/simulation';
import {liveNumbers} from '../../../src/walk/live-step';
import {buildLayoutColliders,floorHeightAt,areaIdAtPosition} from '../../../src/scenes/colliders';
import {bindDesktopControls} from '../../../src/ui/desktop-controls';
import {Frame,heldInput} from 'fixture:frame';
import {buildTexturedBay} from 'fixture:room';
import {loadEighthLeft} from 'fixture:eighth-left';
import {shapeGalleryDrifts as previousShape} from 'fixture:previous-ridge';

const check=(condition,why)=>{if(!condition)throw Error(why);};
const seed=1922, progress=.48, n=liveNumbers(config);
const scene=new T.Scene(), cam=new T.PerspectiveCamera(config.formats.captureFovDegrees,16/9,.05,60);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
renderer.setPixelRatio(1);renderer.setSize(960,540);document.body.appendChild(renderer.domElement);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
renderer.debug.onShaderError=(gl,p,v,f)=>{throw Error([gl.getProgramInfoLog(p),gl.getShaderInfoLog(v),gl.getShaderInfoLog(f)].join('\n'));};
scene.background=new T.Color(0x181620);scene.fog=new T.FogExp2(0x282127,.055);
const c=ESCAPE_SAND_CONES[0],floor=c.centre[1]-c.size[1]/2;
const key=new T.SpotLight(0xffcb90,45,17,1.08,.8,2);
key.position.set(-3.55,floor+2.4,-96.25);key.target.position.set(-1.55,floor+.44,-95.02);
key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.00035;key.shadow.normalBias=.012;
const back=new T.PointLight(0xffb774,26,15,2);back.position.set(2.7,floor+2.7,-88);
const fill=new T.PointLight(0xb7cce6,7,10,2);fill.position.set(.8,floor+2.1,-97.9);
const sky=new T.HemisphereLight(0xffe5c9,0x576079,.72), inspection=[key,back,fill,sky];
scene.add(key,key.target,back,fill,sky);

const sim=new WalkSimulation(seed,n.tickHz),s=sim.state,w=s.walker;
const start={x:.04,z:-92.32},startY=floorHeightAt(start.x,start.z);
Object.assign(w,{...start,y:startY,eyeY:startY+n.eyeHeightM,yaw:0,pitch:-.36});
s.areaId=areaIdAtPosition(w.x,w.z);check(s.areaId==='7','Start outside gallery');
// Inspect the deposits after placement, not the camp pickup, timed flood or encounter.
s.mechanisms.scorpionDefeated=true;s.mechanisms.scorpionHitsTaken=s.mechanisms.scorpionHitsRequired;
const inv=s.tools.inventory.torch;inv.location='off_hand';inv.lit=true;
const block={colliders:buildLayoutColliders(),toolMeshes:new Map(),torchAsset:{light:null}};
const frame=Object.assign(new Frame(),{scene,walkSim:sim,blockout:block,camera:cam,config,clock:{advance(){}},
  sceneKind:'blockout',mode:'live',sessionRig:null,carriedTorchActive:true,mountedToolsInHands:false,
  handsMotionPhaseS:0,customCamera:null,readingTestCamera:null,activePhase3View:null,performerClip:null,
  desktopEncounter:{stepCreature(){},needsContact(){return false;}},syncBlockoutVisuals(){}});
const torch=frame.ensureCarriedTorchLight(),held=new Set(),events=[];
let dx=0,dy=0,tiles=[],king,drifts;
const vec=new T.Vector3();
bindDesktopControls(renderer.domElement,window,held,{dismissNote(){},use(){events.push({type:'use',tick:s.tick});},
  drop(){events.push({type:'drop',tick:s.tick});},look(x,y){dx-=x*.0025;dy-=y*.0025;events.push({type:'drag',tick:s.tick,x,y});}});
for(const type of ['keydown','keyup'])window.addEventListener(type,e=>events.push({type,tick:s.tick,key:e.code,trusted:e.isTrusted}));
function groundAt(x,z){
  const hit=new T.Raycaster(new T.Vector3(x,floor+2,z),new T.Vector3(0,-1,0)).intersectObjects(tiles,false)[0];
  check(hit&&hit.object.name==='arch_floor'&&Number.isInteger(hit.instanceId),'No rendered paving instance under eye');
  return {point:hit.point.toArray(),instance:hit.instanceId,face:hit.faceIndex};
}
function profile(mesh){
  const g=mesh.geometry,p=g.attributes.position,depth=g.attributes.galleryDepth;
  const ids=Array.from({length:p.count},(_,i)=>i).filter(i=>Math.abs(p.getZ(i)-c.centre[2])<1.8);
  const ring=ids.filter(i=>depth.getX(i)>.78&&depth.getX(i)<.87),tip=ids.filter(i=>depth.getX(i)>.99);
  check(ring.length===22&&tip.length===1,'Unexpected first mound mesh');
  const apex=mesh.getVertexPosition(tip[0],vec).y-floor;
  const gaps=ring.map(i=>apex-(mesh.getVertexPosition(i,vec).y-floor));
  return {apexM:apex,upperRingVertices:ring.length,ringGapMinM:Math.min(...gaps),ringGapMaxM:Math.max(...gaps)};
}
window.ready=(async()=>{
  const [a,paving,selected]=await Promise.all([loadEscapeHeroAsset(ESCAPE_HERO_SPECS.find(q=>q.id==='sand_mounds')),
    buildTexturedBay(scene,renderer),loadEighthLeft()]);
  tiles=paving;king=selected;
  const old=new T.Mesh(a.geometry.clone());previousShape(old.geometry);setEscapeSandGrowth(old,progress);
  const revised=new T.Mesh();revised.userData.escapeSandGrowth=progress;
  applyEscapeHeroAsset({sandConesMesh:revised},a);old.material=revised.material;
  drifts={before:old,after:revised};
  for(const mesh of Object.values(drifts)){mesh.visible=false;mesh.receiveShadow=mesh.castShadow=true;scene.add(mesh);}
  king.setLitTorches(Array(16).fill(false),0);scene.add(king.root);scene.updateMatrixWorld(true);
  const tagged=[];king.root.traverse(o=>{if(o.isMesh)tagged.push(o.userData);});
  check(tagged.length&&tagged.every(q=>q.kingId==='king4_left8'&&q.sourceKingId==='king4'&&q.slot==='left_8'),'Wrong statue instance');
  const box=new T.Box3().setFromObject(king.root);
  check(Math.abs(king.root.position.z+99.9)<.1&&!box.isEmpty(),'Wrong eighth-bay location');
  return {seed,tickHz:n.tickHz,walkMps:n.walkSpeedMps,eyeHeightM:n.eyeHeightM,growth:progress,
    castleSlot:king.spec.slot,kingId:king.spec.id,sourceId:tagged[0].sourceKingId,kingOrigin:king.root.position.toArray(),
    kingBounds:{min:box.min.toArray(),max:box.max.toArray()},ground:groundAt(w.x,w.z),
    profiles:{before:profile(old),after:profile(revised)},start:{x:w.x,y:w.eyeY,z:w.z,yaw:w.yaw,pitch:w.pitch}};
})();
function checkProgram(material){
  const gl=renderer.getContext(),p=renderer.properties.get(material).currentProgram?.program;
  check(p&&gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost(),'Inactive material or lost WebGL context');
}
window.pair=async()=>{
  await window.ready;
  const ground=groundAt(-2.38,-92.40);
  cam.position.set(-2.38,ground.point[1]+n.eyeHeightM,-92.40);cam.fov=36;cam.updateProjectionMatrix();
  cam.lookAt(-1.55,floor+.44,-95.02);cam.updateMatrixWorld(true);
  torch.visible=false;king.root.visible=false;inspection.forEach(l=>l.visible=true);
  const canvas=document.createElement('canvas');canvas.width=1920;canvas.height=540;
  const ctx=canvas.getContext('2d',{willReadFrequently:true}),records=[];
  for(const [j,version] of ['before','after'].entries()){
    for(const [k,o] of Object.entries(drifts))o.visible=k===version;
    renderer.render(scene,cam);checkProgram(drifts[version].material);
    ctx.drawImage(renderer.domElement,j*960,0);records.push({version,eye:cam.position.toArray(),matrix:cam.matrixWorld.toArray(),fov:cam.fov});
  }
  const a=ctx.getImageData(0,0,960,540).data,b=ctx.getImageData(960,0,960,540).data;
  let changed=0,gt2=0;for(let i=0;i<a.length;i+=4){const delta=Math.max(...[0,1,2].map(c=>Math.abs(a[i+c]-b[i+c])));if(delta)changed++;if(delta>2)gt2++;}
  check(gt2>30,'No visible difference between control and revision');
  king.root.visible=true;inspection.forEach(l=>l.visible=false);
  cam.fov=config.formats.captureFovDegrees;cam.updateProjectionMatrix();
  // CSS dimensions stay at the desktop input viewport even when the movie uses fewer pixels.
  renderer.setSize(768,432,false);
  return {jpeg:canvas.toDataURL('image/jpeg',.96),records,changed,deltaOver2:gt2,
    lights:inspection.map(l=>({type:l.type,position:l.position.toArray(),intensity:l.intensity})),ground};
};
frame.drawBlockoutFrame=()=>{
  frame.placeBlockoutCamera();scene.updateMatrixWorld(true);renderer.render(scene,cam);checkProgram(drifts.after.material);
  const g=groundAt(w.x,w.z),height=cam.position.y-g.point[1];
  check(frame.ordinaryDesktop()&&Math.abs(height-n.eyeHeightM)<.02,'Camera is not the desktop walker on paving');
  check(torch.visible&&torch.intensity>0&&inspection.every(l=>!l.visible),'Inspection lighting leaked into walk');
  return {tick:s.tick,eye:cam.position.toArray(),yaw:w.yaw,pitch:w.pitch,ground:g,height,torch:torch.position.toArray(),
    candela:torch.intensity,torchRange:torch.distance,area:s.areaId,setbacks:s.danger.setBackCount,
    kingNdc:vec.fromArray(king.spec.captureCenter).project(cam).toArray()};
};
window.walkFrame=ticks=>{
  const input={...heldInput(held),yawDelta:dx,pitchDelta:dy};dx=dy=0;
  frame.stepBlockoutLive(input,ticks);const state=frame.drawDesktopLive(false);
  return {jpeg:renderer.domElement.toDataURL('image/jpeg',.94),input,...state};
};
window.walkEvents=()=>events;
window.render_game_to_text=()=>JSON.stringify({area:s.areaId,eye:[w.x,w.eyeY,w.z],yaw:w.yaw,pitch:w.pitch,tick:s.tick});
