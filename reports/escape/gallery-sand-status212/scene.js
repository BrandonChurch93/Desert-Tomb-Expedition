import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {ESCAPE_SAND_CONES} from '../../../src/world/escape/spec';
import {setEscapeSandGrowth} from '../../../src/world/escape/sandGrowth';
import * as previous from 'drift-control';
import {ESCAPE_HERO_SPECS,loadEscapeHeroAsset,applyEscapeHeroAsset} from '../../../src/world/escape/heroLoader';
import {WALKER_EYE_HEIGHT_M} from '../../../src/scene/carriedTorchByPlace';
import {buildPitchTorch,buildPryBar,buildExplorerHandsPair} from '../../../src/hands/models';
import {HandsMaterialLibrary} from '../../../src/hands/textures';
import {HERO_TOOL_SPECS,loadHeroTool,upgradeToolRootWithHero} from '../../../src/hands/heroLoader';
import {CarriedRig} from 'carried-rig';

const room='/assets/gallery/architecture', format=[1280,720], progress=.48;
const gltf=new GLTFLoader(),tex=new T.TextureLoader(),scene=new T.Scene();
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
renderer.setPixelRatio(1);renderer.setSize(...format);document.body.appendChild(renderer.domElement);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
renderer.debug.onShaderError=(gl,p,v,f)=>{throw Error([gl.getProgramInfoLog(p),gl.getShaderInfoLog(v),gl.getShaderInfoLog(f)].join('\n'));};
scene.background=new T.Color(0x181620);scene.fog=new T.FogExp2(0x282127,.055);
const camera=new T.PerspectiveCamera(44,16/9,.05,60);
const floor=ESCAPE_SAND_CONES[0].centre[1]-ESCAPE_SAND_CONES[0].size[1]/2;
const light=(color,power,range,x,y,z)=>{const l=new T.PointLight(color,power,range,2);l.position.set(x,y,z);scene.add(l);return l;};
const key=new T.SpotLight(0xffcb90,45,17,1.08,.8,2);key.castShadow=true;key.shadow.mapSize.set(1024,1024);
key.shadow.bias=-.00035;key.shadow.normalBias=.012;key.position.set(-3.6,floor+2.4,-96.25);
key.target.position.set(-1.0,floor+.22,-94.6);scene.add(key,key.target);
const back=light(0xffb774,26,15,2.7,floor+2.7,-88),fill=light(0xb7cce6,7,10,.8,floor+2.1,-97.9);
const ambient=new T.HemisphereLight(0xffe5c9,0x576079,.72);
scene.add(ambient);
let rig,torchAsset;
const floorParts=[],drifts={};
async function loadMap(url,colour,wrap){
  const m=await tex.loadAsync(url);m.flipY=false;if(colour)m.colorSpace=T.SRGBColorSpace;
  if(wrap)m.wrapS=m.wrapT=T.RepeatWrapping;
  const im=m.image,k=Math.min(1,1024/Math.max(im.width,im.height));
  if(k<1){const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);m.image=c;}
  m.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());m.needsUpdate=true;return m;
}
async function mountRoom(){
  const plan=await (await fetch(room+'/placement.json')).json(), parts=new Map();
  for(const name of ['floor','plinth','plinth_broken','wall_side','pillar','end_wall']){
    const poses=plan.placements.filter(p=>p.part===name&&(['floor','wall_side','end_wall'].includes(name)||p.position[2]<-81));
    if(!poses.length)continue;
    const pt=plan.parts[name],stem=room+'/maps/'+(pt.mapsOf||name)+'_';
    if(!parts.has(stem))parts.set(stem,Promise.all([loadMap(stem+'albedo.png',true,pt.wrap),loadMap(stem+'normal.png',false,pt.wrap),loadMap(stem+'orm.png',false,pt.wrap)])
      .then(([map,normalMap,orm])=>new T.MeshStandardMaterial({map,normalMap,aoMap:orm,aoMapIntensity:.85,roughnessMap:orm,metalnessMap:orm,roughness:1,metalness:1})));
    const [root,mat]=await Promise.all([gltf.loadAsync(room+'/'+pt.glb),parts.get(stem)]),geo=root.scene.getObjectByProperty('isMesh',true).geometry;
    for(const p of poses){let g=geo;if(p.uvOffset){g=geo.clone();const uv=g.getAttribute('uv');for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)+p.uvOffset[0],uv.getY(i)+p.uvOffset[1]);}
      const m=new T.Mesh(g,mat);m.position.fromArray(p.position);m.rotation.y=T.MathUtils.degToRad(p.turnYDeg);m.castShadow=m.receiveShadow=true;
      scene.add(m);if(name==='floor')floorParts.push(m);}
  }
}
function profile(mesh,src,k){
  const c=ESCAPE_SAND_CONES[k],g=mesh.geometry,p=g.getAttribute('position');
  const ids=Array.from({length:src.count},(_,i)=>i).filter(i=>Math.abs(src.getZ(i)-c.centre[2])<1.8);
  const hi=Math.max(...ids.map(i=>src.getY(i)-floor)),h=i=>(src.getY(i)-floor)/hi;
  const ring=ids.filter(i=>h(i)>.78&&h(i)<.87),toe=ids.filter(i=>h(i)>0&&h(i)<.10),rim=ids.filter(i=>h(i)===0);
  const shoulder=ids.filter(i=>h(i)>.45&&h(i)<.51);
  const describe=(vertex)=>{
    const span=(a,axis)=>Math.max(...a.map(i=>vertex(i)[axis]))-Math.min(...a.map(i=>vertex(i)[axis]));
    const peakM=Math.max(...ids.map(i=>vertex(i).y-floor));
    return {peakM,baseWidthM:span(rim,'x'),baseDepthM:span(rim,'z'),
      upperWidthM:span(ring,'x'),upperDepthM:span(ring,'z'),upperAspectXZ:span(ring,'x')/span(ring,'z'),
      upperHeightSpreadM:span(ring,'y'),firstRingMaxM:Math.max(...toe.map(i=>vertex(i).y-floor)),
      shoulderSamples:shoulder.length,shoulderWidthM:span(shoulder,'x'),shoulderDepthM:span(shoulder,'z'),
      shoulderMeanHeightM:shoulder.reduce((sum,i)=>sum+vertex(i).y-floor,0)/shoulder.length};
  };
  const vec=new T.Vector3(),at=a=>i=>vec.fromBufferAttribute(a,i);
  return {mound:k+1,rawPeakM:hi,base:describe(at(p)),early:describe(at(g.morphAttributes.position[0])),
    late:describe(at(g.morphAttributes.position[1])),pictured:describe(i=>mesh.getVertexPosition(i,vec))};
}
window.ready=(async()=>{
  await mountRoom();
  const asset=await loadEscapeHeroAsset(ESCAPE_HERO_SPECS.find(s=>s.id==='sand_mounds')),raw=asset.geometry.getAttribute('position').clone();
  // Measure the frozen mesh in memory. It is never added to the scene.
  const older=new T.Mesh(asset.geometry.clone());
  previous.shapeGalleryDrifts(older.geometry);setEscapeSandGrowth(older,progress);
  const newer=new T.Mesh();newer.name='escape_sand_cones';newer.userData.escapeSandGrowth=progress;
  applyEscapeHeroAsset({sandConesMesh:newer},asset);
  Object.assign(drifts,{after:newer}); // The archived control is never rendered here.
  for(const m of Object.values(drifts)){m.castShadow=m.receiveShadow=true;m.visible=false;scene.add(m);}
  scene.updateMatrixWorld(true);
  const foot=[],mask=newer.geometry.getAttribute('galleryDrift'),depth=newer.geometry.getAttribute('galleryDepth');
  for(let i=0;i<raw.count;i++)if(mask.getX(i)===1&&depth.getX(i)<=.22)foot.push(i);
  const positions=m=>[m.geometry.getAttribute('position'),...m.geometry.morphAttributes.position];
  const protectedFoot=positions(newer).map((p,j)=>{
    const q=positions(older)[j]; let maxDeltaM=0,changed=0;
    for(const i of foot){const delta=Math.hypot(p.getX(i)-q.getX(i),p.getY(i)-q.getY(i),p.getZ(i)-q.getZ(i));
      maxDeltaM=Math.max(maxDeltaM,delta);if(delta!==0)changed++;}
    return {pose:['base','early','late'][j],vertices:foot.length,changed,maxDeltaM};
  });
  return {progress,layoutFloorY:floor,triangles:asset.geometry.index.count/3,protectedFoot,
    profiles:Object.fromEntries([['before',older],['after',newer]].map(([key,o])=>[key,ESCAPE_SAND_CONES.map((_,i)=>profile(o,raw,i))]))};
})();
const views={
  ridge:{eye:[-2.38,-92.40],target:[-1.55,floor+.44,-95.02],fov:36,
    key:[-3.55,floor+2.40,-96.25]},
  shelf:{eye:[1.62,-83.50],target:[.89,floor+.27,-87.0],fov:44,
    key:[-.85,floor+2.30,-85.5]},
};
function placeCamera(v){
  // Read ground from the mounted paving under the camera, not the sand's bounding box.
  const ray=new T.Raycaster(new T.Vector3(v.eye[0],floor+2,v.eye[1]),new T.Vector3(0,-1,0));
  const ground=ray.intersectObjects(floorParts,false)[0];if(!ground||Math.abs(ground.point.y-floor)>.02)throw Error('No paving under camera');
  camera.position.set(v.eye[0],ground.point.y+WALKER_EYE_HEIGHT_M,v.eye[1]);camera.fov=v.fov;
  camera.updateProjectionMatrix();camera.lookAt(...v.target);camera.updateMatrixWorld(true);
  return {camera:camera.position.toArray(),eyeHeight:camera.position.y-ground.point.y,target:v.target,fov:v.fov,groundY:ground.point.y};
}
window.captureDrift=async(view,version)=>{
  if(view!=='shelf'||version!=='after')throw Error('Only the revised shelf may be rendered');
  await window.ready;const v=views[view],info=placeCamera(v);
  key.position.fromArray(v.key);key.target.position.fromArray(v.target);
  key.visible=back.visible=fill.visible=true;ambient.intensity=.72;
  for(const [k,m] of Object.entries(drifts))m.visible=k===version;
  renderer.render(scene,camera);
  const shader=checkSandProgram(version);
  return {png:renderer.domElement.toDataURL('image/png'),shader,...info,sceneTriangles:renderer.info.render.triangles,
    lamps:[key,back,fill].map(l=>({position:l.position.toArray(),candela:l.intensity})),ambient:ambient.intensity};
};
function checkSandProgram(version){
  const gl=renderer.getContext(),mat=drifts[version].material,wrapper=renderer.properties.get(mat).currentProgram;
  const program=wrapper?.program,linked=!!program&&gl.getProgramParameter(program,gl.LINK_STATUS);
  if(!linked||gl.isContextLost())throw Error('Unlinked sand program: '+version);
  const driftAttribute=gl.getAttribLocation(program,'galleryDrift');
  if(driftAttribute<0)throw Error('Missing active drift data: '+version);
  return {linked,driftAttribute,cacheKey:mat.customProgramCacheKey(),webGL:gl.getParameter(gl.VERSION)};
}
window.mountRig=async()=>{
  const seed=1922, tickHz=60, opts={seed,materials:new HandsMaterialLibrary(seed)};
  torchAsset=buildPitchTorch(opts);
  const pry=buildPryBar(opts),handsPair=buildExplorerHandsPair(opts),heroIds=['torch','prybar'];
  const assets=await Promise.all(heroIds.map(id=>loadHeroTool(HERO_TOOL_SPECS.find(s=>s.id===id))));
  assets.forEach((asset,i)=>upgradeToolRootWithHero(i?pry.root:torchAsset.root,asset));
  await handsPair.handsReady;
  const hands=['left','right'].map(side=>{
    const o=handsPair[side].root.getObjectByName('mpfb_hand_root_'+side);
    if(!o)throw Error('Procedural hand fallback: '+side);
    let meshes=0;o.traverseVisible(n=>{if(n.isMesh)meshes++});
    if(!meshes)throw Error('No hand geometry for '+side);
    return {root:o.name,visibleMeshes:meshes};
  });
  const toolMeshes=new Map([['torch',torchAsset.root],['prybar',pry.root]]);
  rig=new CarriedRig(camera,{handsPair,torchAsset,toolMeshes},{clock:{tickHz}});
  rig.mountToolsInHands(0);scene.add(handsPair.root);
  if(torchAsset.root.parent!==handsPair.left.toolMount || pry.root.parent!==handsPair.right.toolMount)throw Error('Wrong grip parent');
  return {seed,tickHz,hands,tools:assets.map((a,i)=>({id:a.spec.id,root:a.root.name,mounted:a.root.parent===toolMeshes.get(heroIds[i])})),
    light:torchAsset.light.name,standInLight:false};
};
// Only the pose and flame run at game ticks; the short camera path is staged.
window.captureTorch=async()=>{
  await window.ready;renderer.setSize(960,540);
  drifts.after.visible=true;
  key.visible=back.visible=fill.visible=false;ambient.intensity=.20;
  const i=59, fps=24, count=72, timeS=i/fps,tick=Math.round(timeS*60);let info;
  // The original rig updates in order. Reproduce transforms, not 60 images.
  for(let j=0;j<=i;j++){
    const u=j/(count-1),v={eye:[-.55+.48*Math.sin(u*Math.PI/2),-97.75+3.70*u],
      target:[-1.55,floor+.43,-95.02],fov:55};
    info=placeCamera(v);rig.setHandsMotion(Math.round(j/fps*60)/60);scene.updateMatrixWorld(true);
  }
  const carried=torchAsset.light;
  if(rig.carriedTorchLight||!carried.visible||carried.intensity<=0)throw Error('Expected the lit hand-held torch only');
  renderer.render(scene,camera);
  const shader=checkSandProgram('after');
  return {jpeg:renderer.domElement.toDataURL('image/jpeg',.97),shader,sample:i,timeS,poseTick:tick,...info,
    torch:carried.getWorldPosition(new T.Vector3()).toArray(),candela:carried.intensity,rangeM:carried.distance,decay:carried.decay,
    color:carried.color.getHexString(),ambient:ambient.intensity};
};
