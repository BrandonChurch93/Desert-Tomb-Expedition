// From the repository root: node /path/to/probe.mjs [output.json]
// No renderer, walk, route, game edits, or input replay. Dependency bundle stays in RAM.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root=process.cwd(), here=dirname(fileURLToPath(import.meta.url)), req=createRequire(join(root,'package.json'));
const read=p=>readFileSync(p), json=p=>JSON.parse(read(p));
const oid=p=>{const b=read(p);return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')};
const rawBar='public/assets/tools/prybar/prybar.glb', rawBug='public/assets/creatures/scorpion/scorpion.glb';
const inputs=['world/layout.json','config/showcase.json','src/main.ts','src/core/engine.ts','src/scenes/blockout.ts','src/scenes/mechanisms.ts','src/hands/tools.ts','src/hands/models.ts','src/hands/heroLoader.ts','src/creatures/scorpion.ts','src/creatures/scorpionLoader.ts','src/walk/live-step.ts',rawBar,rawBug];
const hashes=Object.fromEntries(inputs.map(p=>[p,oid(p)]));
// Slice complete methods verbatim, not their data or their logic. Skip the browser SDK, stadium of other scenes and renderer.
const engineSource=read('src/core/engine.ts').toString(), blockSource=read('src/scenes/blockout.ts').toString();
function method(source,signature) {
 const token='\n  '+signature+'(', a=source.indexOf(token), b=source.indexOf('\n  }',a+token.length);
 assert(a>=0&&b>a&&a===source.lastIndexOf(token),signature);return source.slice(a+1,b+4);
}
const stillTick=engineSource.match(/^export const PHASE3_STILL_TICK = \d+;$/m);assert(stillTick);
const entry=[
"export * as THREE from 'three'; export { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'; export { MeshBVH } from 'three-mesh-bvh';",
"export { ScorpionRig } from './src/creatures/scorpion'; export { resolveScorpionPartName } from './src/creatures/scorpionLoader';",
"import {ALL_TOOL_IDS,CRATE_TOOL_ROTATIONS} from './src/hands/tools'; import {setCarriedFlameBurning} from './src/hands/nearLightKnee';",
"import {CARRIED_TORCH_COLOR,CARRIED_TORCH_DECAY,CARRIED_TORCH_DISTANCE,computeStandInTorchPosition,evaluateCarriedTorchIntensity} from './src/scene/carriedTorchByPlace';",stillTick[0],
"export class Engine {",...['private mountToolsInHands','private unmountToolsFromHands','private applyHandsMotionPose','private syncCarriedTorchAndHands'].map(n=>method(engineSource,n)),"}",
"export class BlockoutScene {",method(blockSource,'syncTools'),"}",
"export { createToolSystemState, pickUpTool, syncCarriedPositions } from './src/hands/tools'; export { buildExplorerHandsPair } from './src/hands/models';",
"export { HERO_TOOL_SPECS } from './src/hands/heroLoader'; export { SCORPION_FIGHT_POS } from './src/scenes/mechanisms';",
"export { floorHeightAt, areaIdAtPosition } from './src/scenes/colliders'; export { WalkSimulation } from './src/walk/simulation';"
].join('\n');
const nativeDeps={name:'actual-three',setup(b){b.onResolve({filter:/^(three($|\/)|three-mesh-bvh$)/},a=>{
 const p=a.path==='three'?req.resolve('three').replace(/three\.cjs$/,'three.module.js'):a.path==='three-mesh-bvh'?req.resolve('three-mesh-bvh/src/index.js'):req.resolve(a.path);
 return {external:true,path:pathToFileURL(p).href};});}};
const pack=await req('esbuild').build({stdin:{contents:entry,resolveDir:root,loader:'ts'},platform:'node',target:'node20',format:'esm',bundle:true,write:false,loader:{'.woff2':'dataurl'},plugins:[nativeDeps],logLevel:'silent'});
console.error('Geometry-only test module ready:',pack.outputFiles[0].contents.length,'bytes');
process.on('uncaughtException',e=>{console.error(String(e.stack||e).replace(/data:text\/javascript;base64,[A-Za-z0-9+/=]+/g,'[in-memory bundle]').slice(0,2000));process.exit(1)});
const mod={exports:await import('data:text/javascript;base64,'+Buffer.from(pack.outputFiles[0].contents).toString('base64'))};
const {THREE:T,GLTFLoader,MeshBVH,Engine,BlockoutScene,ScorpionRig,resolveScorpionPartName,floorHeightAt,areaIdAtPosition,WalkSimulation}=mod.exports;
const cfg=json('config/showcase.json'), area=json('world/layout.json').areas.find(a=>a.id==='7'), seed=cfg.seed, hz=cfg.clock.tickHz;
const previous=[join(root,'reports/scorpion/desktop-prybar-status196/results.json'),join(here,'../status196/results.json')].map(p=>{try{return json(p)}catch{return null}}).find(Boolean);
assert(previous);assert.deepEqual([previous.trial.hits,previous.control.hits,previous.trial.hz,previous.trial.seed],[4,0,hz,seed]);
const body=Array.from(mod.exports.SCORPION_FIGHT_POS);assert.deepEqual(body,previous.trial.body);
const stations=[{name:'near',x:0.561,z:-96.765,yaw:0.232},{name:'far',x:0,z:-95.22,yaw:0}];
const pitch=new WalkSimulation(seed,hz).state.walker.pitch;
const floor=area.solids.find(s=>s.name==='Gallery floor'), floorY=floor.centre[1]+floor.size[1]/2;
const parse=async p=>{const b=read(p);return (await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;};
const barAsset=await parse(rawBar), bugAsset=await parse(rawBug);
assert.equal(barAsset.children.length,1);const hero=barAsset.children[0];assert(hero.isMesh);
const barSpec=mod.exports.HERO_TOOL_SPECS.find(s=>s.id==='prybar');assert.equal(barSpec.localPosition,undefined);assert.equal(barSpec.localScale,undefined);
barAsset.updateMatrixWorld(true);assert.deepEqual(hero.matrixWorld.elements,new T.Matrix4().elements);
const names=new Map();bugAsset.traverse(o=>{if(o.isMesh){assert(!names.has(o.name));names.set(o.name,o.geometry)}});
const rig=new ScorpionRig(seed,hz), parts=[];rig.root.traverse(o=>{if(o.isMesh){const k=resolveScorpionPartName(o.name);if(k){assert(names.has(k),k);o.geometry=names.get(k);parts.push(o);}}});
assert.equal(names.size,20);assert.equal(parts.length,34);assert.equal(new Set(parts.map(o=>resolveScorpionPartName(o.name))).size,names.size);
const tri=g=>(g.index?.count??g.attributes.position.count)/3;
const bar= new T.Group();bar.name='tool_prybar';bar.add(barAsset);
const hands=mod.exports.buildExplorerHandsPair({seed}), world=new T.Group(), toolsGroup=new T.Group();
world.add(toolsGroup,hands.root);hands.root.visible=false;toolsGroup.add(bar);
const ts=mod.exports.createToolSystemState(), torchAsset={root:new T.Group(),update(){}};
const sc={toolMeshes:new Map([['prybar',bar]]),handsPair:hands,toolsGroup,torchAsset,simTimeS:0};
const eng=Object.assign(Object.create(Engine.prototype),{blockout:sc,config:cfg,handsMotionPhaseS:0,carriedTorchActive:false,mountedToolsInHands:false,camera:new T.PerspectiveCamera()});
const sync=()=>BlockoutScene.prototype.syncTools.call(sc,ts);
const seen=o=>{for(let a=o;a;a=a.parent)if(!a.visible)return false;return true};
sync();assert.equal(seen(hero),true);assert.equal(hands.root.visible,false);
for(const id of ['torch','prybar','key'])mod.exports.pickUpTool(ts,id);
assert.equal(ts.inventory.prybar.location,'rides_at');sync();assert.equal(seen(hero),false);
mod.exports.pickUpTool(ts,'prybar','main');assert.equal(ts.inventory.key.location,'rides_at');assert.equal(ts.inventory.torch.location,'other_hand');
const V=(a)=>new T.Vector3().fromArray(a), arr=v=>v.toArray(), rnd=v=>Number(v.toFixed(7)), vec=v=>arr(v).map(rnd);
function geomCopy(g,mat) {const c=new T.BufferGeometry();c.setAttribute('position',g.attributes.position.clone());if(g.index)c.setIndex(g.index.clone());c.applyMatrix4(mat);c.boundsTree=new MeshBVH(c);return c;}
function extremity(axis,sign){const p=hero.geometry.attributes.position,vertices=[];let best=-Infinity;
  for(let i=0;i<p.count;i++){const v=new T.Vector3().fromBufferAttribute(p,i);const k=sign*v[axis];if(k>best){best=k;vertices.length=0}if(k===best)vertices.push({i,v})}
  return vertices[0];}
const hook=extremity('z',1),chisel=extremity('y',-1), placements=[];
for (const st of stations){
  eng.unmountToolsFromHands();const y=floorHeightAt(st.x,st.z);assert.equal(y,floorY);assert.equal(areaIdAtPosition(st.x,st.z),'7');
  const centre=Math.hypot(st.x-body[0],st.z-body[2]);assert(Math.abs(centre-previous.trial[st.name+'M'])<1e-8);
  mod.exports.syncCarriedPositions(ts,[st.x,y,st.z]);
  eng.camera.position.set(st.x,y+cfg.walk.eyeHeightM,st.z);eng.camera.rotation.set(pitch,st.yaw,0,'YXZ');
  for(const kind of ['desktop-unmounted','posed-mounted']){
    if(kind==='posed-mounted'){eng.mountToolsInHands(0);eng.syncCarriedTorchAndHands();}
    sync();world.updateMatrixWorld(true);
    const mounted=kind==='posed-mounted';assert.equal(bar.parent,mounted?hands.right.toolMount:toolsGroup);
    assert.equal(seen(hero),mounted);assert.equal(hands.root.visible,mounted);
    if(!mounted)assert.deepEqual(arr(bar.position),ts.positions.prybar);
    const mat=hero.matrixWorld.clone(), g=geomCopy(hero.geometry,mat);
    placements.push({kind,station:st.name,centre,visible:seen(hero),handsVisible:hands.root.visible,parent:mounted?'right hand mount':'world tool group',origin:vec(new T.Vector3().setFromMatrixPosition(mat)),g,hook:hook.v.clone().applyMatrix4(mat),chisel:chisel.v.clone().applyMatrix4(mat)});
  }
}
const I=new T.Matrix4();
// A known 0.25 m gap and a crossing provide a unit and contact control.
const boxA=geomCopy(new T.BoxGeometry(1,1,1),I);
const cal=(x)=>{const b=geomCopy(new T.BoxGeometry(1,1,1),new T.Matrix4().makeTranslation(x,0,0));return {distance:boxA.boundsTree.closestPointToGeometry(b,I,{},{}).distance,crossing:boxA.boundsTree.intersectsGeometry(b,I)}};
const apart=cal(1.25),cross=cal(0.75);assert(Math.abs(apart.distance-0.25)<1e-7&&!apart.crossing&&cross.distance<1e-7&&cross.crossing);
const rows=[], poseLog=[];
const metric=(part,m,a,b)=>({part,meters:rnd(m),onScorpion:vec(a),onBar:vec(b)});
function sample(t,act){
 const oldPos=rig.bodyGroup.position.clone(),oldRot=rig.bodyGroup.rotation.clone();
 rig.bodyGroup.position.fromArray(body);rig.bodyGroup.rotation.z=0;rig.root.updateMatrixWorld(true);
 const all=parts.map(p=>({name:p.name,g:geomCopy(p.geometry,p.matrixWorld)}));
 poseLog.push({tick:t,action:act,bodyWorld:vec(rig.bodyGroup.getWorldPosition(new T.Vector3())),yaw:rnd(rig.bodyGroup.rotation.y)});
 for(const p of placements){let surface,hookGap,chiselGap,carapace,intersections=[];
   for(const {name,g} of all){const bvh=g.boundsTree,a={},b={};
     bvh.closestPointToGeometry(p.g,I,a,b);assert(Math.abs(a.distance-a.point.distanceTo(b.point))<0.00005,name);
     const d=metric(name,a.distance,a.point,b.point);if(!surface||d.meters<surface.meters)surface=d;if(name==='scorpion_carapace')carapace=d;
     for(const side of ['hook','chisel']){const hit=bvh.closestPointToPoint(p[side]);const v=metric(name,hit.distance,hit.point,p[side]);
       if(side==='hook'&&(!hookGap||v.meters<hookGap.meters))hookGap=v;if(side==='chisel'&&(!chiselGap||v.meters<chiselGap.meters))chiselGap=v;}
     if(bvh.intersectsGeometry(p.g,I))intersections.push(name);
   }assert(surface.meters<=Math.min(hookGap.meters,chiselGap.meters)+0.00005);assert.equal(intersections.length>0,surface.meters<1e-7);
   rows.push({tick:t,action:act,station:p.station,bar:p.kind,effectiveVisible:p.visible,surface,hook:hookGap,chisel:chiselGap,carapace,intersections});
 }
 rig.bodyGroup.position.copy(oldPos);rig.bodyGroup.rotation.copy(oldRot);rig.root.updateMatrixWorld(true);
}
rig.resetToRest();sample(0,'reset');rig.setAction({action:'emerge',targetXZ:[body[0],body[2]]});
for(let i=1;i<=327;i++){if(i===241)rig.setAction({action:'hiss'});if(i===301)rig.setAction({action:'strike',strikeVariant:0});rig.step();
 if([120,240,270,300,327].includes(i))sample(i,i<=240?'emerge':i<=300?'hiss':'strike');}
const out={testedMain:'2be55f071b64f81565c220aeb949e5a701dbdfe9',inputBlobs:hashes,seed,hz,floorY,eyeHeightM:cfg.walk.eyeHeightM,pitch,stations,body,
 method:'Direct scene synchronizer check with ordinary and explicitly mounted controls. No moving player, bar swing, WebGL, screenshot or new walking test. Non-reset creature poses are controlled samples, not ordinary desktop observations.',
 toolChecks:{crateVisible:true,stowedVisible:false,drawnInventory:ts.inventory.prybar.location,torch:ts.inventory.torch.location,key:ts.inventory.key.location},
 geometry:{scorpionCanonical:names.size,articulated:parts.length,scorpionTriangles:parts.reduce((s,p)=>s+tri(p.geometry),0),barTriangles:tri(hero.geometry),hookProbe:{vertex:hook.i,local:vec(hook.v),definition:'first vertex at maximum local Z'},chiselProbe:{vertex:chisel.i,local:vec(chisel.v),definition:'first vertex at minimum local Y'}},
 calibration:{separated:apart,crossing:cross},placements:placements.map(({g,...p})=>({...p,hook:vec(p.hook),chisel:vec(p.chisel)})),poses:poseLog,rows};
assert.equal(rows.length,24);
const outPath=process.argv[2]||join(here,'results.json');writeFileSync(resolve(outPath),JSON.stringify(out,null,2)+'\n');
for(const r of rows)console.log(r.tick,r.action,r.station,r.bar,r.effectiveVisible,r.surface.part,r.surface.meters,r.hook.meters,r.chisel.meters,r.intersections.length);
console.log('Calibrated and checked',rows.length,'rows; output',outPath);
