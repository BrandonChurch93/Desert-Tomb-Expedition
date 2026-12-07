// Isolated Status 223 study. No simulation, inputs, production edits or new walk.
import * as T from 'three';
import config from '../../../config/showcase.json';
import { ESCAPE_HERO_SPECS,loadEscapeHeroAsset,applyEscapeHeroAsset } from '../../../src/world/escape/heroLoader';
import { CARRIED_TORCH_COLOR,CARRIED_TORCH_DECAY } from '../../../src/scene/carriedTorchByPlace';
import { buildTexturedBay } from 'fixture:room';
import { loadEighthLeft,inspectionLights,record } from 'fixture:station';
import { softerSlope,sandMaterial,setStudyGrowth,rings,isNear,weight,studyGrowth as growth,floorY } from './treatment';

const W=960,H=540,scene=new T.Scene(),cam=new T.PerspectiveCamera(config.formats.captureFovDegrees,W/H,.05,60);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
renderer.setPixelRatio(1);renderer.setSize(W,H);document.body.appendChild(renderer.domElement);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
renderer.debug.onShaderError=(gl,p,v,f)=>{throw Error([gl.getProgramInfoLog(p),gl.getShaderInfoLog(v),gl.getShaderInfoLog(f)].join('\n'));};
scene.background=new T.Color(0x181620);scene.fog=new T.FogExp2(0x282127,.055);
const lights=inspectionLights(scene,floorY);
const torch=new T.PointLight(CARRIED_TORCH_COLOR,1,11.5,CARRIED_TORCH_DECAY);scene.add(torch);
const V=()=>new T.Vector3(),ok=(v,why)=>{if(!v)throw Error(why);};
const panels={}, crops={}, modes=['original','slope','slopeAndEdge'];
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const context=c=>c.getContext('2d',{willReadFrequently:true});
function photo(mat){
  renderer.render(scene,cam);
  const gl=renderer.getContext(),p=renderer.properties.get(mat).currentProgram?.program;
  ok(p&&gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost(),'Invalid sand program');
  const panel=canvas(W,H),ctx=context(panel);ctx.drawImage(renderer.domElement,0,0);
  return {panel,raw:ctx.getImageData(0,0,W,H).data};
}
function profile(mesh){
  const rs=rings(mesh);
  return rs.map((r,i)=>({vertices:r.ids.length,radius:r.radius,height:r.height,
    angleDeg:i?Math.atan2(rs[i-1].height-r.height,r.radius-rs[i-1].radius)*180/Math.PI:null}));
}
function validate(base,trial,edge){
  const g=base.geometry,ids=rings(base),p=g.attributes.position,N=p.count;
  const rim=new Set(ids.at(-1).ids),apex=ids[0].ids[0],a=V(),b=V(),checks=[];
  for(const t of [0,.25,growth,.75,1]){
    setStudyGrowth(base,t);setStudyGrowth(trial,t);
    ok(edge.value===weight(t),'Edge and geometry growth weights differ');
    let maxDelta=0,rimDelta=0,otherDelta=0,horizontalDelta=0,apexDelta=0,peakA=-Infinity,peakB=-Infinity;
    for(let i=0;i<N;i++){
      base.getVertexPosition(i,a);trial.getVertexPosition(i,b);
      const dist=a.distanceTo(b);maxDelta=Math.max(maxDelta,dist);
      horizontalDelta=Math.max(horizontalDelta,Math.hypot(a.x-b.x,a.z-b.z));
      if(!isNear(g,i))otherDelta=Math.max(otherDelta,dist);
      else {peakA=Math.max(peakA,a.y-floorY);peakB=Math.max(peakB,b.y-floorY);}
      if(rim.has(i))rimDelta=Math.max(rimDelta,dist);
      if(i===apex)apexDelta=dist;
    }
    ok(rimDelta===0&&apexDelta===0&&otherDelta===0&&horizontalDelta===0&&Math.abs(peakA-peakB)<1e-8,'Pin or neighbouring pile moved');
    if(t===0||t===1)ok(maxDelta===0&&weight(t)===0,'Endpoint changed');
    checks.push({growth:t,positionCount:N,rimCount:rim.size,otherCount:N-ids.flatMap(r=>r.ids).length,maxDelta,rimDelta,apexDelta,otherDelta,horizontalDelta,peakA,peakB,edgeWeight:edge.value});
  }
  setStudyGrowth(base,growth);setStudyGrowth(trial,growth);
  return {checks,profiles:{original:profile(base),slope:profile(trial)}};
}
// On a separate render, encode only the visible first-mound apron as black
// and then white. Subtraction preserves depth testing and grain discard.
// These arrays are reduced to counts immediately; no probe image is saved.
function edgeCoverage(mesh,base,edge){
  const previous=mesh.material,probe=sandMaterial(base,edge,true);
  mesh.material=probe.mat;
  probe.uniform.value=0;const a=photo(probe.mat).raw;
  probe.uniform.value=1;const b=photo(probe.mat).raw;
  const mask=new Uint8Array(W*H);
  for(let i=0;i<mask.length;i++)mask[i]=b[i*4]-a[i*4]>=128?1:0;
  mesh.material=previous;probe.mat.dispose();return mask;
}
function grainStats(m){
  let covered=0,isolated=0,boundary=0;
  for(let i=0;i<m.length;i++)if(m[i]){
    covered++;const x=i%W,y=Math.floor(i/W);
    const n=(x>0?m[i-1]:0)+(x<W-1?m[i+1]:0)+(y>0?m[i-W]:0)+(y<H-1?m[i+W]:0);
    isolated+=Number(n===0);boundary+=4-n;
  }
  ok(covered>20,'No measurable near-mound apron');
  return {coveredPixels:covered,isolatedFourNeighborPixels:isolated,boundaryEdges:boundary,edgesPerCoveredPixel:boundary/covered};
}
function diff(a,b){
  let any=0,over2=0;
  for(let i=0;i<a.length;i+=4){
    const v=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));
    any+=Number(v>0);over2+=Number(v>2);
  }
  return {any,over2};
}
function fixedCrop(x,y,w,h){return [Math.max(0,Math.min(W-w,Math.round(x-w/2))),Math.max(0,Math.min(H-h,Math.round(y-h/2))),w,h];}
function controls(){
  return {camera:cam.matrixWorld.toArray(),projection:cam.projectionMatrix.toArray(),fov:cam.fov,exposure:renderer.toneMappingExposure,
    growth,lights:[...lights,torch].filter(l=>l.visible).map(l=>({type:l.type,position:l.position.toArray(),intensity:l.intensity,color:l.color.getHexString(),distance:l.distance,decay:l.decay}))};
}
window.ready=(async()=>{
  const [asset,tiles,king]=await Promise.all([loadEscapeHeroAsset(ESCAPE_HERO_SPECS.find(x=>x.id==='sand_mounds')),buildTexturedBay(scene,renderer),loadEighthLeft()]);
  king.setLitTorches(Array(16).fill(false),0);scene.add(king.root);
  ok(king.spec.id==='king4_left8','Wrong king');
  const base=new T.Mesh();base.userData.escapeSandGrowth=growth;applyEscapeHeroAsset({sandConesMesh:base},asset);
  const originalMaterial=base.material,trial=softerSlope(base),clustered=sandMaterial(originalMaterial,true);
  trial.material=clustered.mat;const geometry=validate(base,trial,clustered.strength);
  for(const prop of ['map','aoMap','normalMap','roughnessMap','metalnessMap'])ok(originalMaterial[prop]===clustered.mat[prop],'Unexpected map change');
  for(const m of [base,trial]){m.castShadow=m.receiveShadow=true;scene.add(m);}
  const views=[];
  for(const setup of ['inspection','torch']){
    const inspect=setup==='inspection',p=record.pose,rec=record.inspection;
    lights.forEach(l=>l.visible=inspect);torch.visible=!inspect;king.root.visible=!inspect;
    if(inspect){
      cam.position.fromArray(rec.eye);cam.lookAt(-1.55,floorY+.44,-95.02);cam.fov=rec.fov;
    }else{
      cam.position.fromArray(p.eye);cam.rotation.set(p.pitch,p.yaw,0,'YXZ');cam.fov=config.formats.captureFovDegrees;
      torch.position.fromArray(p.torch);torch.intensity=p.candela;torch.distance=p.torchRange;
    }
    cam.updateProjectionMatrix();cam.updateMatrixWorld(true);scene.updateMatrixWorld(true);
    if(inspect)ok(cam.matrixWorld.elements.every((v,i)=>Math.abs(v-rec.matrix[i])<1e-10),'Inspection view mismatch');
    else ok(new T.Vector3(...king.spec.captureCenter).project(cam).toArray().every((v,i)=>Math.abs(v-p.kingNdc[i])<1e-6),'Saved torch view mismatch');
    const ground=new T.Raycaster(cam.position,new T.Vector3(0,-1,0)).intersectObjects(tiles,false)[0];
    ok(ground?.object.name==='arch_floor'&&Math.abs(ground.distance-1.65)<.005,'Camera not at saved height');
    const photos=[],records=[],masks=[];
    for(const [j,mode] of modes.entries()){
      base.visible=j===0;trial.visible=j!==0;
      const active=j===0?base:trial;active.material=j===2?clustered.mat:originalMaterial;
      photos.push(photo(active.material));masks.push(edgeCoverage(active,originalMaterial,j===2));records.push(controls());
    }
    base.visible=true;trial.visible=false;base.material=originalMaterial;
    const repeatChanged=diff(photos[0].raw,photo(originalMaterial).raw).any;
    ok(repeatChanged===0,'Nonrepeatable baseline');
    const changes={shape:diff(photos[0].raw,photos[1].raw),edge:diff(photos[1].raw,photos[2].raw)};
    ok(changes.shape.over2>30&&changes.edge.over2>10,'Missing visible effect');
    let unchangedSurfaceChanges=0,edgeAdded=0,edgeRemoved=0,xs=0,ys=0,n=0;
    for(let i=0;i<W*H;i++){
      const [s,e]=[masks[1][i],masks[2][i]];
      if(s!==e){edgeAdded+=e;edgeRemoved+=s;}
      if(s){xs+=i%W;ys+=Math.floor(i/W);n++;}
      if(s&&e&&[0,1,2].some(k=>photos[1].raw[4*i+k]!==photos[2].raw[4*i+k]))unchangedSurfaceChanges++;
    }
    const all=rings(base).flatMap(r=>r.ids).map(i=>base.getVertexPosition(i,V()).project(cam));
    const pixX=all.map(v=>(v.x+1)*W/2),pixY=all.map(v=>(1-v.y)*H/2);
    const cx=(Math.min(...pixX)+Math.max(...pixX))/2,cy=(Math.min(...pixY)+Math.max(...pixY))/2;
    crops[setup]={body:fixedCrop(cx,cy,inspect?640:520,inspect?440:400),foot:fixedCrop(xs/n,ys/n,420,146)};
    panels[setup]=photos.map(z=>z.panel);
    views.push({setup,controls:records,changes,repeatChanged,edgeAdded,edgeRemoved,sharedCoveragePixelsWithRgbChange:unchangedSurfaceChanges,
      edgeStats:Object.fromEntries(modes.map((m,i)=>[m,grainStats(masks[i])])),crop:crops[setup]});
  }
  return {size:[W,H],kingId:king.spec.id,tick:record.pose.tick,sample:19,geometry,views};
})();
window.picture=({setup,indices,crop})=>{
  const box=crop?crops[setup][crop]:[0,0,W,H],[x,y,w,h]=box;
  const c=canvas(w*indices.length,h),ctx=context(c);
  indices.forEach((id,j)=>ctx.drawImage(panels[setup][id],x,y,w,h,j*w,0,w,h));
  return {size:[c.width,c.height],jpeg:c.toDataURL('image/jpeg',.97)};
};
