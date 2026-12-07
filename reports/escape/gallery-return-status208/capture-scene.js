// On-demand illustration, not a frame from the walk or a production lighting pass.
// capture.cjs bundles this from the repository root so the installed sand morph is reused.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildEscapeUnit } from './src/world/escape/index';
import { ESCAPE_BUDGET, ESCAPE_FALLING_KING } from './src/world/escape/spec';

const gallery = '/assets/gallery/architecture', king2 = '/assets/gallery/kings/king2/king2';
const gltf = new GLTFLoader(), tex = new T.TextureLoader(), scene = new T.Scene();
const renderer = new T.WebGLRenderer({antialias:true, preserveDrawingBuffer:true, alpha:false, powerPreference:'low-power'});
renderer.setPixelRatio(1); renderer.setSize(1280,720);
renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=1.12;
scene.background = new T.Color(0x15151a); scene.fog=new T.FogExp2(0x262026,0.061);
document.body.appendChild(renderer.domElement);
renderer.debug.onShaderError=(gl,program,vs,fs)=>{
  throw Error('Shader: '+[gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs)].join('\n'));
};
const camera = new T.PerspectiveCamera(44,16/9,0.05,65);
const mats = new Map(), geometry = new Map();
async function texture(url, colour, repeat, full=false) {
  const map=await tex.loadAsync(url); map.flipY=false;
  const source=map.image, scale=full?1:Math.min(1,1024/Math.max(source.width,source.height));
  if(scale<1){const c=document.createElement('canvas');c.width=Math.round(source.width*scale);c.height=Math.round(source.height*scale);
    const ctx=c.getContext('2d');ctx.drawImage(source,0,0,c.width,c.height);map.image=c;}
  if(colour)map.colorSpace=T.SRGBColorSpace;
  if(repeat)map.wrapS=map.wrapT=T.RepeatWrapping;
  map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy()); map.needsUpdate=true;return map;
}
function material(base, key, wrap) {
  const id=base+key;if(!mats.has(id))mats.set(id,(async()=>{
    const stem=base+'/maps/'+key+'_';
    const [albedo,normal,orm]=await Promise.all([texture(stem+'albedo.png',true,wrap),texture(stem+'normal.png',false,wrap),texture(stem+'orm.png',false,wrap)]);
    return new T.MeshStandardMaterial({map:albedo,normalMap:normal,roughnessMap:orm,metalnessMap:orm,roughness:1,metalness:1,aoMap:orm,aoMapIntensity:0.85});
  })());return mats.get(id);
}
function geo(url) {if(!geometry.has(url))geometry.set(url,(async()=>{
  const root=(await gltf.loadAsync(url)).scene;let first;
  root.traverse(o=>{if(!first&&o.isMesh)first=o.geometry;});if(!first)throw Error('No geometry: '+url);return first;
})());return geometry.get(url);}
const object=(g,m,p,y=0)=>{const mesh=new T.Mesh(g,m);mesh.position.fromArray(p);mesh.rotation.y=T.MathUtils.degToRad(y);
  mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);return mesh;};
