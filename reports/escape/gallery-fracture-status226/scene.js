// Isolated return-side inspection. The controls and eye height are identical
// between versions. No game state, player input, standing sculpture or sand edit.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {buildEscapeUnit} from '../../../src/world/escape/index';
import {ESCAPE_FALLEN_KING as anchor, ESCAPE_BUDGET as budget} from '../../../src/world/escape/spec';
import {WALKER_EYE_HEIGHT_M} from '../../../src/scene/carriedTorchByPlace';
import {buildTexturedBay} from 'fixture:room';
import {mountedCost} from 'fixture:mounted-cost';
import earlierGlb from '../gallery-fracture-status225/fractured-king.glb';
import glb from './fractured-king.glb';
import {cheaperBlock,smallerMountedMaps} from './rough-trial.js';

const check=(v,msg)=>{if(!v)throw Error(msg);}, scene=new T.Scene(),v=(...p)=>new T.Vector3(...p);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
renderer.setPixelRatio(1);renderer.setSize(960,540,false);document.body.appendChild(renderer.domElement);
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.16;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
renderer.debug.onShaderError=(gl,p,vs,fs)=>{throw Error([gl.getProgramInfoLog(p),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs)].join('\n'));};
scene.background=new T.Color(0x1e1b21);scene.fog=new T.FogExp2(0x31282a,.075);
const camera=new T.PerspectiveCamera(42,16/9,.035,65),down=v(0,-1,0),ray=new T.Raycaster(),centre=v(...anchor.centre);
const lamp=new T.SpotLight(0xffcd91,48,15,1.04,.74,2);lamp.castShadow=true;lamp.shadow.mapSize.set(1024,1024);
lamp.shadow.bias=-.00015;lamp.shadow.normalBias=.002;lamp.shadow.camera.near=.1;
const warm=new T.PointLight(0xffb570,28,12,2),cool=new T.PointLight(0xb7d2ea,7,9,2);
warm.position.copy(centre).add(v(2.4,2.1,1.7));cool.position.copy(centre).add(v(-2.5,2.2,-2.8));
scene.add(lamp,lamp.target,warm,cool,new T.HemisphereLight(0xffe6ca,0x59607c,.64));
let floors,shown,blocks;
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
  const blockAsset=loaded.find(a=>a.spec.id==='falling_blocks'),stone=blockAsset.geometry,originalMaterial=blockAsset.material.clone();
  const blockTargets=['escape_falling_ceiling_chunks','escape_falling_rubble_blocks'].map(n=>unit.group.getObjectByName(n));
  check(blockTargets.every((o,i)=>o.isInstancedMesh&&o.count===[12,24][i]&&o.geometry===stone&&o.material===blockAsset.material),'Missing mounted rubble');
  const matrices=blockTargets.map(o=>new Float32Array(o.instanceMatrix.array));
  const simplified=await cheaperBlock(stone);for(const target of blockTargets)target.geometry=simplified.geometry;
  const geometryOnly=mountedCost(unit.group),maps=await smallerMountedMaps(loaded),after=mountedCost(unit.group);
  check(blockTargets.every((o,i)=>matrices[i].every((v,k)=>v===o.instanceMatrix.array[k])),'Instance poses changed');
  const hiddenParts=[];hollow.traverse(o=>{if(o.isMesh)hiddenParts.push(o.name);});
  check(JSON.stringify(fixed)===JSON.stringify([tipping.geometry.uuid,tipping.material.uuid,tipping.matrixWorld.toArray()])&&!hollow.visible,'A control changed');
  const newer=laid.clone(false);shown=[old,newer];
  for(let i=0;i<2;i++){const m=shown[i];m.matrix.copy(laid.matrixWorld);m.matrix.decompose(m.position,m.quaternion,m.scale);
    m.castShadow=m.receiveShadow=true;m.visible=i===0;scene.add(m);}
  // An isolated specimen of the mounted rubble, not another placed object in the game.
  blocks=[new T.Mesh(stone,originalMaterial),new T.Mesh(simplified.geometry,blockAsset.material)];
  const floorY=cast(centre.x,centre.z).point.y;
  for(const m of blocks){m.position.set(centre.x,floorY-stone.boundingBox.min.y,centre.z);m.rotation.y=.62;
    m.castShadow=m.receiveShadow=true;m.visible=false;scene.add(m);}
  const env=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer);
  scene.environment=pm.fromScene(env,.04).texture;scene.environmentIntensity=.37;env.dispose();pm.dispose();
  scene.updateMatrixWorld(true);
  return {progress:.35,eyeHeightM:WALKER_EYE_HEIGHT_M,layout:{centre:anchor.centre,yaw:anchor.turnYDeg,designSize:anchor.size},
    placement:pl.placements.filter(p=>p.part==='floor'||p.id==='Plinth, left 8'||p.id==='Plinth, right 8'),
    mountedIds:loaded.map(a=>a.spec.id),floorTriangles:floors[0].geometry.index.count/3,budget,before,earlier,statueOnly,geometryOnly,after,
    info,oldContacts,parts,hiddenParts,maps,block:simplified.record,unchangedInstanceTransforms:true,unchangedTippingGeometryAndPose:true,
    scope:'Locally staged art comparison on rendered paving. Whole rough escape group counted without camera culling; decoded RGBA8 base levels, not resident memory or FPS. Control images remain loaded for comparison; no ordinary play.'};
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
const pair=document.createElement('canvas');pair.width=1280;pair.height=360;const ctx=pair.getContext('2d',{alpha:false});
function draw(id,isRubble=false){shown.forEach((m,i)=>m.visible=!isRubble&&i===id);blocks.forEach((m,i)=>m.visible=isRubble&&i===id);renderer.render(scene,camera);}
window.still=(mode)=>{const controls=view(.30,mode==='detail'||mode==='rubble');
  if(mode==='rubble'){
    const sheet=document.createElement('canvas');sheet.width=1920;sheet.height=540;const c=sheet.getContext('2d',{alpha:false});
    for(let i=0;i<2;i++){draw(i,true);c.drawImage(renderer.domElement,960*i,0);}
    return {data:sheet.toDataURL('image/jpeg',.965),controls};}
  draw(mode==='earlier'?0:1);
  return {data:renderer.domElement.toDataURL('image/jpeg',.965),controls};};
window.motion=(frame,count)=>{if(renderer.domElement.width!==640)renderer.setSize(640,360,false);const controls=view(frame/(count-1),false);
  draw(0);ctx.drawImage(renderer.domElement,0,0,640,360);draw(1);ctx.drawImage(renderer.domElement,640,0,640,360);
  return {data:pair.toDataURL('image/jpeg',.94),controls};};
