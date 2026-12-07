import * as T from 'three';
import config from '../../../config/showcase.json';
import {WalkSimulation} from '../../../src/walk/simulation';
import {liveNumbers} from '../../../src/walk/live-step';
import {DesktopEncounter} from '../../../src/walk/desktopEncounter';
import {buildLayoutColliders,floorHeightAt,areaIdAtPosition} from '../../../src/scenes/colliders';
import {dropTool} from '../../../src/hands/tools';
import {bindDesktopControls} from '../../../src/ui/desktop-controls';
import {buildExplorerHandsPair,buildPryBar,buildPitchTorch} from '../../../src/hands/models';
import {HandsMaterialLibrary} from '../../../src/hands/textures';
import {HERO_TOOL_SPECS,loadHeroTool,upgradeToolRootWithHero} from '../../../src/hands/heroLoader';
import {ScorpionRig} from '../../../src/creatures/scorpion';
import {withDesktopPrybar} from '../../../src/hands/desktopPrybar';
import {Frame,Tools,heldInput} from 'fixture:frame';
import {buildTexturedBay} from 'fixture:room';

// Reuse the exact staged bay and clock for later material-only comparisons.
export {scorpion, renderer};

const must=(ok,why)=>{if(!ok)throw Error(why);};
const sim=new WalkSimulation(1922,60), s=sim.state, n=liveNumbers(config), w=s.walker, m=s.mechanisms;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(config.formats.captureFovDegrees,16/9,.05,60);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
renderer.setPixelRatio(1);renderer.setSize(960,540);document.body.appendChild(renderer.domElement);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
renderer.debug.onShaderError=()=>{throw Error('Shader compilation or linking failed');};
scene.background=new T.Color(0x181620);scene.fog=new T.FogExp2(0x282127,.055);
const x=-.35,z=-95.15,floor=floorHeightAt(x,z);
Object.assign(w,{x,y:floor,eyeY:floor+n.eyeHeightM,z,yaw:.24,pitch:-.46});
s.areaId=areaIdAtPosition(x,z);must(s.areaId==='7','Not in the gallery');
dropTool(s.tools,'prybar',[-.7,floor+.08,z-1.65]);
const opts={seed:1922,materials:new HandsMaterialLibrary(1922)};
const pair=buildExplorerHandsPair(opts), bar=buildPryBar(opts).root, torch=buildPitchTorch(opts), world=new T.Group();
world.name='hands-tools';world.add(bar);scene.add(world,pair.root);pair.root.visible=false;
const scorpion=new ScorpionRig(1922,60);scene.add(scorpion.root);
const key=new T.SpotLight(0xffc68a,69,18,1.03,.82,2);key.position.set(-3,floor+2.8,-94.65);
key.target.position.set(.12,floor+.25,-97.7);key.castShadow=true;key.shadow.bias=-.00035;key.shadow.normalBias=.012;key.shadow.mapSize.set(1024,1024);
const fill=new T.PointLight(0xffc798,18,11,2);fill.position.set(1.2,floor+2.2,-94.1);
const rim=new T.PointLight(0xffba72,16,9,2);rim.position.set(.6,floor+1.8,-100.3);
const hemisphere=new T.HemisphereLight(0xffdec4,0x586179,.62), inspection=[key,fill,rim,hemisphere];
scene.add(key,key.target,fill,rim,hemisphere);
const block=Object.assign(new Tools(),{handsPair:pair,torchAsset:torch,toolMeshes:new Map([['prybar',bar]]),toolsGroup:world,colliders:buildLayoutColliders(),simTimeS:0,scorpionRig:scorpion});
const frame=Object.assign(new Frame(),{scene,walkSim:sim,blockout:block,camera,config,clock:{advance(){}},sceneKind:'blockout',mode:'live',desktopEncounter:new DesktopEncounter(),
  sessionRig:null,carriedTorchActive:false,mountedToolsInHands:false,handsMotionPhaseS:0,customCamera:null,readingTestCamera:null,activePhase3View:null,performerClip:null});
