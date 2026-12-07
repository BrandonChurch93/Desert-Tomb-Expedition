import * as T from 'three';
import config from '../../../config/showcase.json';
import { CARRIED_TORCH_COLOR, CARRIED_TORCH_DECAY } from '../../../src/scene/carriedTorchByPlace';
import { ESCAPE_HERO_SPECS, loadEscapeHeroAsset, applyEscapeHeroAsset } from '../../../src/world/escape/heroLoader';
import { buildTexturedBay } from 'fixture:room';
import { loadEighthLeft, saved } from 'fixture:saved';
import { previousStudy } from 'fixture:controls';
import { temperedGold } from './finish';

const W=960,H=540, scene=new T.Scene();
const camera=new T.PerspectiveCamera(config.formats.captureFovDegrees,W/H,.05,60);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
renderer.setPixelRatio(1);renderer.setSize(W,H);
document.body.appendChild(renderer.domElement);
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.debug.onShaderError=(gl,p,v,f)=>{throw Error([gl.getProgramInfoLog(p),gl.getShaderInfoLog(v),gl.getShaderInfoLog(f)].join('\n'));};
scene.background=new T.Color(0x181620);scene.fog=new T.FogExp2(0x282127,.055);
const torch=new T.PointLight(CARRIED_TORCH_COLOR,1,11.5,CARRIED_TORCH_DECAY);scene.add(torch);
const {ok,canvas,ctx,coverage,stats,geometryState,weatheredFoot,satinBand}=previousStudy(T,scene,camera,renderer,W,H);
const modes=['original','satin','tempered'],panels=new Map();
const luma=(r,i)=>.2126*r[i]+.7152*r[i+1]+.0722*r[i+2];
function differences(a,b,indices) {
  let n=0;
  if(indices){for(const i of indices)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;}
  else for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;
  return n;
}
function readFrame(){
  const panel=canvas(W,H),c=ctx(panel);c.drawImage(renderer.domElement,0,0);
  return {panel,raw:c.getImageData(0,0,W,H).data};
}
// Fixed absolute brightness thresholds are chosen before sampling: 32 for
// the broad wash, 50 for its brighter area and 100 for an obvious hot glint.
function footprint(raw,ids){
  let above32=0,above50=0;
  for(const i of ids){const y=luma(raw,i);if(y>32)above32++;if(y>50)above50++;}
  return {...stats(raw,ids),above32,above50};
}
// Find the strongest original glint, not the position that favours a treatment.
// Use its densest 64-column strip, then keep precisely this crop for all three.
function chooseCrop(raw,ids){
  const perX=new Float64Array(W);for(const i of ids){perX[(i/4)%W]+=Math.max(0,luma(raw,i)-32);}
  let top=-1,left=0,sum=0;for(let x=0;x<W;x++){sum+=perX[x];if(x>=64)sum-=perX[x-64];if(x>=63&&sum>top){top=sum;left=x-63;}}
  let sx=0,sy=0,sw=0;for(const i of ids){const x=(i/4)%W;if(x<left||x>=left+64)continue;
    const w=Math.max(0,luma(raw,i)-32);sx+=x*w;sy+=Math.floor(i/(4*W))*w;sw+=w;}
  ok(sw>0,'No visible original gold glint');
  const width=360,height=390,clamp=(v,max)=>Math.max(0,Math.min(max,Math.round(v)));
  return [clamp(sx/sw-width*.52,W-width),clamp(sy/sw-height*.38,H-height),width,height];
}
window.ready=(async()=>{
  const [tiles,king,sand,plan]=await Promise.all([buildTexturedBay(scene,renderer),loadEighthLeft(),
    loadEscapeHeroAsset(ESCAPE_HERO_SPECS.find(q=>q.id==='sand_mounds')),fetch('/assets/gallery/architecture/placement.json').then(r=>r.json())]);
  const drift=new T.Mesh();drift.userData.escapeSandGrowth=.48;applyEscapeHeroAsset({sandConesMesh:drift},sand);
  drift.castShadow=drift.receiveShadow=true;scene.add(drift);king.setLitTorches(Array(16).fill(false),0);scene.add(king.root);scene.updateMatrixWorld(true);
  const ids=[];king.root.traverse(o=>{if(o.isMesh)ids.push(o.userData);});
  ok(ids.length&&ids.every(o=>o.kingId==='king4_left8'&&o.sourceKingId==='king4'&&o.slot==='left_8'),'Unexpected statue or slot');
  const placements=[8,9].map(k=>plan.placements.find(p=>p.id==='Painted gilded pillar, left '+k&&p.part==='pillar'));
  const columns=placements.map(p=>{
    const found=scene.children.filter(o=>o.isMesh&&o.position.distanceTo(new T.Vector3(...p.position))<1e-5);
    ok(found.length===1,'Ambiguous pillar location');const m=found[0];m.geometry.computeBoundingBox();const box=m.geometry.boundingBox;
    ok(Math.abs(box.min.y)<.001&&Math.abs(box.max.y-5.5)<.001,'Not a full-height column');return m;
  });
  const base=columns[0].material;ok(base===columns[1].material&&base.map&&base.roughnessMap&&base.normalMap,'Column maps changed');
  const mats=[weatheredFoot(base),satinBand(base),temperedGold(base,weatheredFoot)];
  const results=[];
  for(const {sample,pose} of saved){
    camera.position.fromArray(pose.eye);camera.rotation.set(pose.pitch,pose.yaw,0,'YXZ');camera.updateMatrixWorld();
    torch.position.fromArray(pose.torch);torch.intensity=pose.candela;torch.distance=pose.torchRange;scene.updateMatrixWorld(true);
    const g=new T.Raycaster(new T.Vector3(...pose.eye),new T.Vector3(0,-1,0)).intersectObjects(tiles,false)[0];
    ok(g&&g.instanceId===pose.ground.instance&&Math.abs(g.distance-pose.height)<.005,'Ground differs from the trace');
    const kingNdc=new T.Vector3(...king.spec.captureCenter).project(camera).toArray();
    ok(kingNdc.every((v,i)=>Math.abs(v-pose.kingNdc[i])<1e-6)&&Math.abs(kingNdc[0])<1&&Math.abs(kingNdc[1])<1,'Statue not in the saved view');
    columns.forEach(o=>{o.material=mats[0];});renderer.render(scene,camera); // discard first-use lighting pass
    const points=coverage(columns,king.root);ok(points.bands.length>1000&&points.feet.length>1000&&points.kingPixels.length>1000,'Insufficient visible detail');
    const controls=[],frames=[];
    for(let j=0;j<mats.length;j++){
      columns.forEach(o=>{o.material=mats[j];});renderer.render(scene,camera);
      const gl=renderer.getContext(),program=renderer.properties.get(mats[j]).currentProgram?.program;
      ok(program&&gl.getProgramParameter(program,gl.LINK_STATUS)&&!gl.isContextLost(),'Invalid WebGL program or context');
      frames.push(readFrame());
      controls.push({mode:modes[j],camera:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray(),torch:torch.position.toArray(),
        candela:torch.intensity,torchRange:torch.distance,torchDecay:torch.decay,torchColor:torch.color.getHexString(),exposure:renderer.toneMappingExposure,
        drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometrySha256:await geometryState()});
    }
    columns.forEach(o=>{o.material=mats[0];});renderer.render(scene,camera);const repeated=differences(frames[0].raw,readFrame().raw);
    const crop=chooseCrop(frames[0].raw,points.bands);panels.set(sample,frames.map(f=>f.panel));
    results.push({sample,tick:pose.tick,eye:pose.eye,yaw:pose.yaw,pitch:pose.pitch,kingNdc,ground:g.point.toArray(),height:g.distance,crop,controls,
      repeatChanged:repeated,feet:points.feet.length,statue:points.kingPixels.length,
      modes:Object.fromEntries(modes.map((m,j)=>[m,{band:footprint(frames[j].raw,points.bands),foot:stats(frames[j].raw,points.feet),
        bandChanged:differences(frames[0].raw,frames[j].raw,points.bands),footChanged:differences(frames[0].raw,frames[j].raw,points.feet),statueChanged:differences(frames[0].raw,frames[j].raw,points.kingPixels)}]))});
  }
  return {targets:placements.map(p=>p.id),statueId:ids[0].kingId,size:[W,H],results};
})();
window.picture=(sample,choices,crop)=>{
  const [x,y,w,h]=crop||[0,0,W,H],out=canvas(w*choices.length,h),c=ctx(out);
  choices.forEach((j,n)=>{c.drawImage(panels.get(sample)[j],x,y,w,h,n*w,0,w,h);});return out.toDataURL('image/jpeg',.96);
};
