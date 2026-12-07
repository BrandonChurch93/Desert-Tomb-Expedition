// Run from the game's repository root. Stock must finish before candidate is admitted.
// Usage: node controls.mjs stock|candidate path/to/result.json
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {packFromProject,holdModelIO} from './asset-transport.mjs';
import {worldContact} from './world-contact.mjs';

const [mode,out]=process.argv.slice(2),root=process.cwd(),here=path.dirname(fileURLToPath(import.meta.url));
assert(['stock','candidate'].includes(mode)&&out);
const stock=mode==='stock',req=createRequire(path.join(root,'package.json'));
const read=f=>fs.readFileSync(f,'utf8'),json=f=>JSON.parse(read(f)),hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const sanitize=e=>String(e.stack||e).replace(/data:text\/javascript;base64,[A-Za-z0-9+/=]+/g,'[project bundle]').slice(0,2300);
process.on('uncaughtException',e=>{console.error(sanitize(e));process.exit(1)});
const cfg=json('config/showcase.json'),layout=json('world/layout.json'),seed=cfg.seed,hz=cfg.clock.tickHz;
const floor=layout.areas.find(x=>x.id==='7').solids.find(x=>x.name==='Gallery floor'),fy=floor.centre[1]+floor.size[1]*.5;
const main=read('src/main.ts');
const liveEntry=main.slice(main.indexOf('// Full 10-area expedition world:'));
function segment(a,b){const i=liveEntry.indexOf(a),j=liveEntry.indexOf(b,i);assert(i>=0&&j>i&&liveEntry.indexOf(a,i+1)<0,a);return liveEntry.slice(i,j)}
// Compile the actual callbacks and frame input calculation from the entry point. Instrument
// the return of the engine handler on the instance, without changing the return or the call.
const wiring=segment('    bindDesktopControls(engine.renderer.domElement','\n  }\n\n  let drawn = 0');
const consume=segment("      const f = (held.has('KeyW')",'\n    } else if (ticks > 0)');
const entry=[
 "import * as THREE from 'three'; export {THREE};export {MeshBVH} from 'three-mesh-bvh';export {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';",
 "export {Engine,verticalFovFromHorizontal} from './src/core/engine';export {BlockoutScene} from './src/scenes/blockout';",
 "export {buildExplorerHandsPair,buildPryBar,buildPitchTorch} from './src/hands/models';export {HERO_TOOL_SPECS,loadHeroTool,upgradeToolRootWithHero} from './src/hands/heroLoader';",
 "export {ScorpionRig} from './src/creatures/scorpion';export {loadScorpionHeroIntoRig} from './src/creatures/scorpionLoader';",
 "export {floorHeightAt,areaIdAtPosition,buildLayoutColliders} from './src/scenes/colliders';export {WalkSimulation} from './src/walk/simulation';",
 "import {bindDesktopControls} from './src/ui/desktop-controls';export function wire(engine,window){const held=new Set();let yawDelta=0,pitchDelta=0,noteUp=false;const say=()=>{};",
 wiring,'return ticks=>{',consume,'};}'].join('\n');

