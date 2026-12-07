// From the repository root: node /path/to/this/run.mjs
// Uses ordinary desktop handlers, but fixed player stations and no browser or renderer.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const root=process.cwd(), here=dirname(fileURLToPath(import.meta.url));
const req=createRequire(join(root,'package.json')), {build}=req('esbuild');
const config=JSON.parse(readFileSync('config/showcase.json','utf8'));
const rel='src/walk/live-step.ts', hash=f=>execFileSync('git',['hash-object',f],{encoding:'utf8'}).trim();
assert.equal(hash(rel),'41125dd9db64db3c85db99e01c48992dd01cc268');
const revised=execFileSync('patch',['--silent','--output=-',rel,join(here,'candidate.patch')],{encoding:'utf8'});
const src="export * from './src/walk/live-step'; export {WalkSimulation} from './src/walk/simulation'; export {bindDesktopControls} from './src/ui/desktop-controls'; export {floorHeightAt,areaIdAtPosition} from './src/scenes/colliders';";
async function load(trial){
  const b=await build({stdin:{contents:src,resolveDir:root},platform:'node',format:'esm',target:'node20',loader:{'.woff2':'dataurl'},bundle:true,write:false,logLevel:'silent',plugins:!trial?[]:[{name:'trial-only',setup(c){c.onLoad({filter:/[/]src[/]walk[/]live-step\.ts$/},()=>({contents:revised,loader:'ts',resolveDir:join(root,'src/walk')}));}}]});
  return import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].contents).toString('base64'));
}
class Target {
  handlers=new Map();
  addEventListener(type,fn){this.handlers.set(type,[...(this.handlers.get(type)||[]),fn]);}
  fire(type,evt={}){for(const f of this.handlers.get(type)||[])f(evt);}
}
async function run(trial){
  const p=await load(trial), n=p.liveNumbers(config), sim=new p.WalkSimulation(config.seed,n.tickHz);
  const s=sim.state,m=s.mechanisms,inv=s.tools.inventory,canvas=new Target(),window=new Target();
  canvas.ownerDocument={pointerLockElement:null};
  const results=[],uses=[];let looks=0;
  p.bindDesktopControls(canvas,window,new Set(),{dismissNote(){},use(){uses.push(p.interactLive(sim,n));},drop(){},look(){looks++;}});
  const press=(repeat=false)=>{window.fire('keydown',{code:'KeyE',repeat});window.fire('keyup',{code:'KeyE'});};
  const click=(dx=0)=>{canvas.fire('mousedown');if(dx)window.fire('mousemove',{movementX:dx,movementY:0});window.fire('mouseup');canvas.fire('click');};
  const tick=count=>p.stepLiveTicks(sim,[],n,{forward:0,right:0,turn:0,run:false},count);
  function at(x,z,yaw=0){const y=p.floorHeightAt(x,z);Object.assign(s.walker,{x,y,z,yaw,eyeY:y+n.eyeHeightM});s.areaId=p.areaIdAtPosition(x,z);}
  function check(name,gesture,base,trialAction,hits,detail){
    const before=uses.length;gesture();const r=uses.length===before?{action:'no_dispatch'}:uses.at(-1);
    assert.equal(r.action,trial?trialAction:base,name);if(detail)assert.equal(r.detail,detail,name);
    if(hits!==undefined)assert.equal(m.scorpionHitsTaken,trial?hits:0,name);
    results.push({name,action:r.action,hits:m.scorpionHitsTaken,bar:inv.prybar.location,key:inv.key.location,torch:inv.torch.location,tick:s.tick});
  }
  // Place the walker, not the tools. All hand/belt transitions come from the production pickup path.
  for(const [id,g] of [['torch',click],['prybar',press],['key',click]]){
    const pos=s.tools.positions[id];at(pos[0],pos[2]);check('take '+id,()=>g(),'pickup','pickup',0,'Picked up '+id);
  }
  assert.equal(inv.prybar.location,'rides_at');assert.equal(inv.key.location,'main_hand');assert.equal(inv.torch.location,'other_hand');
  at(0,-95.22);tick(1);assert.equal(s.areaId,'7');assert(m.scorpionEmerged);assert.equal(m.scorpionHitsRequired,4);
  const dist=()=>Math.hypot(s.walker.x-m.scorpionPosition[0],s.walker.z-m.scorpionPosition[2]);
  const far=dist();check('too far, bar on belt',click,'none','none',0);
  at(0.561,-96.765,0.232+Math.PI);const near=dist();check('facing away, bar on belt',press,'none','none',0);
  s.walker.yaw=0.232;check('repeated E before draw',()=>press(true),'no_dispatch','no_dispatch',0);
  check('six-pixel look drag before draw',()=>click(6),'no_dispatch','no_dispatch',0);
  check('deliberate click draws only',click,'none','draw_prybar',0);
  assert.equal(inv.key.location,trial?'rides_at':'main_hand');assert.equal(inv.torch.location,'other_hand');
  s.walker.yaw+=Math.PI;check('facing away after draw',press,'none','none',0);
  at(0,-95.22);check('too far after draw',click,'none','none',0);at(0.561,-96.765,0.232);
  check('deliberate E, first swing',press,'none','strike_scorpion',1);
  check('same-tick click',click,'none','swing_recovering',1);
  tick(29);check('one tick early',press,'none','swing_recovering',1);tick(1);
  check('six-pixel drag while ready',()=>click(6),'no_dispatch','no_dispatch',1);
  check('repeated E while ready',()=>press(true),'no_dispatch','no_dispatch',1);
  check('five-pixel wobble on click',()=>click(5),'none','strike_scorpion',2);
  tick(30);check('deliberate clean click',click,'none','strike_scorpion',3);
  tick(30);check('final deliberate E',press,'none','defeat_scorpion',4);
  tick(30);check('press after last hit',click,'none','none',4);
  assert.equal(m.scorpionDefeated,trial);assert.equal(looks,3);assert.equal(inv.torch.location,'other_hand');
  return {variant:trial?'uninstalled candidate':'unchanged interaction',seed:config.seed,hz:n.tickHz,body:m.scorpionPosition,farM:far,nearM:near,hits:m.scorpionHitsTaken,defeated:m.scorpionDefeated,setbacks:s.danger.setBackCount,results};
}
console.log(JSON.stringify({method:'Production desktop handlers on synthetic event targets at fixed stations; stationary mechanism ticks; no rendered play, moving mesh, headset or full walk.',mainBlob:hash(rel),control:await run(false),trial:await run(true)},null,2));
