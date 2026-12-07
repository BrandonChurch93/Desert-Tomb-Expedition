// From the repository root: node /path/to/load-order.mjs [output.json]
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {packFromProject, holdModelIO} from './asset-transport.mjs';
const project=process.cwd(), req=createRequire(path.join(project,'package.json'));
const p=await packFromProject(`
import * as THREE from 'three';export {THREE};export {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
export {buildExplorerHand,buildPryBar} from './src/hands/models';
export {loadHeroTool,HERO_TOOL_SPECS,upgradeToolRootWithHero} from './src/hands/heroLoader';`,project,req), T=p.THREE;
const seed=JSON.parse(fs.readFileSync('config/showcase.json')).seed, spec=p.HERO_TOOL_SPECS.find(x=>x.id==='prybar');
const handURL='/assets/hands/hand_right.glb',barURL='/assets/tools/prybar/prybar.glb';
const delta=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
const on=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true};
const collect=(root,pred)=>{const a=[];root.traverse(o=>{if(pred(o))a.push(o)});return a};
async function trial(first){
 const io=holdModelIO(T,p.GLTFLoader,project);
 try{
  const scene=new T.Scene(),actor=new T.Group();scene.add(actor);
  actor.position.set(.56,-1.85,-96.765);actor.rotation.set(-.31,.232,.07,'YXZ');
  const h=p.buildExplorerHand({seed,side:'right',initialPose:'relaxed'}),bar=p.buildPryBar({seed}).root;
  actor.add(h.root);h.root.position.set(.22,-.16,-.48);h.root.rotation.set(.13,-.24,.08);
  const fallbackHand=collect(h.root,o=>o.isMesh), fallbackBar=collect(bar,o=>o.isMesh);
  const loadedBar=p.loadHeroTool(spec).then(asset=>{p.upgradeToolRootWithHero(bar,asset);return asset});
  h.setGrip('prybar');h.toolMount.add(bar);bar.position.set(0,-.06,0);bar.rotation.set(-.24,-.35,-.10);
  const grip=h.toolMount,anchor=bar.getObjectByName('prybar_grip_anchor');assert.ok(anchor);
  scene.updateMatrixWorld(true);
  const original=[...bar.matrixWorld.elements],originalGrip=[...grip.matrixWorld.elements],originalAnchor=[...anchor.matrixWorld.elements];
  const rows=[];
  function check(label,hasHand,hasBar){
   scene.updateMatrixWorld(true);
   assert.equal(h.toolMount,grip);assert.equal(bar.parent,grip);assert.equal(grip.parent,h.palm);assert.equal(collect(scene,o=>o===bar).length,1);
   const rootDelta=delta(original,bar.matrixWorld.elements),mountDelta=delta(originalGrip,grip.matrixWorld.elements),anchorDelta=delta(originalAnchor,anchor.matrixWorld.elements);
   assert.equal(Math.max(rootDelta,mountDelta,anchorDelta),0);
   const hand=collect(h.root,o=>o.name==='mpfb_hand_root_right'),hero=collect(bar,o=>o.name==='hero_tool_prybar');
   assert.equal(hand.length,+hasHand);assert.equal(hero.length,+hasBar);
   const skin=hand.flatMap(o=>collect(o,m=>m.isSkinnedMesh&&on(m))), shownHand=fallbackHand.filter(on),shownBar=fallbackBar.filter(on);
   assert.equal(shownHand.length,hasHand?0:fallbackHand.length);assert.equal(shownBar.length,hasBar?0:fallbackBar.length);
   assert(!hasHand||skin.length>0);const heroMesh=hero.flatMap(o=>collect(o,m=>m.isMesh&&on(m)&&m.userData.heroTool&&m.userData.toolId==='prybar'));
   assert.equal(heroMesh.length,hasBar?1:0);assert(shownBar.length+heroMesh.length>0);assert(on(grip)&&on(bar));
   const row={label,mountDelta,rootDelta,anchorDelta,visibleFallbackHand:shownHand.length,visibleSkinnedMeshes:skin.length,visibleFallbackBar:shownBar.length,visibleHeroBar:heroMesh.length};
   rows.push(row);
  }
  check('already equipped',false,false);
  async function release(which){if(which==='hand'){await io.release(handURL);await h.mpfbReady}else{await io.release(barURL);await loadedBar}}
  await release(first);check('after '+first,first==='hand',first==='bar');await release(first==='hand'?'bar':'hand');check('both ready',true,true);
  const detail=h.root.getObjectByName('mpfb_hand_root_right'), bones=collect(detail,o=>o.isBone);assert(bones.length>=15);
  const signature=()=>bones.flatMap(b=>b.quaternion.toArray());const atLoad=signature();
  h.setGrip('relaxed');const relaxed=signature();h.setGrip('prybar');const selected=signature();
  assert(delta(atLoad,relaxed)>.01,'not a discriminating pose control');assert(delta(atLoad,selected)<1e-12,'wrong grip on arrival');
  const firstModel=bar.getObjectByName('hero_tool_prybar');p.upgradeToolRootWithHero(bar,await loadedBar);
  assert.equal(firstModel,bar.getObjectByName('hero_tool_prybar'));check('idempotent bar apply',true,true);
  io.done();return {first,rows,bones:bones.length,reappliedGripDelta:delta(atLoad,selected),relaxedControlDelta:delta(atLoad,relaxed),signature:atLoad};
 }finally{io.restore()}
}
try{
 const a=await trial('hand'),b=await trial('bar');
 assert(delta(a.signature,b.signature)<1e-12);delete a.signature;delete b.signature;
 const result={scope:'Two stationary, already-equipped grips. Actual model, bone, pose, visibility and upgrade code; only asset transport is controlled. No renderer, pixels or ordinary-input claim.',orders:[a,b]};
 if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify(result));
}catch(e){console.error(String(e.stack||e).replace(/data:text\/javascript;base64,[A-Za-z0-9+/=]+/g,'[project bundle]').slice(0,2000));process.exitCode=1}