const candidateDir=process.env.PRYBAR_PROOF_198||path.resolve(root,'reports/scorpion/desktop-prybar-onset-status198');
const guard=path.join(candidateDir,'guard/desktop-prybar-guard.ts');
const extensions=[{name:'renderer-forbidden',setup(b){
 b.onResolve({filter:/^@iwsdk\/core$/},()=>({path:'world',namespace:'no-gpu'}));
 b.onLoad({filter:/.*/,namespace:'no-gpu'},()=>({contents:"export const World={create(){throw Error('No renderer in this test')}}",loader:'js'}));
}}];
if(!stock){
 const baseline=json(path.join(path.dirname(out),'stock.json'));assert.equal(baseline.mode,'stock');assert.equal(baseline.complete,true);
 const overlay=await import(pathToFileURL(path.join(candidateDir,'integration.mjs')));
 extensions.push({name:'candidate-only-in-memory',setup(b){
  b.onResolve({filter:/^..\/walk\/desktop-prybar$/},()=>({path:'guard',namespace:'candidate'}));
  b.onLoad({filter:/.*/,namespace:'candidate'},()=>({contents:read(guard),loader:'ts',resolveDir:path.join(root,'src/walk')}));
  for(const [filter,fn] of [[/\/src\/core\/engine\.ts$/,overlay.engine],[/\/src\/scenes\/blockout\.ts$/,overlay.scene],[/\/src\/walk\/live-step\.ts$/,overlay.live]])
   b.onLoad({filter},a=>({contents:fn(read(a.path)),loader:'ts',resolveDir:path.dirname(a.path)}));
 }});
}
const p=await packFromProject(entry,root,req,{plugins:extensions}),T=p.THREE,rv=n=>+n.toFixed(7);
const v3=o=>o.getWorldPosition(new T.Vector3()).toArray().map(rv);
const on=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true};
const collect=(o,fn)=>{const a=[];o.traverse(v=>{if(fn(v))a.push(v)});return a};
const noArt=new Proxy({},{get:()=>()=>{}});
class Target extends EventTarget{fire(type,props={}){this.dispatchEvent(Object.assign(new Event(type),props))}}
const near={x:.561,z:-96.765,yaw:.232},offset={...near,x:.661};
const inv=s=>Object.fromEntries(['torch','prybar','key'].map(k=>[k,s.tools.inventory[k].location]));
const sources=['src/main.ts','src/core/engine.ts','src/scenes/blockout.ts','src/ui/desktop-controls.ts','src/ui/drag-click-guard.ts','src/walk/live-step.ts','src/hands/models.ts','src/hands/loader.ts','src/hands/heroLoader.ts','src/creatures/scorpion.ts','src/creatures/scorpionLoader.ts','world/layout.json','config/showcase.json','public/assets/hands/hand_right.glb','public/assets/hands/hand_left.glb','public/assets/tools/prybar/prybar.glb','public/assets/creatures/scorpion/scorpion.glb'];
const result={mode,complete:false,proof:'Synthetic events through the production live handlers. Placed stations; not a rendered walk. No inventory, attack, contact or damage injected.',sourceSHA256:Object.fromEntries(sources.map(f=>[f,hash(f)])),trials:[]};
if(!stock)result.candidateSHA256={adapter:hash(path.join(candidateDir,'integration.mjs')),guard:hash(guard)};
const save=()=>fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');

