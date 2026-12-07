import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {ESCAPE_SAND_CONES} from '../../../src/world/escape/spec';
import {ESCAPE_HERO_SPECS,loadEscapeHeroAsset,applyEscapeHeroAsset} from '../../../src/world/escape/heroLoader';
import {setEscapeSandGrowth} from '../../../src/world/escape/sandGrowth';
import * as previous from 'drift-control';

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
scene.add(new T.HemisphereLight(0xffe5c9,0x576079,.72));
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
function profile(g,src,k){
  const c=ESCAPE_SAND_CONES[k],p=g.getAttribute('position');
  const ids=Array.from({length:src.count},(_,i)=>i).filter(i=>Math.abs(src.getZ(i)-c.centre[2])<1.8);
  const hi=Math.max(...ids.map(i=>src.getY(i)-floor)),h=i=>(src.getY(i)-floor)/hi;
  const ring=ids.filter(i=>h(i)>.78&&h(i)<.87),toe=ids.filter(i=>h(i)>0&&h(i)<.10),rim=ids.filter(i=>h(i)===0);
  const span=a=>Math.max(...a.map(i=>p.getX(i)))-Math.min(...a.map(i=>p.getX(i)));
  return {mound:k+1,baseWidthM:span(rim),upperRingWidthM:span(ring),upperRingMinFraction:Math.min(...ring.map(i=>(p.getY(i)-floor)/hi)),firstRingMaxM:Math.max(...toe.map(i=>p.getY(i)-floor))};
}
window.ready=(async()=>{
  await mountRoom();
  const asset=await loadEscapeHeroAsset(ESCAPE_HERO_SPECS.find(s=>s.id==='sand_mounds')),raw=asset.geometry.getAttribute('position').clone();
  const older=new T.Mesh(asset.geometry.clone(),asset.material.clone());
  previous.shapeGalleryDrifts(older.geometry);previous.finishGalleryDrifts(older.material);setEscapeSandGrowth(older,progress);
  const newer=new T.Mesh();newer.name='escape_sand_cones';newer.userData.escapeSandGrowth=progress;
  applyEscapeHeroAsset({sandConesMesh:newer},asset);
  Object.assign(drifts,{before:older,after:newer});
  for(const m of Object.values(drifts)){m.castShadow=m.receiveShadow=true;m.visible=false;scene.add(m);}
  scene.updateMatrixWorld(true);
  return {progress,layoutFloorY:floor,triangles:asset.geometry.index.count/3,profiles:Object.fromEntries(Object.entries(drifts).map(([key,o])=>[key,ESCAPE_SAND_CONES.map((_,i)=>profile(o.geometry,raw,i))]))};
})();
const views={
  near:{eye:[-.50,-97.22],target:[-1.55,floor+.30,-95.03],fov:37},
  aisle:{eye:[-.33,-97.55],target:[-.44,floor+.14,-92.25],fov:58},
};
function cameraFor(view){
  const v=views[view];
  // Read ground from the mounted paving under the camera, not the sand's bounding box.
  const ray=new T.Raycaster(new T.Vector3(v.eye[0],floor+2,v.eye[1]),new T.Vector3(0,-1,0));
  const ground=ray.intersectObjects(floorParts,false)[0];if(!ground||Math.abs(ground.point.y-floor)>.02)throw Error('No paving under camera');
  camera.position.set(v.eye[0],ground.point.y+1.65,v.eye[1]);camera.fov=v.fov;camera.updateProjectionMatrix();camera.lookAt(...v.target);
  return {camera:camera.position.toArray(),eyeHeight:camera.position.y-ground.point.y,
    target:v.target,fov:v.fov,groundY:ground.point.y,lamps:[key,back,fill].map(l=>({position:l.position.toArray(),powerCandela:l.intensity}))};
}
window.describeDrift=async(view)=>{await window.ready;return cameraFor(view);};
window.captureDrift=async(view,version)=>{
  await window.ready;const info=cameraFor(view);
  for(const [k,m] of Object.entries(drifts))m.visible=k===version;
  renderer.render(scene,camera);
  return {png:renderer.domElement.toDataURL('image/png'),...info,sceneTriangles:renderer.info.render.triangles};
};
