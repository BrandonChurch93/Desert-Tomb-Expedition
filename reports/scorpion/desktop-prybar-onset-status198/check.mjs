// From the repo root: node /path/to/check.mjs [output.json] [station-x-offset] [pitch] [warmup-ticks].
// Isolated measurements, no rendered frames and no route. No inventory or damage result is injected.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import * as overlay from './integration.mjs';
const root=process.cwd(), here=dirname(fileURLToPath(import.meta.url)), req=createRequire(join(root,'package.json'));
const file=p=>fs.readFileSync(p), str=p=>file(p).toString(), digest=b=>createHash('sha256').update(b).digest('hex');
const cfg=JSON.parse(str('config/showcase.json')), layout=JSON.parse(str('world/layout.json'));
const ep='src/core/engine.ts', bp='src/scenes/blockout.ts', lp='src/walk/live-step.ts', cp=join(here,process.env.S198_MODEL||'desktop-prybar.ts');
const rawBar='public/assets/tools/prybar/prybar.glb',rawBug='public/assets/creatures/scorpion/scorpion.glb';
function method(s,k){const t='\n  '+k+'(',a=s.indexOf(t),b=s.indexOf('\n  }',a+t.length);assert(a>=0&&b>a&&a===s.lastIndexOf(t),k);return s.slice(a+1,b+4)}
const es=overlay.engine(str(ep)), bs=overlay.scene(str(bp));
const entry=[
"import * as THREE from 'three'; export {THREE}; export {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'; export {MeshBVH} from 'three-mesh-bvh';",
"import { DesktopPrybar } from 'candidate'; import {interactLive,dropHeldLive,liveNumbers,stepLiveTicks} from './src/walk/live-step'; export {stepLiveTicks,liveNumbers};",
"import {KEY_ROOM_SLABS,keyRoomSlabCentreY} from './src/scenes/colliders'; import {KEYROOM_SPIKED_CEILING} from './src/world/keyroom/spec';",
"import {applyRoomVisibility,CULL_ROOM_AREA_ID,CULL_ROOM_IDS} from './src/scene/roomCulling';",
"import {ALL_TOOL_IDS,CRATE_TOOL_ROTATIONS,createFloatingWordSprite} from './src/hands/tools'; import {setCarriedFlameBurning} from './src/hands/nearLightKnee';",
"import {CARRIED_TORCH_COLOR,CARRIED_TORCH_DECAY,CARRIED_TORCH_DISTANCE,computeStandInTorchPosition,evaluateCarriedTorchIntensity} from './src/scene/carriedTorchByPlace';",
str(ep).match(/^export const PHASE3_STILL_TICK = \d+;$/m)[0],
"export class Engine { desktopPrybar=new DesktopPrybar(); cullEye=new THREE.Vector3();",
...['private syncBlockoutVisuals','stepBlockoutLive','interactBlockout','dropHeldBlockout','private syncCarriedTorchAndHands','private placeBlockoutCamera','private cullRoomsFor'].map(k=>method(es,k)), '}', 
"export class BlockoutScene {desktopScorpionDriven=false;",...['syncFromMechanisms','syncTools','applyRoomCulling'].map(k=>method(bs,k)),'}',
"export {ScorpionRig} from './src/creatures/scorpion'; export {resolveScorpionPartName} from './src/creatures/scorpionLoader';",
"export {buildExplorerHandsPair,buildPryBar,buildPitchTorch} from './src/hands/models'; export {HERO_TOOL_SPECS,upgradeToolRootWithHero} from './src/hands/heroLoader';",
"export {SCORPION_FIGHT_POS} from './src/scenes/mechanisms'; export {floorHeightAt,areaIdAtPosition,buildLayoutColliders} from './src/scenes/colliders';",
"export {WalkSimulation} from './src/walk/simulation'; export {FixedClock} from './src/core/clock'; export {bindDesktopControls} from './src/ui/desktop-controls';"
].join('\n');
const plugins=[{name:'ram',setup(b){
 b.onResolve({filter:/^candidate$/},()=>({path:cp,namespace:'candidate'}));
 b.onLoad({filter:/.*/,namespace:'candidate'},()=>({contents:str(cp),loader:'ts',resolveDir:join(root,'src/walk')}));
 b.onLoad({filter:/\/src\/walk\/live-step\.ts$/},()=>({contents:overlay.live(str(lp)),loader:'ts',resolveDir:join(root,'src/walk')}));
 b.onResolve({filter:/^(three($|\/)|three-mesh-bvh$)/},a=>({external:true,path:pathToFileURL(a.path==='three'?req.resolve('three').replace(/three\.cjs$/,'three.module.js'):a.path==='three-mesh-bvh'?req.resolve('three-mesh-bvh/src/index.js'):req.resolve(a.path)).href}));
}}];
process.on('uncaughtException',e=>{console.error(String(e.stack||e).replace(/data:text\/javascript;base64,[A-Za-z0-9+/=]+/g,'[RAM bundle]').slice(0,2000));process.exit(1)});
const pack=await req('esbuild').build({stdin:{contents:entry,resolveDir:root,loader:'ts'},platform:'node',target:'node20',format:'esm',bundle:true,write:false,loader:{'.woff2':'dataurl'},plugins,logLevel:'silent'});
const p=await import('data:text/javascript;base64,'+Buffer.from(pack.outputFiles[0].contents).toString('base64')),T=p.THREE;
const seed=cfg.seed,hz=cfg.clock.tickHz,area=layout.areas.find(x=>x.id==='7'),floor=area.solids.find(x=>x.name==='Gallery floor'),fy=floor.centre[1]+floor.size[1]/2;
const parse=async f=>{const b=file(f);return (await new p.GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;};
const barSrc=await parse(rawBar),bugSrc=await parse(rawBug),names=new Map();bugSrc.traverse(o=>{if(o.isMesh)names.set(o.name,o.geometry)});
const spec=p.HERO_TOOL_SPECS.find(s=>s.id==='prybar');assert.equal(names.size,20);assert(!spec.localPosition&&!spec.localScale);
const ids=x=>x.toArray().map(n=>Number(n.toFixed(7))), eps=(a,b)=>Math.abs(a-b)<1e-8, rv=n=>Number(n.toFixed(8));
const wcopy=new WeakMap(), boxGap=(a,b)=>Math.hypot(...['x','y','z'].map(k=>Math.max(0,b.min[k]-a.max[k],a.min[k]-b.max[k])));
const origin=new T.Matrix4().makeTranslation(0,0,96),I=new T.Matrix4(),v=new T.Vector3(),mat=new T.Matrix4();
function bake(o){
 let h=wcopy.get(o);if(!h){const g=new T.BufferGeometry();g.setAttribute('position',o.geometry.attributes.position.clone());if(o.geometry.index)g.setIndex(o.geometry.index.clone());g.boundsTree=new p.MeshBVH(g);h={g};wcopy.set(o,h);}
 const g=h.g,src=o.geometry.attributes.position,dst=g.attributes.position;mat.multiplyMatrices(origin,o.matrixWorld);
 for(let i=0;i<dst.count;i++){v.fromBufferAttribute(src,i).applyMatrix4(mat);dst.setXYZ(i,v.x,v.y,v.z);}
 g.computeBoundingBox();g.boundsTree.refit();return g;
}
function metric(a,os){
 const g=bake(a),sorted=os.map(o=>{const q=bake(o);return {o,q,lb:boxGap(g.boundingBox,q.boundingBox)}}).sort((a,b)=>a.lb-b.lb);
 let gap=Infinity,closest=null;const overlaps=[];
 for(const {o,q,lb} of sorted){if(lb>gap+1e-6)break;const x={},y={};
  if(g.boundsTree.intersectsGeometry(q,I))overlaps.push(o.name);
  const h=g.boundsTree.closestPointToGeometry(q,I,x,y,0.00000001);
  assert(h&&Math.abs(h.distance-x.point.distanceTo(y.point))<3e-5);
  if(h.distance<gap){gap=h.distance;closest={part:o.name,barFace:x.faceIndex,partFace:y.faceIndex,bar:ids(x.point.clone().sub(new T.Vector3(0,0,96))),body:ids(y.point.clone().sub(new T.Vector3(0,0,96)))};}
 }
 return {gapM:rv(gap),parts:overlaps,closest};
}
const ca=new T.Mesh(new T.BoxGeometry(1,1,1)),cb=new T.Mesh(new T.BoxGeometry(1,1,1));cb.name='known cube';const cal=x=>{cb.position.x=x;cb.updateMatrixWorld();return metric(ca,[cb]);};
const cals=[cal(1.25),cal(.75)];assert(eps(cals[0].gapM,.25)&&!cals[0].parts.length&&cals[1].parts.length&&cals[1].gapM===0);
class Evt{h=new Map();addEventListener(k,f){this.h.set(k,[...(this.h.get(k)||[]),f]);}fire(k,e={}){for(const f of this.h.get(k)||[])f(e)}}
const tri=g=>(g.index?.count??g.attributes.position.count)/3;
const visible=(o,cam)=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return o.layers.test(cam.layers)};
const noop=new Proxy({},{get:()=>()=>{}}),empty={forward:0,right:0,turn:0,run:false};
const defaultPitch=new p.WalkSimulation(seed,hz).state.walker.pitch;
const warm=Number(process.argv[5]||300), xOffset=Number(process.argv[3]||0),pitch=Number(process.argv[4]??defaultPitch), sideYaw=Number(process.env.S198_YAW||0);
function build(){
 const sim=new p.WalkSimulation(seed,hz),s=sim.state,m=s.mechanisms,e=new p.Engine(),b=new p.BlockoutScene();
 const scene=new T.Scene(),gallery=new T.Group(),tools=new T.Group(),hg=new T.Group(),rig=new p.ScorpionRig(seed,hz),hands=p.buildExplorerHandsPair({seed}),bar=p.buildPryBar({seed}).root,torch=p.buildPitchTorch({seed});
 scene.add(gallery,tools,hg);gallery.add(rig.root);hg.add(hands.root);hands.root.visible=false;tools.add(bar,torch.root);
 const ba=barSrc.clone(true),hero=ba.children[0];assert(hero.isMesh);ba.name='hero_tool_prybar';hero.userData={...hero.userData,heroTool:true,toolId:'prybar'};p.upgradeToolRootWithHero(bar,{spec,root:ba});
 const parts=[];rig.root.traverse(o=>{if(!o.isMesh)return;const k=p.resolveScorpionPartName(o.name);if(!k)return;assert(names.has(k));o.geometry=names.get(k);o.userData.heroAsset='blender_scorpion_r1';parts.push(o)});
 assert.equal(parts.length,34);assert.equal(tri(hero.geometry),4176);assert.equal(parts.reduce((n,x)=>n+tri(x.geometry),0),15996);
 Object.assign(b,{refs:{scorpionMesh:rig.bodyGroup},scorpionRig:rig,areas:new Map([['7',{group:gallery}]]),handsPair:hands,toolsGroup:tools,torchAsset:torch,toolMeshes:new Map([['prybar',bar],['torch',torch.root]]),
 colliders:p.buildLayoutColliders(),simTimeS:0,rampUnit:noop,pillarsUnit:noop,treasuryUnit:noop,bridgeUnit:{breakableDeck:{planks:[],setDeployed(){}},blades:[],setFiresLit(){}},keyroomUnit:noop,galleryUnit:noop,burialUnit:noop,escapeUnit:noop,mechanismsSync(){},messageSprites:new Map(),messagesGroup:new T.Group()});
 const cam=new T.PerspectiveCamera(60,16/9,.05,200);Object.assign(e,{mode:'live',sceneKind:'blockout',scene,config:cfg,walkSim:sim,blockout:b,camera:cam,clock:new p.FixedClock(cfg.clock),roomCullingEnabled:true,sessionRig:null,readingTestView:null,readingTestCamera:null,customCamera:null,handsMotionPhaseS:0,carriedTorchActive:false,mountedToolsInHands:false});
 const events=new Evt(),canvas=new Evt(),held=new Set(),uses=[],looks=[];canvas.ownerDocument={pointerLockElement:null};let dx=0,dy=0;
 p.bindDesktopControls(canvas,events,held,{dismissNote(){},use(){uses.push({...e.interactBlockout(),tick:s.tick,hits:m.scorpionHitsTaken})},drop(){uses.push({...e.dropHeldBlockout(),tick:s.tick,hits:m.scorpionHitsTaken})},look(x,y){dx-=x*.0025;dy-=y*.0025;looks.push([x,y])}});
 const step=(n,ext={})=>{e.stepBlockoutLive({...empty,yawDelta:dx,pitchDelta:dy,...ext},n);dx=dy=0;};
 const down=(rep=false)=>events.fire('keydown',{code:'KeyE',repeat:rep}),up=()=>events.fire('keyup',{code:'KeyE'}),press=()=>{down();up()},click=(x=0,y=0)=>{canvas.fire('mousedown');if(x||y)events.fire('mousemove',{movementX:x,movementY:y});events.fire('mouseup');canvas.fire('click');};
 const at=(x,z,yaw=0,pp=defaultPitch)=>{const y=p.floorHeightAt(x,z);s.areaId=p.areaIdAtPosition(x,z);Object.assign(s.walker,{x,z,y,eyeY:y+cfg.walk.eyeHeightM,yaw,pitch:pp});if(s.areaId==='7')assert.equal(y,fy)};
 const final=()=>{e.placeBlockoutCamera();e.cullRoomsFor(cam);scene.updateMatrixWorld(true)};
 return {sim,s,m,e,b,rig,hands,bar,torch,hero,parts,cam,scene,uses,looks,held,step,at,final,click,press,down,up};
}
function batch(){
 const d=build();d.at(0,-95.22,.1,.05);const old={...d.s.walker};d.click(-8,4);const once=d.uses.length===0;d.step(5,{headShift:[.04,-.03]});d.final();
 const w=d.s.walker,diff=[w.yaw-old.yaw,w.pitch-old.pitch,w.x-old.x,w.z-old.z];const target=[.020,-.010,.04,-.03];
 assert(once&&diff.every((n,i)=>eps(n,target[i])));assert.equal(d.s.tick,5);assert.equal(d.e.clock.tick,5);
 return {ticks:5,delta:diff.map(rv),target,dragDidNotUse:once,source:'headShift supplied directly; look deltas from production drag handler',walker:[w.x,w.eyeY,w.z],camera:ids(d.cam.position)};
}
const results={method:'Fixed desktop inputs on synthetic event targets; production methods, parsed hero GLBs, real scorpion rig and explorer hand rig. Other rooms use inert visual receivers; no WebGL, screen pixels or route.',settings:{seed,hz,warm,xOffset,pitch,sideYaw},geometry:{barTriangles:4176,scorpionTriangles:15996,parts:34,uniqueGeometries:20},calibration:cals.map(r=>({gapM:r.gapM,intersected:!!r.parts.length})),batch:batch(),variants:[],inputs:Object.fromEntries([ep,bp,lp,'src/ui/desktop-controls.ts','src/creatures/scorpion.ts','src/hands/models.ts',rawBug,rawBar,'world/layout.json','config/showcase.json',cp,join(here,'integration.mjs')].map(f=>[f.startsWith(here)?f.slice(here.length+1):f,digest(file(f))]))};
const out=process.argv[2]||join(here,'measurements.json'),save=()=>fs.writeFileSync(out,JSON.stringify(results,null,2)+'\n');
function run(name,x,z,yaw,pp){
 const d=build(),{s,m,e,hero,parts,hands,bar,rig,cam}=d,rows=[],checks=[],input=[],check=(label,ok)=>checks.push({label,pass:!!ok}),attempt=(label,fn)=>{const n=d.uses.length,h=m.scorpionHitsTaken;fn();const r=d.uses[n]||{action:'no_dispatch',tick:s.tick,hits:m.scorpionHitsTaken};input.push({label,...r,delta:m.scorpionHitsTaken-h});return r.action;};
 for(const [id,fn] of [['torch',d.click],['prybar',d.press],['key',d.click]]){const pos=s.tools.positions[id];d.at(pos[0],pos[2]);check('production pickup '+id,attempt('pick up '+id,fn)==='pickup'&&d.uses.at(-1).detail==='Picked up '+id&&m.scorpionHitsTaken===0);}
 check('bar on belt; torch and key in hands',s.tools.inventory.prybar.location==='rides_at'&&s.tools.inventory.key.location==='main_hand'&&s.tools.inventory.torch.location==='other_hand');
 d.at(.561,-96.765,.232);d.step(warm);d.final();const bodyAtDraw=ids(rig.bodyGroup.getWorldPosition(new T.Vector3()));
 check('no score on emergence',m.scorpionEmerged&&m.scorpionHitsTaken===0);check('deliberate draw',attempt('draw from belt',d.click)==='draw_prybar');d.final();const drawTick=s.tick,drawRows=[];
 const snapshot=()=>{d.final();assert(rig.root.parent);const vis=parts.filter(q=>visible(q,cam));assert.equal(vis.length,34);
  const q=metric(hero,vis),hh=visible(hero,cam)&&visible(hands.root,cam)&&bar.parent===hands.right.toolMount;
  return {tick:s.tick,age:s.tick-drawTick,hits:m.scorpionHitsTaken,barInDrawTree:hh,bar:ids(hero.getWorldPosition(new T.Vector3())),body:ids(rig.bodyGroup.getWorldPosition(new T.Vector3())),pose:e.desktopPrybar.lastAction,...q};};
 drawRows.push(snapshot());for(let i=0;i<12;i++){d.step(1);drawRows.push(snapshot())}check('draw never damages',drawRows.every(r=>!r.hits));
 check('torch stays in other hand; key goes to belt',s.tools.inventory.torch.location==='other_hand'&&s.tools.inventory.key.location==='rides_at');
 d.at(x,z,yaw,pp);d.step(0);d.final();
 check('deliberate use starts a swing',attempt('begin swing',d.down)==='swing_prybar');const swingTick=s.tick;
 check('trailing drag while held is suppressed',attempt('six-pixel drag and its click',()=>d.click(0,6))==='no_dispatch');
 // Return gaze to the measured station by an equal and opposite real drag. The two deltas are consumed on this batch.
 check('opposite drag also suppressed',attempt('opposite drag and its click',()=>d.click(0,-6))==='no_dispatch');
 check('duplicate click same tick rejected',attempt('extra clean click',d.click)==='recovering');
 rows.push(snapshot());for(let i=1;i<=39;i++){
  if(i===3||i===20||i===38)check('held E at '+i+' did not dispatch',attempt('OS repeat '+i,()=>d.down(true))==='no_dispatch'&&d.held.has('KeyE'));
  if(i===25)check('fresh click during recovery rejected',attempt('extra recovery click',d.click)==='recovering');
  d.step(1);rows.push(snapshot());
 }
 d.up();const active=rows.filter(q=>q.tick-swingTick>7.2&&q.tick-swingTick<=18),touch=rows.filter(q=>q.parts.length&&q.barInDrawTree),activeTouch=active.filter(q=>q.parts.length&&q.barInDrawTree),damage=rows.filter((q,i)=>i&&q.hits>rows[i-1].hits);
 const closest=rows.reduce((a,b)=>a.gapM<=b.gapM?a:b),minDrive=active.reduce((a,b)=>a.gapM<=b.gapM?a:b);
 const core={name,station:{x,z,yaw,pitch:pp},bodyAtDraw,drawTick,swingTick,checks,input,drawRows,rows,firstTouch:touch[0]?.tick??null,firstActiveTouch:activeTouch[0]?.tick??null,damageTicks:damage.map(q=>q.tick),overlapTicks:touch.map(q=>q.tick),activeOverlapTicks:activeTouch.map(q=>q.tick),hits:m.scorpionHitsTaken,minGapM:closest.gapM,minDriveGapM:minDrive.gapM,drawMaxHits:Math.max(...drawRows.map(q=>q.hits)),drawIntersections:drawRows.filter(r=>r.barInDrawTree&&r.parts.length).map(r=>r.tick),events:s.events.filter(x=>x.detail?.startsWith('Desktop pry bar:')),setbacks:s.danger.setBackCount};
 check('bar in final scene during swing',rows.every(q=>q.barInDrawTree));check('damage never without visible triangle contact',damage.every(q=>q.barInDrawTree&&q.parts.length));check('no second damage',m.scorpionHitsTaken<=1);
 results.variants.push(core);save();console.log(JSON.stringify({name,bodyAtDraw,first:core.firstTouch,firstDrive:core.firstActiveTouch,damage:core.damageTicks,overlap:core.overlapTicks,minDrive:core.minDriveGapM,min:core.minGapM,closest:minDrive.closest,drawTouch:core.drawIntersections,failed:checks.filter(c=>!c.pass)}));
}
run(xOffset||sideYaw?'offset near':'near',.561+xOffset,-96.765,.232+sideYaw,pitch);
if(!process.env.S198_NEAR_ONLY)run('far control',0,-95.22,0,pitch);
console.log('Saved',out);
