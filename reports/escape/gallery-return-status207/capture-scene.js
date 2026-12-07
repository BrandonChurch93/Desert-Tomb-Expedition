// On-demand illustration, not a frame from the walk or a production lighting pass.
// capture.cjs bundles this from the repository root so the installed sand morph is reused.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { setEscapeSandGrowth } from './src/world/escape/sandGrowth';

const gallery = '/assets/gallery/architecture', escape = '/assets/escape';
const gltf = new GLTFLoader(), tex = new T.TextureLoader(), scene = new T.Scene();
const renderer = new T.WebGLRenderer({antialias:true, preserveDrawingBuffer:true, alpha:false, powerPreference:'low-power'});
renderer.setPixelRatio(1); renderer.setSize(1280,720);
renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=1.12;
scene.background = new T.Color(0x15151a); scene.fog=new T.FogExp2(0x262026,0.061);
document.body.appendChild(renderer.domElement);
const camera = new T.PerspectiveCamera(44,16/9,0.05,65);
const mats = new Map(), geometry = new Map();
async function texture(url, colour, repeat) {
  const map=await tex.loadAsync(url); map.flipY=false;
  const source=map.image, scale=Math.min(1,1024/Math.max(source.width,source.height));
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
let debris, sand, kingAt, sandAt;
async function prepare(){
  const [plan,loc]=await Promise.all([fetch(gallery+'/placement.json').then(r=>r.json()),fetch('/locations.json').then(r=>r.json())]);
  kingAt=loc.king.centre;sandAt=loc.sand.centre;
  for(const name of ['floor','plinth','plinth_broken','pillar','wall_side','end_wall']){
    const poses=plan.placements.filter(p=>p.part===name && (['floor','wall_side','end_wall'].includes(name)||p.position[2]<-81));
    if(!poses.length)continue;const part=plan.parts[name], [g,m]=await Promise.all([geo(gallery+'/'+part.glb),material(gallery,part.mapsOf||name,part.wrap)]);
    for(const p of poses){let gm=g;if(p.uvOffset){gm=g.clone();const uv=gm.getAttribute('uv');for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)+p.uvOffset[0],uv.getY(i)+p.uvOffset[1]);}
      object(gm,m,p.position,p.turnYDeg);}
  }
  const [kingGeo,kingMat,sandGeo,sandMat]=await Promise.all([geo(escape+'/toppling_column.glb'),material(escape,'toppling_column',false),geo(escape+'/sand_mounds.glb'),material(escape,'sand_mounds',false)]);
  const laid=kingGeo.clone();laid.rotateZ(-Math.PI/2);laid.translate(-1.55,0.08,0);
  debris=object(laid,kingMat,kingAt,loc.king.turn_y_deg);sand=object(sandGeo,sandMat,[0,0,0]);
  setEscapeSandGrowth(sand,0.35); // Fixed illustrative pose; not a reconstructed tick.
}
const offset=(p,d)=>p.map((v,i)=>v+d[i]);
const shots={
  3854:{eye:[-1.36,1.72,-2.84],aim:[0,-0.03,0],light:[-1.55,2.72,-1.45],back:[2.7,1.35,1.55],soft:[1.2,1.4,-2.1],fov:43},
  3855:{eye:[-0.85,0.76,-1.67],aim:[0,0.02,0],light:[-1.38,0.98,-0.08],back:[1.68,1.04,1.15],soft:[0.5,1.52,-2.32],fov:38}
};
window.ready=prepare();
window.captureStill=async function(id){
  await window.ready;const sh=shots[id],p=id===3854?kingAt:sandAt;
  camera.fov=sh.fov;camera.updateProjectionMatrix();camera.position.fromArray(offset(p,sh.eye));camera.lookAt(...offset(p,sh.aim));
  key.intensity=id===3854?58:13;rim.intensity=id===3854?34:13;fill.intensity=id===3854?8:4;
  key.position.fromArray(offset(p,sh.light));key.target.position.fromArray(p);
  rim.position.fromArray(offset(p,sh.back));fill.position.fromArray(offset(p,sh.soft));
  renderer.render(scene,camera);
  return {png:renderer.domElement.toDataURL('image/png'),id,camera:camera.position.toArray(),target:offset(p,sh.aim),fov:sh.fov,key:key.position.toArray(),triangles:renderer.info.render.triangles};
};