async function fixture(){
 const sim=new p.WalkSimulation(seed,hz),s=sim.state,m=s.mechanisms;
 const e=new p.Engine(cfg,{seed,preset:'preview',tier:'rough',mode:'live',scene:'blockout'}),b=Object.create(p.BlockoutScene.prototype);
 const scene=e.scene,cam=e.camera,gal=new T.Group(),tg=new T.Group(),hg=new T.Group(),rig=new p.ScorpionRig(seed,hz);
 const torch=p.buildPitchTorch({seed}),bar=p.buildPryBar({seed}).root;
 const io=holdModelIO(T,p.GLTFLoader,root),orig=p.GLTFLoader.prototype.load;
 let hands,loadedRig;
 try{
  p.GLTFLoader.prototype.load=function(url,ok,_progress,bad){this.loadAsync(url).then(ok,bad)};
  hands=p.buildExplorerHandsPair({seed});
  const reqBar=p.loadHeroTool(p.HERO_TOOL_SPECS.find(q=>q.id==='prybar')).then(v=>p.upgradeToolRootWithHero(bar,v));
  const reqRig=p.loadScorpionHeroIntoRig(rig.root);
  for(const url of ['/assets/hands/hand_left.glb','/assets/hands/hand_right.glb','/assets/tools/prybar/prybar.glb','/assets/creatures/scorpion/scorpion.glb'])await io.release(url);
  await Promise.all([hands.handsReady,reqBar]);loadedRig=await reqRig;io.done();
 }finally{p.GLTFLoader.prototype.load=orig;io.restore()}
 scene.add(gal,tg,hg);gal.add(rig.root);hg.add(hands.root);hands.root.visible=false;tg.add(bar,torch.root);
 const parts=collect(rig.root,o=>o.isMesh&&o.userData.heroAsset==='blender_scorpion_r1'),bars=collect(bar,o=>o.isMesh&&o.userData.heroTool===true&&o.userData.toolId==='prybar'),skins=collect(hands.right.root,o=>o.isSkinnedMesh);
 const tris=g=>(g.index?.count??g.attributes.position.count)/3;
 assert.equal(loadedRig.swappedMeshes,34);assert.equal(parts.length,34);assert.equal(bars.length,1);assert.equal(skins.length,3);
 assert.equal(tris(bars[0].geometry),4176);assert.equal(parts.reduce((n,o)=>n+tris(o.geometry),0),15996);
 Object.assign(b,{refs:{scorpionMesh:rig.bodyGroup},scorpionRig:rig,desktopScorpionDriven:false,areas:new Map([['7',{group:gal}]]),handsPair:hands,toolsGroup:tg,handsGroup:hg,torchAsset:torch,toolMeshes:new Map([['prybar',bar],['torch',torch.root]]),colliders:p.buildLayoutColliders(),simTimeS:0,rampUnit:noArt,pillarsUnit:noArt,treasuryUnit:noArt,bridgeUnit:{breakableDeck:{planks:[],setDeployed(){}},blades:[],setFiresLit(){}},keyroomUnit:noArt,galleryUnit:noArt,burialUnit:noArt,escapeUnit:noArt,mechanismsSync(){},messageSprites:new Map(),messagesGroup:new T.Group()});
 const canvas=new Target(),events=new Target();canvas.ownerDocument={pointerLockElement:null};
 e.walkSim=sim;e.blockout=b;e.renderer={domElement:canvas};
 cam.near=.05;cam.far=360;cam.aspect=16/9;cam.fov=p.verticalFovFromHorizontal(cfg.formats.captureFovDegrees,cam.aspect);cam.updateProjectionMatrix();
 const calls=[];for(const name of ['interactBlockout','dropHeldBlockout']){
  const orig=e[name].bind(e);e[name]=(...args)=>{const r=orig(...args);calls.push({method:name,...r});return r};
 }
 const frame=p.wire(e,events);
 const key=(code,repeat=false)=>{events.fire('keydown',{code,repeat});events.fire('keyup',{code})};
 const mouse=(dx=0,dy=0)=>{canvas.fire('mousedown');if(dx||dy)events.fire('mousemove',{movementX:dx,movementY:dy});events.fire('mouseup');canvas.fire('click')};
 function at(x,z,yaw=0){const y=p.floorHeightAt(x,z);Object.assign(s.walker,{x,z,y,eyeY:y+cfg.walk.eyeHeightM,yaw,pitch:0});s.areaId=p.areaIdAtPosition(x,z);if(s.areaId==='7')assert.equal(y,fy)}
 function pose(){e.placeBlockoutCamera();e.cullRoomsFor(cam);scene.updateMatrixWorld(true)}
 return {e,b,s,m,sim,cam,bar,hands,skins,parts,hero:bars[0],rig,calls,frame,pose,at,key,mouse};
}
function recordPose(d,measure){
 d.pose();const {cam,hands,skins,bar,hero,parts}=d;
 const attached=bar.parent===hands.right.toolMount,shown=on(hero)&&hero.layers.test(cam.layers),shownHand=skins.filter(o=>on(o)&&o.layers.test(cam.layers));
 const actuallyUsed=shown&&attached&&shownHand.length>0;
 const row={tick:d.s.tick,hits:d.m.scorpionHitsTaken,handMeshCount:shownHand.length,heldBarInScene:actuallyUsed,barParent:bar.parent?.name||'(world tools)',barPosition:v3(hero),rightHandPosition:v3(hands.right.root),bodyPosition:v3(d.rig.bodyGroup),camera:{eye:v3(cam),pitch:rv(cam.rotation.x),yaw:rv(cam.rotation.y),vfovDeg:rv(cam.fov)},gapM:null,contacts:[]};
 if(measure&&actuallyUsed){const targets=parts.filter(o=>on(o)&&o.layers.test(cam.layers));assert.equal(targets.length,34);Object.assign(row,measure(hero,targets,cam))}
 return row;
}
async function trial(name,point,lookDown,swap){
 const d=await fixture(),{s,m,e,bar,hero,hands,cam}=d,input=[];const measure=worldContact(T,p.MeshBVH);
 function act(label,fn){const i=d.calls.length,h=m.scorpionHitsTaken,tick=s.tick,before=inv(s),sw=e.desktopPrybar?.swing??0;fn();const calls=d.calls.slice(i);
  const row={label,tick,before,calls,after:inv(s),hitsAdded:m.scorpionHitsTaken-h,swingsAdded:(e.desktopPrybar?.swing??0)-sw};input.push(row);return row}
 const E=()=>d.key('KeyE'),Q=()=>d.key('KeyQ'),click=()=>d.mouse();
 function get(id,fn){const pos=s.tools.positions[id];d.at(pos[0],pos[2]);const r=act('pickup '+id,fn);assert.equal(r.calls[0]?.detail,'Picked up '+id)}
 // Park a real object using a production pickup and Q, four metres away from the near station.
 // It gives both versions a competing use target later without altering any inventory field.
 get('disc',E);d.at(.56,-92.0,Math.PI);assert.match(act('park disc with Q',Q).calls[0]?.detail??'',/Dropped disc/);
 get('torch',click);get('prybar',E);get('key',click);assert.deepEqual(inv(s),{torch:'other_hand',prybar:'rides_at',key:'main_hand'});
 d.at(near.x,near.z,near.yaw);d.frame(300);d.pose();assert(m.scorpionEmerged&&!m.scorpionHitsTaken);
 const pre=recordPose(d,null),draw=act('draw from belt',swap?click:E),drawStart=recordPose(d,null);
 const drawing=[];for(let i=1;i<=12;i++){d.frame(1);if(i===6||i===12)drawing.push(recordPose(d,null))}
 d.at(point.x,point.z,point.yaw);d.pose();
 const priorPitch=cam.rotation.x,priorYaw=cam.rotation.y;
 const drag=act('drag to look, including trailing click',()=>d.mouse(-8,lookDown||6));
 d.frame(0);d.pose();const rotated=[rv(cam.rotation.y-priorYaw),rv(cam.rotation.x-priorPitch)];
 assert.equal(drag.calls.length,0);assert.equal(drag.swingsAdded,0);
 // Undo the small horizontal turn; keep a prescribed downward pitch only in the look-down case.
 const counter=act('restore yaw with a second drag',()=>d.mouse(8,lookDown?0:-6));d.frame(0);d.pose();
 assert.equal(counter.calls.length,0);assert(Math.abs(cam.rotation.y-point.yaw)<1e-9);assert(Math.abs(cam.rotation.x+(lookDown||0)*.0025)<1e-9);
 const swing=act('one deliberate strike',swap?E:click),swingTick=s.tick,rows=[recordPose(d,measure)];
 for(let i=1;i<=38;i++){
  d.frame(1);rows.push(recordPose(d,measure));
  if(i===4)act('operating-system key repeat',()=>d.key('KeyE',true));
  if(i===24)act('click during recovery',click);
 }
 const ready=recordPose(d,null),atRest=drawing.at(-1);
 const handRecoveryDeltaM=new T.Vector3(...ready.rightHandPosition).distanceTo(new T.Vector3(...atRest.rightHandPosition));
 // Return to the Q-dropped disc: an ordinary use wins even if a fresh attack could otherwise start.
 const pos=s.tools.positions.disc;d.at(pos[0],pos[2],0);d.pose();assert.equal(s.areaId,'7');
 const priority=act('nearby disc takes priority',click);assert.equal(priority.calls[0]?.detail,'Picked up disc');assert.equal(priority.swingsAdded,0);
 // Drop the disc, then reselect/draw the bar at the original station and drop the held object with Q.
 act('drop disc at its station',Q);d.at(near.x,near.z,near.yaw);d.frame(1);d.pose();
 const redraw=act('select bar after use',E);d.frame(12);d.pose();
 const beforeDrop=inv(s),drop=act('Q drop after selection',Q);d.frame(1);d.pose();const afterDrop={inventory:inv(s),attached:bar.parent===hands.right.toolMount,barVisibleInWorld:on(hero),groundPosition:[...s.tools.positions.prybar]};
 const hits=rows.filter((r,i)=>i>0&&r.hits>rows[i-1].hits);
 const drive=rows.filter(r=>r.tick-swingTick>7.2&&r.tick-swingTick<=18),gaps=drive.filter(r=>r.gapM!==null);
 const touches=drive.filter(r=>r.contacts.length),contactSummary=touches.map(r=>({tick:r.tick,hits:r.hits,points:r.contacts.length,inFrame:r.contacts.filter(c=>c.inFrame).length,yFromTopRange:[Math.min(...r.contacts.map(c=>c.screen[1])),Math.max(...r.contacts.map(c=>c.screen[1]))],parts:[...new Set(r.contacts.map(c=>c.part))]}));
 return {name,point,lookDownPixels:lookDown,stationaryPitch:rv(rows[0].camera.pitch),drawInput:swap?'clean click':'E',swingInput:swap?'E':'clean click',pre,drawStart,drawing,input,dragDeltaRad:rotated,drawAction:draw.calls[0]?.action,swingAction:swing.calls[0]?.action,emerged:true,damageTicks:hits.map(r=>r.tick),totalHits:rows.at(-1).hits,minDriveGapM:gaps.length?Math.min(...gaps.map(r=>r.gapM)):null,contactSummary,readyAt:ready.tick,recoveryLocalPosition:ready.rightHandPosition,worldPositionDifferenceFromDrawEndM:rv(handRecoveryDeltaM),rightLocalRest:[...hands.right.root.position.toArray()].map(rv),priority:priority.calls[0],redraw:redraw.calls[0],beforeDrop,drop:drop.calls[0],afterDrop,rows};
}
async function run(){
 // Independent metre and camera control: front-facing intersecting cubes in frame, disjoint cubes 25 cm apart.
 const a=new T.Mesh(new T.BoxGeometry(1,1,1)),b=new T.Mesh(new T.BoxGeometry(1,1,1)),cam=new T.PerspectiveCamera(43,16/9,.05,360);
 cam.position.set(0,0,3);cam.updateMatrixWorld(true);const ruler=worldContact(T,p.MeshBVH);
 b.position.set(1.25,0,0);b.updateMatrixWorld(true);const gap=ruler(a,[b],cam);assert.equal(gap.gapM,.25);assert.equal(gap.contacts.length,0);
 b.position.set(.7,.09,.1);b.updateMatrixWorld(true);const overlap=ruler(a,[b],cam);assert.equal(overlap.gapM,0);assert(overlap.contacts.length&&overlap.contacts.every(c=>c.inFrame));
 result.calibration={knownGapM:gap.gapM,knownOverlapM:overlap.gapM,knownInFramePoints:overlap.contacts.length};
 for(const [n,station,pixels,swap] of [['level',near,0,false],['offset10cm',offset,0,true],['lookDown',near,200,false]]){
  const r=await trial(n,station,pixels,swap);result.trials.push(r);save();
  console.log(JSON.stringify({mode,name:n,draw:r.drawAction,swing:r.swingAction,hit:r.damageTicks,minGap:r.minDriveGapM,contacts:r.contactSummary,priority:r.priority.detail,drop:r.drop.detail,after:r.afterDrop.inventory}));
 }
 result.complete=true;save();
}
try{await run()}catch(e){console.error(sanitize(e));process.exitCode=1}