frame.syncBlockoutVisuals=()=>{block.simTimeS=s.elapsedSeconds;block.syncTools(s.tools);};
frame.ensureCarriedTorchLight();
let dx=0,dy=0,via='click';const held=new Set(),actions=[];
const sync=(ticks=0)=>{frame.stepBlockoutLive({...heldInput(held),yawDelta:dx,pitchDelta:dy},ticks);dx=dy=0;};
window.addEventListener('keydown',e=>{via=e.code==='KeyE'?'E':'Q';},true);
renderer.domElement.addEventListener('click',()=>{via='click';},true);
function interact(input,fn){const before=m.scorpionHitsTaken,result=fn();actions.push({input,tick:s.tick,...result,hitDelta:m.scorpionHitsTaken-before,hits:m.scorpionHitsTaken});}
bindDesktopControls(renderer.domElement,window,held,{dismissNote(){},look(a,b){dx-=a*.0025;dy-=b*.0025;},
  use(){interact(via,()=>frame.interactBlockout());},drop(){interact('Q',()=>frame.dropHeldBlockout());}});
const partVisible=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true;};
function transforms(o){return [o.parent?.uuid,o.visible,o.position.toArray(),o.rotation.toArray(),o.scale.toArray()];}
function saved(){const bones=[];pair.right.root.traverse(o=>{if(o.isBone)bones.push(o.quaternion.toArray());});
  return JSON.stringify([transforms(pair.root),transforms(pair.left.root),transforms(pair.right.root),transforms(bar),pair.right.grip,
    pair.right.root.getObjectByName('explorer_cuff_canvas_right')?.geometry.uuid,bones,frame.mountedToolsInHands,frame.sessionRig?.uuid]);}
// Measure the loaded skin in its rendered pose; a raw bind-space bounding box is not a sleeve test.
window.measureReach=(age)=>{
  frame.placeBlockoutCamera();
  const cloth=pair.right.root.getObjectByName('explorer_cuff_canvas_right'), fitted=cloth.geometry, before=saved();
  must(cloth.isSkinnedMesh,'Expected the loaded, skinned canvas');
  const lower=cloth.skeleton.bones.findIndex(b=>b.name==='lowerarm_r'), src=fitted.attributes.position;
  must(lower>=0 && src.count>0,'Missing lowerarm_r weights');
  const rearZ=Math.max(...Array.from({length:src.count},(_,i)=>src.getZ(i)));
  const measured=withDesktopPrybar(camera,pair,bar,()=>{
    scene.updateMatrixWorld(true); cloth.skeleton.update();
    const panel=cloth.geometry, ids=panel.attributes.skinIndex, weights=panel.attributes.skinWeight;
    const v=new T.Vector3(),v0=new T.Vector3(),p=new T.Vector3(), rear=[],priorRear=[];
    let cuffDelta=0,locked=0,weighted=0,barDelta=0;
    const gripMatrix=bar.matrixWorld.clone();
    function cameraVertex(geometry,i,target){cloth.geometry=geometry;cloth.getVertexPosition(i,target);
      return target.applyMatrix4(cloth.matrixWorld).applyMatrix4(camera.matrixWorldInverse);}
    function screen(point){p.copy(point).applyMatrix4(camera.projectionMatrix);return {eye:point.toArray(),
      ndc:p.toArray(),onScreen:point.z<=-camera.near && Math.abs(p.x)<=1 && Math.abs(p.y)<=1 && p.z<=1};}
    try {
      for(let i=0;i<src.count;i++){
        const use=[0,1,2,3].some(k=>ids.getComponent(i,k)===lower && weights.getComponent(i,k)>0);
        if(!use)continue; weighted++;cameraVertex(fitted,i,v0);cameraVertex(panel,i,v);
        if(src.getZ(i)<=.150001){locked++;cuffDelta=Math.max(cuffDelta,v.distanceTo(v0));}
        if(src.getZ(i)>=rearZ-.002){rear.push(screen(v));priorRear.push(screen(v0));}
      }
      for(let i=0;i<16;i++)barDelta=Math.max(barDelta,Math.abs(bar.matrixWorld.elements[i]-gripMatrix.elements[i]));
    } finally {cloth.geometry=panel;}
    must(weighted && locked && rear.length && cuffDelta<1e-8 && barDelta<1e-9 && pair.right.grip==='prybar','Loaded sleeve changed cuff or grip');
    return {age,bone:'lowerarm_r',weightedVertices:weighted,lockedCuffVertices:locked,maximumSkinnedCuffDeltaM:cuffDelta,
      rearRingVertices:rear.length,oldRearVisible:priorRear.filter(p=>p.onScreen).length,newRearVisible:rear.filter(p=>p.onScreen).length,
      oldRear:priorRear,newRear:rear,cameraLocalBar:camera.worldToLocal(bar.getWorldPosition(new T.Vector3())).toArray(),barDelta};
  },age);
  must(saved()===before,'Reach measurement did not restore the rig');
  const film=Object.assign(Object.create(frame),{mountedToolsInHands:true}), xr=Object.assign(Object.create(frame),{sessionRig:new T.Group()});
  must(!film.desktopBar()&&!xr.desktopBar()&&cloth.geometry===fitted,'Desktop geometry leaked into a film/XR draw');
  return {...measured,originalRigRestored:true,filmAndXRExcludeDesktop:true};
};
let paving=[];
function floorContact(){
  if(s.tools.inventory.prybar.location!=='ground')return null;
  scene.updateMatrixWorld(true);
  const v=new T.Vector3(),lo=new T.Vector3(0,Infinity,0);
  bar.traverseVisible(o=>{
    if(!o.isMesh||!o.userData.heroTool)return;
    const p=o.geometry.attributes.position;
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(v.y<lo.y)lo.copy(v);}
  });
  must(Number.isFinite(lo.y),'No detailed prop vertex');
  const hit=new T.Raycaster(lo.clone().add(new T.Vector3(0,.5,0)),new T.Vector3(0,-1,0)).intersectObjects(paving,false)[0];
  must(hit&&hit.faceIndex!=null,'No rendered paving face below the lowest vertex');
  return {lowest:lo.toArray(),pavingPoint:hit.point.toArray(),pavingMesh:hit.object.name||hit.object.type,face:hit.faceIndex,instance:hit.instanceId??null,clearanceM:lo.y-hit.point.y};
}
const state=()=>({tick:s.tick,walker:[w.x,w.y,w.z],yaw:w.yaw,pitch:w.pitch,hits:m.scorpionHitsTaken,required:m.scorpionHitsRequired,
  area:s.areaId,defeated:m.scorpionDefeated,creature:scorpion.getStateSummary(),swingAge:Number.isFinite(frame.desktopEncounter.age(s))?frame.desktopEncounter.age(s):null,
  inventory:s.tools.inventory.prybar.location,actions:actions.length,stateId:s.stateId,
  contacts:s.events.filter(e=>e.detail?.startsWith('Desktop pry bar:')).map(e=>({tick:e.tick,detail:e.detail}))});