const lamp=(color,power,range)=>{const l=new T.PointLight(color,power,range,2);scene.add(l);return l;};
const key=new T.SpotLight(0xffcf98,53,15,1.05,0.75,2);key.castShadow=true;key.shadow.mapSize.set(1024,1024);
key.shadow.bias=-0.00035;key.shadow.normalBias=0.012;key.shadow.camera.near=0.16;
scene.add(key,key.target,new T.HemisphereLight(0xffe6ca,0x555c77,0.86));
const rim=lamp(0xffab5a,28,12),fill=lamp(0xc2d5ee,8,9);
// Count the mounted escape group only, with no camera or shadow-pass culling.
// Repeated instances consume the underlying primitive once PER instance in the scene.
// Shared maps (including an ORM bound three ways) consume one decoded image.
function mountedCost(group) {
  const textures=new Map(),rows=[];
  group.traverseVisible(o=>{
    if(!o.isMesh)return;
    const g=o.geometry,total=g.index?.count??g.attributes.position.count, dr=g.drawRange;
    const groups=Array.isArray(o.material)?g.groups:[{start:0,count:total,materialIndex:0}];
    for(const s of groups) {
      const m=Array.isArray(o.material)?o.material[s.materialIndex]:o.material;
      if(!m?.visible)continue;
      const count=Math.max(0,Math.min(total,s.start+s.count,dr.start+dr.count)-Math.max(s.start,dr.start));
      const instances=o.isInstancedMesh?o.count:1;if(!count||!instances)continue;
      const faces=count/3,passes=m.transparent&&m.side===T.DoubleSide&&!m.forceSinglePass?2:1;
      rows.push({name:o.name,perInstance:faces,instances,triangles:faces*instances,baseDraws:1,colourPasses:passes});
      for(const t of Object.values(m))if(t?.isTexture&&!textures.has(t.source)){
        const im=t.image;if(!im?.width||!im?.height)throw Error('Undecoded texture on '+o.name);
        textures.set(t.source,{name:im.currentSrc?.split('/assets/')[1]||t.name||m.name,width:im.width,height:im.height,rgba8Bytes:im.width*im.height*4});
      }
    }
  });
  const maps=Array.from(textures.values()),bytes=maps.reduce((n,t)=>n+t.rgba8Bytes,0);
  return {triangles:rows.reduce((n,r)=>n+r.triangles,0),draws:rows.length,colourPasses:rows.reduce((n,r)=>n+r.colourPasses,0),
    decodedTextures:maps.length,decodedBytes:bytes,decodedMiB:bytes/1048576,rows,textures:maps};
}
function bounds(o) {
  o.updateWorldMatrix(true,false);const b=new T.Box3().setFromObject(o,true);
  return {min:b.min.toArray(),max:b.max.toArray(),size:b.getSize(new T.Vector3()).toArray()};
}
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
let debris, tipping, sand, kingAt, sandAt, pivot;
async function prepare(){
  const [plan,loc]=await Promise.all([fetch(gallery+'/placement.json').then(r=>r.json()),fetch('/locations.json').then(r=>r.json())]);
  kingAt=loc.king.centre;sandAt=loc.sand.centre;
  for(const name of ['floor','plinth','plinth_broken','pillar','wall_side','end_wall']){
    const poses=plan.placements.filter(p=>p.part===name && (['floor','wall_side','end_wall'].includes(name)||p.position[2]<-81));
    if(!poses.length)continue;const part=plan.parts[name], [g,m]=await Promise.all([geo(gallery+'/'+part.glb),material(gallery,part.mapsOf||name,part.wrap)]);
    for(const p of poses){let gm=g;if(p.uvOffset){gm=g.clone();const uv=gm.getAttribute('uv');for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)+p.uvOffset[0],uv.getY(i)+p.uvOffset[1]);}
      object(gm,m,p.position,p.turnYDeg);}
  }
  const unit=buildEscapeUnit({tier:'rough',initialProgress:.35,initialActive:true});
  const loaded=await unit.escapeReady;check(loaded.length===7,'Expected seven installed escape assets; got '+loaded.map(a=>a.spec.id));
  unit.group.updateMatrixWorld(true);
  const standing=unit.fallingKingMesh,laid=unit.group.getObjectByName('escape_fallen_king'),pile=unit.group.getObjectByName('escape_sand_cones');
  check(standing.userData.heroAsset==='toppling_column'&&laid?.userData.heroAsset==='toppling_column'&&pile?.userData.heroAsset==='sand_mounds','Missing hero target');
  const before=mountedCost(unit.group);
  const [g,map,normal,orm]=await Promise.all([geo(king2+'.glb'),texture(king2+'_albedo.png',true,false,true),texture(king2+'_normal.png',false,false,true),texture(king2+'_orm.png',false,false,true)]);
  check([map,normal,orm].every(t=>t.image.width===2048&&t.image.height===2048),'Undersized source maps');
  const mat=new T.MeshStandardMaterial({name:'King 2 sculpture trial',map,normalMap:normal,aoMap:orm,aoMapIntensity:.85,metalnessMap:orm,roughnessMap:orm,roughness:1,metalness:1});
  // Source is already in gallery coordinates. Bring the centre of the soles to
  // the origin BEFORE rotating the king. Native -X is the face; after -90° Z it is up.
  g.computeBoundingBox();const native=g.boundingBox,ctr=native.getCenter(new T.Vector3()),dim=native.getSize(new T.Vector3());
  const sole=g.clone().translate(-ctr.x,-native.min.y,-ctr.z);
  const [len,depth,width]=loc.king.size;
  standing.geometry=sole.clone().scale(ESCAPE_FALLING_KING.size[0]/dim.x,ESCAPE_FALLING_KING.size[1]/dim.y,ESCAPE_FALLING_KING.size[2]/dim.z);
  laid.geometry=sole.clone().scale(depth/dim.x,len/dim.y,width/dim.z).rotateZ(-Math.PI/2).translate(-len/2,0,0);
  standing.material=laid.material=mat;
  const after=mountedCost(unit.group);
  const motion=[0,.5,1].map(p=>{unit.setEscapeProgress(p);standing.updateWorldMatrix(true,false);
    return {progress:p,tiltDegrees:-T.MathUtils.radToDeg(standing.rotation.z),pivot:standing.position.toArray(),bounds:bounds(standing)};});
  check(motion.every((v,i)=>Math.abs(v.tiltDegrees-[0,45,76][i])<1e-5),'Wrong tilt');
  const bb=bounds(laid),floor=loc.king.centre[1]-depth/2;
  check(Math.abs(bb.min[1]-floor)<.0001,'Fallen figure not grounded');
  check(after.triangles-before.triangles===2*(42464-before.rows.find(r=>r.name===standing.name).perInstance),'Inconsistent mounted geometry delta');
  check(after.triangles>ESCAPE_BUDGET.maxTriangles,'Re-evaluate candidate before making a decision');
  window.fitReport={source:'agent/king2-mpfb at 65ce467',scope:'Isolated report-only geometry swap on the actual rough escape unit. No gameplay/collision changes. RGBA8 base levels only; no mipmaps, shadows, architecture or inspection environment in budget.',
    tier:'rough',assets:loaded.map(a=>a.spec.id),budget:ESCAPE_BUDGET,before,after,
    native:{min:native.min.toArray(),max:native.max.toArray(),triangles:(g.index?.count??g.attributes.position.count)/3},
    fallen:{centre:laid.position.toArray(),yawDegrees:T.MathUtils.radToDeg(laid.rotation.y),orientedSize:laid.geometry.boundingBox.getSize(new T.Vector3()).toArray(),worldBounds:bb,floor},
    falling:motion,decision:'Reject for playable installation. A broken waist and a lower-cost model and maps remain to be built.'};
  // For the unmarked inspection views show only the fitted objects and the gallery
  // shell; no simulated play, rescue light, rising flood or extra inspection surfaces.
  unit.setEscapeProgress(.5);tipping=standing.clone();debris=laid.clone();pivot=standing.position.toArray();
  unit.setEscapeProgress(.35);sand=pile.clone();scene.add(tipping,debris,sand);
  for(const m of [tipping,debris,sand])m.castShadow=m.receiveShadow=true;
  const env=new RoomEnvironment(),gen=new T.PMREMGenerator(renderer);
  mat.envMap=gen.fromScene(env,.04).texture;mat.envMapIntensity=.65;mat.needsUpdate=true;
  env.dispose();gen.dispose();
}
const offset=(p,d)=>p.map((v,i)=>v+d[i]);
const shots={
  3856:{eye:[-1.36,1.72,-2.84],aim:[0,-0.03,0],light:[-1.55,2.72,-1.45],back:[2.7,1.35,1.55],soft:[1.2,1.4,-2.1],fov:43},
  3857:{eye:[2.6,2.05,-3.55],aim:[1.12,1.25,0],light:[.65,3.3,-1.55],back:[-.8,2.7,1.85],soft:[3,1.3,-2.2],fov:44},
  3858:{eye:[-0.85,0.76,-1.67],aim:[0,0.02,0],light:[-1.38,0.98,-0.08],back:[1.68,1.04,1.15],soft:[0.5,1.52,-2.32],fov:38}
};
window.ready=prepare();
window.captureStill=async function(id){
  await window.ready;const sh=shots[id],p=id===3856?kingAt:id===3857?pivot:sandAt;
  camera.fov=sh.fov;camera.updateProjectionMatrix();camera.position.fromArray(offset(p,sh.eye));camera.lookAt(...offset(p,sh.aim));
  key.intensity=id===3858?13:58;rim.intensity=id===3858?13:34;fill.intensity=id===3858?4:8;
  key.position.fromArray(offset(p,sh.light));key.target.position.fromArray(offset(p,sh.aim));
  rim.position.fromArray(offset(p,sh.back));fill.position.fromArray(offset(p,sh.soft));
  renderer.render(scene,camera);
  return {png:renderer.domElement.toDataURL('image/png'),id,camera:camera.position.toArray(),target:offset(p,sh.aim),fov:sh.fov,key:key.position.toArray(),triangles:renderer.info.render.triangles};
};
