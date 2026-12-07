import * as T from 'three';
import config from '../../../config/showcase.json';
import {CARRIED_TORCH_COLOR,CARRIED_TORCH_DECAY} from '../../../src/scene/carriedTorchByPlace';
import {ESCAPE_HERO_SPECS,loadEscapeHeroAsset,applyEscapeHeroAsset} from '../../../src/world/escape/heroLoader';
import {buildTexturedBay} from 'fixture:room';
import {loadEighthLeft,pose} from 'fixture:king-and-pose';

const ok=(x,msg)=>{if(!x)throw new Error(msg);};
const W=960,H=540,scene=new T.Scene(),camera=new T.PerspectiveCamera(config.formats.captureFovDegrees,W/H,.05,60);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
renderer.setPixelRatio(1);renderer.setSize(W,H);document.body.appendChild(renderer.domElement);
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.debug.onShaderError=(gl,p,v,f)=>{throw Error([gl.getProgramInfoLog(p),gl.getShaderInfoLog(v),gl.getShaderInfoLog(f)].join('\n'));};
scene.background=new T.Color(0x181620);scene.fog=new T.FogExp2(0x282127,.055);
camera.position.fromArray(pose.eye);camera.rotation.set(pose.pitch,pose.yaw,0,'YXZ');camera.updateMatrixWorld();
const torch=new T.PointLight(CARRIED_TORCH_COLOR,pose.candela,pose.torchRange,CARRIED_TORCH_DECAY);
torch.position.fromArray(pose.torch);scene.add(torch);
const modes=['current','rough','weathered'],panels=[],raw=[];
const canvas=(width,height)=>{const a=document.createElement('canvas');a.width=width;a.height=height;return a;};
const ctx=a=>a.getContext('2d',{willReadFrequently:true});
function trial(base,weathered){
  const mat=base.clone();mat.name=weathered?'weathered lower gilding':'rough lower gilding';
  mat.onBeforeCompile=sh=>{
    sh.vertexShader='varying float vColumnY;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vColumnY=position.y;');
    sh.fragmentShader='varying float vColumnY;\n'+sh.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\n float footWeight=1.0-smoothstep(1.08,1.40,vColumnY);'+
      (weathered?'\n float wear=clamp(dot(diffuseColor.rgb,vec3(.30,.59,.11))*1.7,0.0,1.0); diffuseColor.rgb*=mix(1.0,mix(.34,.56,wear),footWeight);':''))
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,max(.84,roughnessFactor),footWeight);');
  };
  mat.customProgramCacheKey=()=>weathered?'column-foot-patina-220':'column-foot-rough-220';
  return mat;
}
// Numerical coverage pass only. It never marks or supplies a picture for review.
function coverage(columns,king){
  const black=new T.MeshBasicMaterial({color:0x000000,toneMapped:false,fog:false});
  const green=new T.MeshBasicMaterial({color:0x00ff00,toneMapped:false,fog:false});
  const statue=new Set();king.traverse(o=>{if(o.isMesh)statue.add(o);});
  const foot=new T.ShaderMaterial({vertexShader:'varying float h;void main(){h=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying float h;void main(){gl_FragColor=vec4(h<=1.08?1.:0.,0.,0.,1.);}'});
  const original=[],bg=scene.background;scene.background=new T.Color(0);scene.traverse(o=>{if(o.isMesh){original.push([o,o.material]);o.material=columns.includes(o)?foot:statue.has(o)?green:black;}});
  renderer.render(scene,camera);const q=canvas(W,H),c=ctx(q);c.drawImage(renderer.domElement,0,0);
  const pix=c.getImageData(0,0,W,H).data,feet=[],kingPixels=[];
  for(let i=0;i<pix.length;i+=4){if(pix[i]>252&&pix[i+1]<3)feet.push(i);if(pix[i+1]>252&&pix[i]<3)kingPixels.push(i);}
  original.forEach(([o,m])=>{o.material=m;});scene.background=bg;[black,green,foot].forEach(m=>m.dispose());
  ok(feet.length>60&&kingPixels.length>60,'Insufficient visible surfaces');return {feet,kingPixels};
}
function stats(r,ids){
  const a=ids.map(i=>.2126*r[i]+.7152*r[i+1]+.0722*r[i+2]).sort((x,y)=>x-y);
  return {pixels:a.length,median:a[Math.floor(.5*a.length)],p95:a[Math.floor(.95*a.length)],p99:a[Math.floor(.99*a.length)]};
}
function difference(a,b){
  let pixels=0,over2=0,minX=W,minY=H,maxX=-1,maxY=-1;
  for(let i=0;i<a.length;i+=4){const v=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));
    if(v>0){const x=i/4%W,y=Math.floor(i/(4*W));pixels++;minX=Math.min(x,minX);minY=Math.min(y,minY);maxX=Math.max(x,maxX);maxY=Math.max(y,maxY);}
    if(v>2)over2++;
  }return {pixels,over2,bounds:[minX,minY,maxX,maxY]};
}
window.ready=(async()=>{
  const [tiles,king,sand,plan]=await Promise.all([buildTexturedBay(scene,renderer),loadEighthLeft(),
    loadEscapeHeroAsset(ESCAPE_HERO_SPECS.find(q=>q.id==='sand_mounds')),fetch('/assets/gallery/architecture/placement.json').then(r=>r.json())]);
  const drift=new T.Mesh();drift.userData.escapeSandGrowth=.48;applyEscapeHeroAsset({sandConesMesh:drift},sand);
  drift.castShadow=drift.receiveShadow=true;scene.add(drift);king.setLitTorches(Array(16).fill(false),0);scene.add(king.root);scene.updateMatrixWorld(true);
  const g=new T.Raycaster(new T.Vector3(...pose.eye),new T.Vector3(0,-1,0)).intersectObjects(tiles,false)[0];
  ok(g&&g.instanceId===pose.ground.instance&&Math.abs(g.distance-pose.height)<.005,'Floor does not match saved pose');
  const ids=[];king.root.traverse(o=>{if(o.isMesh)ids.push(o.userData);});
  ok(ids.length&&ids.every(o=>o.kingId==='king4_left8'&&o.sourceKingId==='king4'&&o.slot==='left_8'),'Wrong statue or slot');
  const kingNdc=new T.Vector3(...king.spec.captureCenter).project(camera).toArray();
  ok(kingNdc.every((v,i)=>Math.abs(v-pose.kingNdc[i])<1e-6),'Saved player projection changed');
  const selected=[8,9].map(k=>plan.placements.find(p=>p.id==='Painted gilded pillar, left '+k&&p.part==='pillar'));
  const columns=selected.map(p=>{
    const found=scene.children.filter(o=>o.isMesh&&o.position.distanceTo(new T.Vector3(...p.position))<1e-5);
    ok(found.length===1,'Pillar placement is ambiguous');const m=found[0];m.geometry.computeBoundingBox();
    const box=m.geometry.boundingBox;ok(Math.abs(box.min.y)<.001&&Math.abs(box.max.y-5.5)<.001,'Selected geometry is not a gallery column');
    return m;
  });
  const originals=columns.map(o=>o.material),limits=[...new Set(originals)];
  ok(limits.length===1&&limits[0].map&&limits[0].roughnessMap&&limits[0].normalMap,'Column texture maps not shared as expected');
  const mats=[limits[0],trial(limits[0],false),trial(limits[0],true)];
  const controls=[],ground=g.point.toArray();let points;
  for(let j=0;j<3;j++){
    columns.forEach(m=>{m.material=mats[j];});renderer.render(scene,camera);
    const gl=renderer.getContext(),program=renderer.properties.get(mats[j]).currentProgram?.program;
    ok(program&&gl.getProgramParameter(program,gl.LINK_STATUS)&&!gl.isContextLost(),'Material did not render');
    const a=canvas(W,H),c=ctx(a);c.drawImage(renderer.domElement,0,0);panels.push(a);raw.push(c.getImageData(0,0,W,H).data);
    controls.push({mode:modes[j],camera:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray(),torch:torch.position.toArray(),
      candela:torch.intensity,exposure:renderer.toneMappingExposure,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles});
  }
  points=coverage(columns,king.root);
  const differences={rough:difference(raw[0],raw[1]),weathered:difference(raw[0],raw[2])};
  const changedOnKing=raw.map(r=>points.kingPixels.filter(i=>[0,1,2].some(k=>r[i+k]!==raw[0][i+k])).length);
  return {poseTick:pose.tick,king:ids[0].kingId,kingNdc,ground,height:g.distance,eye:pose.eye,yaw:pose.yaw,pitch:pose.pitch,rotationOrder:camera.rotation.order,
    torchColor:'#'+torch.color.getHexString(),range:torch.distance,decay:torch.decay,growth:drift.userData.escapeSandGrowth,
    targets:selected.map(p=>({id:p.id,position:p.position})),size:[W,H],controls,differences,
    kingPixels:points.kingPixels.length,changedOnKing,footLuma:Object.fromEntries(modes.map((m,i)=>[m,stats(raw[i],points.feet)]))};
})();
window.picture=(choices,rect)=>{
  const [x,y,w,h]=rect||[0,0,W,H],a=canvas(w*choices.length,h),c=ctx(a);
  choices.forEach((j,i)=>c.drawImage(panels[j],x,y,w,h,i*w,0,w,h));return a.toDataURL('image/jpeg',.96);
};