window.tick=ticks=>{sync(ticks);return state();};
window.ready=(async()=>{
  const [tiles,model,creature]=await Promise.all([buildTexturedBay(scene,renderer),loadHeroTool(HERO_TOOL_SPECS.find(a=>a.id==='prybar')),scorpion.heroReady,pair.handsReady]);
  upgradeToolRootWithHero(bar,model);
  paving=tiles;
  must(model.root.parent===bar && creature?.swappedMeshes>0,'The prop or creature used fallback geometry');
  for(const side of ['left','right'])must(pair[side].root.getObjectByName('mpfb_hand_root_'+side),'Fallback hand: '+side);
  scene.updateMatrixWorld(true);
  const hit=new T.Raycaster(new T.Vector3(x,floor+1,z),new T.Vector3(0,-1,0)).intersectObjects(tiles,false)[0];
  must(hit&&Math.abs(hit.point.y-floor)<.02,'Layout/paving mismatch');
  sync(1);must(m.scorpionEmerged,'No live gallery emergence'); sync(320);
  return {seed:1922,tickHz:n.tickHz,eyeHeightM:n.eyeHeightM,layoutFloor:floor,paving:hit.point.y,
    prop:model.root.name,rightHand:'mpfb_hand_root_right',creatureMeshes:creature.swappedMeshes,scorpionPosition:m.scorpionPosition.slice(),
    inspectionLights:'Fixed warm key, fill, rim and hemisphere for matched geometry checks. Approach isolates the normal camera-relative torch light; no staged camp pickup or film mounts.'};
})();
window.frame=async(stage,makeImage=true,lighting='inspection')=>{
  await window.ready;sync(0);
  const orig=saved(),inventory=JSON.stringify(s.tools.inventory.prybar),carried=s.tools.inventory.prybar.location==='main_hand';
  inspection.forEach(l=>l.visible=lighting==='inspection');
  frame.carriedTorchActive=lighting==='carried';
  frame.drawBlockoutFrame=()=>{
    // The ordinary blockout sampler places the same camera again inside its draw.
    frame.placeBlockoutCamera();scene.updateMatrixWorld(true);
    must(bar.parent===(carried?pair.right.toolMount:world),'Incorrect actual prop parent: '+stage);
    must(partVisible(bar),'Bar not visible: '+stage);
    must(partVisible(pair.right.root)===carried && !partVisible(pair.left.root),'Incorrect hand visibility: '+stage);
    if(carried){must(pair.right.grip==='prybar','Incorrect grip');must(camera.position.distanceTo(pair.root.position)<1e-9&&camera.quaternion.angleTo(pair.root.quaternion)<1e-6,'Hands not camera-relative');}
    const camLocal=camera.worldToLocal(bar.getWorldPosition(new T.Vector3())).toArray();
    const projected=bar.getWorldPosition(new T.Vector3()).project(camera).toArray();
    must(projected.every(Number.isFinite),'Non-finite prop projection: '+stage);
    if(carried)must(projected.slice(0,2).every(v=>Math.abs(v)<1),'Held grip off screen: '+stage);
    const lights=[];scene.traverseVisible(o=>{if(o.isLight && o.intensity>0)lights.push(o.name||o.type);});
    if(lighting==='carried')must(lights.length===1 && lights[0]==='phase3_carried_torch_light','Torch isolation failed: '+lights);
    if(lighting==='off')must(!lights.length,'Dark control has a light: '+lights);
    if(makeImage)renderer.render(scene,camera);
    const jointMatrices={};
    scorpion.root.traverseVisible(o=>{if(o.isMesh&&o.userData.heroAsset==='blender_scorpion_r1')jointMatrices[o.name]=o.matrixWorld.toArray();});
    return {stage,lighting,lights,torchIntensity:frame.carriedTorchLight.intensity,torchPosition:frame.carriedTorchLight.position.toArray(),...state(),jointMatrices,ground:floorContact(),location:s.tools.inventory.prybar.location,eye:camera.position.toArray(),yaw:w.yaw,pitch:w.pitch,
      cameraLocalBar:camLocal,barWorld:bar.getWorldPosition(new T.Vector3()).toArray(),barNDC:projected,drawParent:bar.parent.name,
      rightGrip:pair.right.grip,rightHandVisible:partVisible(pair.right.root),hitCount:m.scorpionHitsTaken,actionCount:actions.length,
      ...(makeImage?{jpeg:renderer.domElement.toDataURL('image/jpeg',.95)}:{})};
  };
  let result;try{result=frame.drawDesktopLive();}finally{inspection.forEach(l=>l.visible=true);frame.carriedTorchActive=false;frame.syncCarriedTorchAndHands();}
  must(saved()===orig && JSON.stringify(s.tools.inventory.prybar)===inventory,'Normal draw left a change: '+stage);
  return {...result,restored:true};
};
// Capture the lossless on/off control on the same simulation tick. Only the lit view is a deliverable.
window.torchDifference=async()=>{
  const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
  const rgba=()=>{const px=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);return px;};
  const {jpeg:_off,...off}=await window.frame('torch off control',true,'off'), a=rgba();
  const {jpeg:_on,...on}=await window.frame('torch on control',true,'carried'), b=rgba();
  let changed=0,sumAbs=0,sumOn=0,sumOff=0;
  for(let i=0;i<a.length;i+=4){let delta=0;for(let c=0;c<3;c++){delta+=Math.abs(a[i+c]-b[i+c]);sumOff+=a[i+c];sumOn+=b[i+c];}if(delta)changed++;sumAbs+=delta;}
  must(off.tick===on.tick && on.eye.every((v,i)=>v===off.eye[i]) && changed>0 && sumOn>sumOff,'Torch produced no measurable light');
  return {tick:on.tick,width:w,height:h,changedPixels:changed,totalPixels:w*h,meanAbsRGB8:sumAbs/(3*w*h),meanOnRGB8:sumOn/(3*w*h),
    meanOffRGB8:sumOff/(3*w*h),offLights:off.lights,onLights:on.lights,intensity:on.torchIntensity,position:on.torchPosition};
};
window.render_game_to_text=()=>JSON.stringify({tick:s.tick,eyeHeightM:n.eyeHeightM,area:s.areaId,actions,
  scorpionEmerged:m.scorpionEmerged,scorpionDefeated:m.scorpionDefeated,hits:m.scorpionHitsTaken,
  rangeToCreatureM:Math.hypot(w.x-m.scorpionPosition[0],w.z-m.scorpionPosition[2]),
  prybar:s.tools.inventory.prybar.location,position:s.tools.positions.prybar,filmRigMounted:frame.mountedToolsInHands});
