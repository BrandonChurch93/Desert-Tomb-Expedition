import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {placementMatrix} from 'fixture:bank';
import {GALLERY_POLISH,applyGalleryKingClamp,seatKingOnPlinth} from '../../../src/world/gallery/polish';
import {applyGalleryFireLight,createGalleryLightUniforms} from '../../../src/world/gallery/lighting';
import {applyKingSatinGold,kingTuneForSlot,KING_NORMAL_SCALE} from '../../../src/world/gallery/kings/surface';
import {CARRIED_TORCH_COLOR,CARRIED_TORCH_DISTANCE,CARRIED_TORCH_DECAY,evaluateCarriedTorchIntensity,computeStandInTorchPosition} from '../../../src/scene/carriedTorchByPlace';
import {variants,makeBankMaterial} from './edge';
const scene=new T.Scene(), tall=1.65,floorY=-3.5,bayZ=-75.4;
const camera=new T.PerspectiveCamera(48,16/9,.04,46),carrier=new T.PerspectiveCamera();
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
renderer.setPixelRatio(1);renderer.setSize(864,486);document.body.appendChild(renderer.domElement);
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
renderer.debug.onShaderError=(gl,p,v,f)=>{throw Error([gl.getProgramInfoLog(p),gl.getShaderInfoLog(v),gl.getShaderInfoLog(f)].join('\n'));};
scene.background=new T.Color(0x0b0908);scene.fog=new T.FogExp2(0x0b0908,.045);
const torch=new T.PointLight(CARRIED_TORCH_COLOR,1,CARRIED_TORCH_DISTANCE,CARRIED_TORCH_DECAY);
scene.add(torch);
const gltf=new GLTFLoader(),room='/assets/gallery/architecture',vec=(...v)=>new T.Vector3(...v);
const assert=(v,msg)=>{if(!v)throw Error(msg);};
const names=['Plinth, left 1','Plinth, right 1'];
let bank,geos={},banks,specs=[],rawBounds={},detail={},stillControls,overview;
const figureBounds={};
// Optical isolation: an explicitly unlit baked-fire sheet; the point light is live.
const darkSheet=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);
darkSheet.needsUpdate=true;
function surface(a,n,o){
  return new T.MeshStandardMaterial({map:a,normalMap:n,aoMap:o,aoMapIntensity:1,roughnessMap:o,roughness:1,metalnessMap:o,metalness:1});
}
async function map(url,srgb,wrap,cap){
  const res=await fetch(url);assert(res.ok,url);const b=await res.blob();
  // GPU-memory cap only on scenery, never on the sand, floor or plinth.
  const header=new DataView(await b.slice(16,24).arrayBuffer()),w=header.getUint32(0),h=header.getUint32(4);
  const k=Math.min(1,cap/Math.max(w,h)),img=await createImageBitmap(b,{resizeWidth:Math.round(w*k),resizeHeight:Math.round(h*k),resizeQuality:'high',colorSpaceConversion:'none',premultiplyAlpha:'none'});
  const t=new T.Texture(img);t.flipY=false;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;
  t.wrapS=t.wrapT=wrap?T.RepeatWrapping:T.ClampToEdgeWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;return t;
}
async function load(url,stem,wrap,cap){
  const [g,a,n,o]=await Promise.all([gltf.loadAsync(url),map(stem+'_albedo.png',true,wrap,cap),map(stem+'_normal.png',false,wrap,cap),map(stem+'_orm.png',false,wrap,cap)]);
  return {g:g.scene,m:surface(a,n,o)};
}
async function architecture(layout,part){
  const def=layout.parts[part];
  const poses=layout.placements.filter(p=>p.part===part&&(part!=='plinth'||names.includes(p.id))&&(part!=='pillar'||Math.abs(p.position[2]-bayZ)<5.5));
  const {g,m}=await load(room+'/'+def.glb,room+'/maps/'+(def.mapsOf||part),def.wrap,['sand','plinth','floor'].includes(part)?8192:768);
  let geom;g.traverse(o=>{if(o.isMesh&&!geom)geom=o.geometry;});assert(geom,part);
  if(['wall_side','floor'].includes(part))m.normalScale.setScalar(GALLERY_POLISH.reliefNormalScale);
  if(part==='floor'||part==='sand')m.color.setRGB(...(part==='sand'?GALLERY_POLISH.sandTint:GALLERY_POLISH.floorTint));
  for(const p of poses){
    const geometry=p.uvOffset?.some(Boolean)?geom.clone():geom;
    if(geometry!==geom){const uv=geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)+p.uvOffset[0],uv.getY(i)+p.uvOffset[1]);}
    const mesh=new T.Mesh(geometry,m);mesh.name=p.id;mesh.applyMatrix4(placementMatrix(p));scene.add(mesh);
    if(part==='sand'){bank=mesh;bank.renderOrder=2;banks=variants.map((_,i)=>makeBankMaterial(m,i).mat);}
    if(part==='floor'||part==='sand'||part==='plinth'){geos[p.id]=mesh;specs.push({id:p.id,part,position:p.position,turnYDeg:p.turnYDeg,vertices:geometry.attributes.position.count});}
  }
}
async function figure(which){
  const left=which==='left',stem=left?'/assets/gallery/bay1/maps/king_left1':'/assets/gallery/kings/king7/king7';
  const {g,m}=await load(left?'/assets/gallery/bay1/king_left1.glb':stem+'.glb',stem,false,768);
  m.normalScale.setScalar(KING_NORMAL_SCALE);
  applyGalleryFireLight(m,{uniforms:createGalleryLightUniforms({lightTex:darkSheet}),instanced:false,decodeRgbmPow4:false});
  applyKingSatinGold(m,kingTuneForSlot(left?'left_1':'right_1'));
  if(!left)applyGalleryKingClamp(m);
  g.traverse(o=>{if(o.isMesh)o.material=m;});
  seatKingOnPlinth(g);g.name=left?'First left king':'First right king';scene.add(g);
  const b=new T.Box3().setFromObject(g),centre=b.getCenter(new T.Vector3());
  assert(Math.abs(centre.x-(left?-3.45:3.45))<1.0&&Math.abs(centre.z-bayZ)<1.0,'King not at first '+which+' base');
  figureBounds[which]=[b.min.toArray(),b.max.toArray()];
}
// Fixed witness camera per side. The staged carrier traces the same 1.90 m
// aisle segment for every version, with the production left-hand flame offset.
function station(sign,t){
  camera.position.set(sign*.94,floorY+tall,bayZ+1.50);camera.lookAt(sign*2.65,-3.17,bayZ-.04);
  camera.fov=49;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  carrier.position.set(sign*.98,floorY+tall,bayZ+1.82-1.90*t);carrier.lookAt(sign*2.65,-3.17,bayZ);
  computeStandInTorchPosition(carrier,torch.position);
  torch.intensity=evaluateCarriedTorchIntensity(4+t*2);
  return {camera:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray(),carrier:carrier.position.toArray(),torch:torch.position.toArray(),intensity:torch.intensity,exposure:renderer.toneMappingExposure};
}
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const ctx=c=>c.getContext('2d',{willReadFrequently:true});
function photo(mat){
  bank.material=mat;renderer.render(scene,camera);
  const gl=renderer.getContext(),p=renderer.properties.get(mat).currentProgram?.program;
  assert(p&&gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost(),'Missing linked bank shader');
  const el=renderer.domElement,c=canvas(el.width,el.height);ctx(c).drawImage(el,0,0);return c;
}
const rgb=c=>ctx(c).getImageData(0,0,c.width,c.height).data;
function changes(a,b){
  let any=0,over2=0,peak=0;for(let i=0;i<a.length;i+=4){const d=Math.max(...[0,1,2].map(k=>Math.abs(a[i+k]-b[i+k])));any+=d>0;over2+=d>2;peak=Math.max(peak,d);}return {any,over2,peak};
}
function coverage(sign,id){
  const {mat,probe}=makeBankMaterial(geos[specs.find(p=>p.part==='sand').id].userData.unmodified,id,sign);
  const a=rgb(photo(mat));probe.value=1;const b=rgb(photo(mat)),alpha=new Uint8Array(a.length/4);
  let solid=0,mixed=0,trace=0,sum=0;
  for(let i=0;i<alpha.length;i++){
    const v=alpha[i]=Math.max(0,b[4*i]-a[4*i]);sum+=v;
    solid+=v>=243;mixed+=v>=13&&v<243;trace+=v>0&&v<13;
  }
  bank.material=banks[id];mat.dispose();
  return {alpha,stat:{solid,mixed,trace,effectiveAreaPx:sum/255}};
}
function inspect(sign){
  const side=sign<0?'left':'right',plinth=geos[names[sign<0?0:1]],controls=station(sign,.5);
  const photos=banks.map(photo),pixels=photos.map(rgb),alphas=variants.map((_,i)=>coverage(sign,i));
  plinth.visible=false;const absent=rgb(photo(banks[0]));plinth.visible=true;
  const plinthVisible=changes(absent,pixels[0]).over2,repeatChanged=changes(pixels[0],rgb(photo(banks[0]))).any;
  assert(plinthVisible>400&&repeatChanged===0,'Invisible base or unstable original at '+side);
  const baseComparison=changes(pixels[0],pixels[2]),coarseComparison=changes(pixels[1],pixels[2]);
  let provedLocal=0,offBand=0,sumX=0,sumY=0;
  for(let i=0;i<alphas[0].alpha.length;i++){
    const d=Math.max(...[0,1,2].map(k=>Math.abs(pixels[0][i*4+k]-pixels[2][i*4+k])));
    if(d<=2)continue;
    if(alphas.some(a=>a.alpha[i]>0)){provedLocal++;sumX+=i%864;sumY+=Math.floor(i/864);}else offBand++;
  }
  assert(provedLocal>60&&coarseComparison.over2>100&&offBand<10,'No isolated visible sand change: '+side+' '+[provedLocal,offBand,coarseComparison.over2]);
  const w=540,h=246,x=Math.max(0,Math.min(864-w,Math.round(sumX/provedLocal-w/2)));
  const y=Math.max(0,Math.min(486-h,Math.round(sumY/provedLocal-h*.62)));
  detail[side]=canvas(w*3,h);photos.forEach((c,j)=>ctx(detail[side]).drawImage(c,x,y,w,h,j*w,0,w,h));
  return {side,plinth:plinth.name,plinthVisible,repeatChanged,baseComparison,coarseComparison,provedLocal,offBand,controls,crop:[x,y,w,h],coverage:alphas.map(a=>a.stat)};
}
window.ready=(async()=>{
  const layout=await (await fetch(room+'/placement.json')).json();
  for(const k of ['floor','plinth','wall_side','pillar','sand'])await architecture(layout,k);
  assert(bank&&names.every(n=>geos[n]),'First bases missing');bank.userData.unmodified=bank.material;
  for(const side of ['left','right'])await figure(side);
  scene.updateMatrixWorld(true);
  for(const n of names){const b=new T.Box3().setFromObject(geos[n]);rawBounds[n]=[b.min.toArray(),b.max.toArray()];}
  const views=[inspect(-1),inspect(1)];
  camera.position.set(0,floorY+tall,-71.35);camera.lookAt(0,-2.62,-75.9);camera.fov=62;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  computeStandInTorchPosition(camera,torch.position);torch.intensity=evaluateCarriedTorchIntensity(5);
  overview=photo(banks[2]);stillControls={eye:camera.position.toArray(),torch:torch.position.toArray(),intensity:torch.intensity,fov:camera.fov};
  return {specs,bounds:rawBounds,figureBounds,views,overview:stillControls};
})();
window.still=side=>{const c=side==='both'?overview:detail[side];return {size:[c.width,c.height],data:side==='both'?c.toDataURL('image/jpeg',.965):c.toDataURL('image/png')};};
window.sweep=({sign,frame,count})=>{
  renderer.setSize(480,270);const t=frame/(count-1),c=canvas(1440,270),controls=[],panels=[];
  for(let j=0;j<3;j++){
    controls.push(station(sign,t));const tile=photo(banks[j]);ctx(c).drawImage(tile,j*480,0);panels.push(tile);
  }
  assert(controls.every(x=>JSON.stringify(x)===JSON.stringify(controls[0])),'Torch path changed between versions');
  const diff=[.0,.5,1.].some(v=>Math.abs(t-v)<.012)?changes(rgb(panels[0]),rgb(panels[2])):null;
  return {data:c.toDataURL('image/jpeg',.97),controls:controls[0],diff};
};
